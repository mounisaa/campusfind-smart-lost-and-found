import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { and, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  auditLogs,
  claimEvidence,
  foundItems,
  itemMatches,
  lostItems,
  notifications,
  ownershipClaims,
  profiles,
} from './src/db/schema.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
  type ProfileRecord,
} from './src/middleware/auth.ts';
import {
  computeItemMatchScore,
  MIN_MATCH_SCORE_THRESHOLD,
} from './src/lib/matching.ts';
import { isValidImageUrl } from './src/lib/constants.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

// ---------- Validation schemas ----------

const safeImageSchema = z
  .string()
  .max(4_500_000, 'Image payload is too large.')
  .refine((val) => val === '' || isValidImageUrl(val), {
    message: 'Image must be a valid HTTPS URL or PNG/JPEG/WEBP image.',
  })
  .default('');

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  studentFacultyId: z.string().trim().max(40).optional(),
  department: z.string().trim().max(100).optional(),
  role: z.enum(['student', 'faculty']).optional(), // Users can never self-assign admin
  avatarUrl: safeImageSchema.optional(),
  notifyMatches: z.boolean().optional(),
  notifyClaims: z.boolean().optional(),
  notifyStatus: z.boolean().optional(),
});

const createLostItemSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(2000),
  brand: z.string().trim().max(80).default(''),
  color: z.string().trim().max(60).default(''),
  distinguishingFeatures: z.string().trim().max(1000).default(''),
  dateLost: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  timeLost: z.string().trim().max(20).default(''),
  location: z.string().trim().min(2).max(80),
  locationDetails: z.string().trim().max(200).default(''),
  imageUrl: safeImageSchema,
  isDraft: z.boolean().default(false),
});

const createFoundItemSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(2000),
  brand: z.string().trim().max(80).default(''),
  color: z.string().trim().max(60).default(''),
  privateNotes: z.string().trim().max(1000).default(''),
  dateFound: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  timeFound: z.string().trim().max(20).default(''),
  location: z.string().trim().min(2).max(80),
  locationDetails: z.string().trim().max(200).default(''),
  imageUrl: safeImageSchema,
});

const createClaimSchema = z.object({
  itemType: z.enum(['found', 'lost']).default('found'),
  foundItemId: z.number().int().positive().nullable().optional(),
  lostItemId: z.number().int().positive().nullable().optional(),
  ownershipExplanation: z.string().trim().min(10).max(2000),
  identifyingDetails: z.string().trim().min(5).max(1500),
  approxLossDate: z.string().trim().max(30).default(''),
  evidence: z
    .array(
      z.object({
        evidenceType: z.enum(['photo', 'receipt', 'description', 'serial_number']),
        label: z.string().trim().min(1).max(120),
        content: z.string().trim().min(1).max(4_500_000),
      }),
    )
    .max(5)
    .default([]),
});

const reviewClaimSchema = z.object({
  status: z.enum(['under_review', 'approved', 'rejected', 'completed']),
  adminNotes: z.string().trim().max(1500).default(''),
  collectionInstructions: z.string().trim().max(1000).default(''),
});

const adminUpdateRoleSchema = z.object({
  role: z.enum(['student', 'faculty', 'admin']),
});

// ---------- Helper functions ----------

function toProfileDTO(p: ProfileRecord) {
  return {
    id: p.id,
    uid: p.uid,
    email: p.email,
    fullName: p.fullName,
    studentFacultyId: p.studentFacultyId,
    department: p.department,
    role: p.role,
    avatarUrl: p.avatarUrl,
    notifyMatches: p.notifyMatches,
    notifyClaims: p.notifyClaims,
    notifyStatus: p.notifyStatus,
    isOnboarded: p.isOnboarded,
    createdAt: p.createdAt.toISOString(),
  };
}

function formatLostItemDTO(
  row: typeof lostItems.$inferSelect,
  viewer?: ProfileRecord,
  reporterName?: string,
) {
  const canSeePrivate =
    viewer && (viewer.role === 'admin' || viewer.id === row.reporterId);
  return {
    id: row.id,
    type: 'lost' as const,
    reporterId: row.reporterId,
    reporterName: canSeePrivate ? reporterName : undefined,
    title: row.title,
    category: row.category,
    description: row.description,
    brand: row.brand,
    color: row.color,
    distinguishingFeatures: canSeePrivate ? row.distinguishingFeatures : undefined,
    date: row.dateLost,
    time: row.timeLost,
    location: row.location,
    locationDetails: row.locationDetails,
    imageUrl: row.imageUrl,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function formatFoundItemDTO(
  row: typeof foundItems.$inferSelect,
  viewer?: ProfileRecord,
  reporterName?: string,
) {
  const canSeePrivate =
    viewer && (viewer.role === 'admin' || viewer.id === row.reporterId);
  return {
    id: row.id,
    type: 'found' as const,
    reporterId: row.reporterId,
    reporterName: canSeePrivate ? reporterName : undefined,
    title: row.title,
    category: row.category,
    description: row.description,
    brand: row.brand,
    color: row.color,
    hasPrivateVerificationNotes: row.privateNotes.trim().length > 0,
    privateNotes: canSeePrivate ? row.privateNotes : undefined,
    date: row.dateFound,
    time: row.timeFound,
    location: row.location,
    locationDetails: row.locationDetails,
    imageUrl: row.imageUrl,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

async function writeAuditLog(params: {
  actor?: ProfileRecord;
  action: string;
  entityType: string;
  entityId?: number | null;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorId: params.actor?.id ?? null,
      actorEmail: params.actor?.email ?? 'system',
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

async function notifyUser(params: {
  userId: number;
  type:
    | 'match_found'
    | 'claim_submitted'
    | 'claim_under_review'
    | 'claim_approved'
    | 'claim_rejected'
    | 'item_returned'
    | 'status_updated';
  title: string;
  message: string;
  linkTab?: string;
  relatedItemId?: number | null;
}) {
  try {
    await db.insert(notifications).values({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      linkTab: params.linkTab ?? 'dashboard',
      relatedItemId: params.relatedItemId ?? null,
    });
  } catch (err) {
    console.error('Notification insert failed:', err);
  }
}

async function notifyAdmins(params: {
  type:
    | 'claim_submitted'
    | 'claim_under_review'
    | 'claim_approved'
    | 'claim_rejected'
    | 'item_returned'
    | 'status_updated';
  title: string;
  message: string;
  linkTab?: string;
  relatedItemId?: number | null;
}) {
  try {
    const admins = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.role, 'admin'));
    for (const admin of admins) {
      await notifyUser({ ...params, userId: admin.id });
    }
  } catch (err) {
    console.error('Admin notification dispatch failed:', err);
  }
}

async function runMatchingForLostItem(lost: typeof lostItems.$inferSelect) {
  if (lost.status === 'draft') return [];
  const candidates = await db
    .select()
    .from(foundItems)
    .where(inArray(foundItems.status, ['open', 'matched', 'claimed']));

  const createdMatches = [];
  for (const found of candidates) {
    const { score, breakdown } = computeItemMatchScore(
      {
        title: lost.title,
        category: lost.category,
        description: `${lost.description} ${lost.distinguishingFeatures}`,
        brand: lost.brand,
        color: lost.color,
        location: lost.location,
        locationDetails: lost.locationDetails,
        date: lost.dateLost,
      },
      {
        title: found.title,
        category: found.category,
        description: found.description,
        brand: found.brand,
        color: found.color,
        location: found.location,
        locationDetails: found.locationDetails,
        date: found.dateFound,
      },
    );

    if (score >= MIN_MATCH_SCORE_THRESHOLD) {
      const [match] = await db
        .insert(itemMatches)
        .values({
          lostItemId: lost.id,
          foundItemId: found.id,
          score,
          breakdown,
          status: 'active',
        })
        .onConflictDoUpdate({
          target: [itemMatches.lostItemId, itemMatches.foundItemId],
          set: { score, breakdown },
        })
        .returning();

      createdMatches.push({ match, found });

      if (lost.status === 'open') {
        await db
          .update(lostItems)
          .set({ status: 'matched', updatedAt: new Date() })
          .where(eq(lostItems.id, lost.id));
      }
      if (found.status === 'open') {
        await db
          .update(foundItems)
          .set({ status: 'matched', updatedAt: new Date() })
          .where(eq(foundItems.id, found.id));
      }

      if (lost.reporterId !== found.reporterId) {
        await notifyUser({
          userId: lost.reporterId,
          type: 'match_found',
          title: 'Potential Match Found',
          message: `Your lost "${lost.title}" matched "${found.title}" (${score}% similarity) near ${found.location}.`,
          linkTab: 'matches',
          relatedItemId: found.id,
        });
        await notifyUser({
          userId: found.reporterId,
          type: 'match_found',
          title: 'Potential Owner Report Found',
          message: `A lost item report matches "${found.title}" (${score}% similarity).`,
          linkTab: 'matches',
          relatedItemId: lost.id,
        });
      }
    }
  }
  return createdMatches;
}

async function runMatchingForFoundItem(found: typeof foundItems.$inferSelect) {
  const candidates = await db
    .select()
    .from(lostItems)
    .where(inArray(lostItems.status, ['open', 'matched']));

  const createdMatches = [];
  for (const lost of candidates) {
    const { score, breakdown } = computeItemMatchScore(
      {
        title: lost.title,
        category: lost.category,
        description: `${lost.description} ${lost.distinguishingFeatures}`,
        brand: lost.brand,
        color: lost.color,
        location: lost.location,
        locationDetails: lost.locationDetails,
        date: lost.dateLost,
      },
      {
        title: found.title,
        category: found.category,
        description: found.description,
        brand: found.brand,
        color: found.color,
        location: found.location,
        locationDetails: found.locationDetails,
        date: found.dateFound,
      },
    );

    if (score >= MIN_MATCH_SCORE_THRESHOLD) {
      const [match] = await db
        .insert(itemMatches)
        .values({
          lostItemId: lost.id,
          foundItemId: found.id,
          score,
          breakdown,
          status: 'active',
        })
        .onConflictDoUpdate({
          target: [itemMatches.lostItemId, itemMatches.foundItemId],
          set: { score, breakdown },
        })
        .returning();

      createdMatches.push({ match, lost });

      if (found.status === 'open') {
        await db
          .update(foundItems)
          .set({ status: 'matched', updatedAt: new Date() })
          .where(eq(foundItems.id, found.id));
      }
      if (lost.status === 'open') {
        await db
          .update(lostItems)
          .set({ status: 'matched', updatedAt: new Date() })
          .where(eq(lostItems.id, lost.id));
      }

      if (lost.reporterId !== found.reporterId) {
        await notifyUser({
          userId: lost.reporterId,
          type: 'match_found',
          title: 'Potential Match Found',
          message: `A found item "${found.title}" matched your lost report (${score}% similarity) near ${found.location}.`,
          linkTab: 'matches',
          relatedItemId: found.id,
        });
      }
    }
  }
  return createdMatches;
}

// ---------- Public Routes ----------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/stats/public', async (_req: Request, res: Response) => {
  try {
    const [lostCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(lostItems)
      .where(ne(lostItems.status, 'draft'));

    const [foundCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(foundItems);

    const [returnedLostRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(lostItems)
      .where(eq(lostItems.status, 'recovered'));

    const [returnedFoundRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(foundItems)
      .where(eq(foundItems.status, 'returned'));

    const [usersCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(profiles);

    res.json({
      itemsReported: (lostCountRow?.count ?? 0) + (foundCountRow?.count ?? 0),
      itemsFound: foundCountRow?.count ?? 0,
      successfulReturns: (returnedLostRow?.count ?? 0) + (returnedFoundRow?.count ?? 0),
      activeUsers: usersCountRow?.count ?? 0,
    });
  } catch (error) {
    console.error('Failed to fetch public stats:', error);
    res.status(500).json({ error: 'Unable to load campus statistics right now.' });
  }
});

app.get('/api/items', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const typeFilter = String(req.query['type'] ?? 'all');
    const categoryFilter = String(req.query['category'] ?? 'all');
    const locationFilter = String(req.query['location'] ?? 'all');
    const statusFilter = String(req.query['status'] ?? 'all');
    const search = String(req.query['q'] ?? '').trim().toLowerCase();
    const dateFrom = String(req.query['dateFrom'] ?? '').trim();
    const dateTo = String(req.query['dateTo'] ?? '').trim();
    const sort = String(req.query['sort'] ?? 'newest');
    const limit = Math.min(100, Math.max(1, Number(req.query['limit'] ?? 48)));

    const viewer = req.profile;

    const results: Array<ReturnType<typeof formatLostItemDTO> | ReturnType<typeof formatFoundItemDTO>> = [];

    if (typeFilter === 'all' || typeFilter === 'lost') {
      const lostConditions = [ne(lostItems.status, 'draft')];
      if (categoryFilter !== 'all' && categoryFilter) {
        lostConditions.push(eq(lostItems.category, categoryFilter));
      }
      if (locationFilter !== 'all' && locationFilter) {
        lostConditions.push(eq(lostItems.location, locationFilter));
      }
      if (statusFilter !== 'all' && statusFilter) {
        lostConditions.push(eq(lostItems.status, statusFilter));
      }

      const lostRows = await db
        .select({
          item: lostItems,
          reporterName: profiles.fullName,
        })
        .from(lostItems)
        .leftJoin(profiles, eq(lostItems.reporterId, profiles.id))
        .where(and(...lostConditions))
        .orderBy(desc(lostItems.createdAt))
        .limit(limit);

      for (const r of lostRows) {
        results.push(formatLostItemDTO(r.item, viewer, r.reporterName ?? undefined));
      }
    }

    if (typeFilter === 'all' || typeFilter === 'found') {
      const foundConditions = [];
      if (categoryFilter !== 'all' && categoryFilter) {
        foundConditions.push(eq(foundItems.category, categoryFilter));
      }
      if (locationFilter !== 'all' && locationFilter) {
        foundConditions.push(eq(foundItems.location, locationFilter));
      }
      if (statusFilter !== 'all' && statusFilter) {
        foundConditions.push(eq(foundItems.status, statusFilter));
      }

      const foundRows = await db
        .select({
          item: foundItems,
          reporterName: profiles.fullName,
        })
        .from(foundItems)
        .leftJoin(profiles, eq(foundItems.reporterId, profiles.id))
        .where(foundConditions.length ? and(...foundConditions) : undefined)
        .orderBy(desc(foundItems.createdAt))
        .limit(limit);

      for (const r of foundRows) {
        results.push(formatFoundItemDTO(r.item, viewer, r.reporterName ?? undefined));
      }
    }

    let filtered = results.filter((item) => {
      if (dateFrom && item.date < dateFrom) return false;
      if (dateTo && item.date > dateTo) return false;
      if (search) {
        const hay = `${item.title} ${item.category} ${item.description} ${item.brand} ${item.color} ${item.location} ${item.locationDetails}`.toLowerCase();
        return hay.includes(search);
      }
      return true;
    });

    if (sort === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sort === 'relevant' && search) {
      filtered.sort((a, b) => {
        const aTitle = a.title.toLowerCase().includes(search) ? 2 : 0;
        const bTitle = b.title.toLowerCase().includes(search) ? 2 : 0;
        const aCat = a.category.toLowerCase().includes(search) ? 1 : 0;
        const bCat = b.category.toLowerCase().includes(search) ? 1 : 0;
        if (bTitle + bCat !== aTitle + aCat) return bTitle + bCat - (aTitle + aCat);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    filtered = filtered.slice(0, limit);
    res.json({ items: filtered, total: filtered.length });
  } catch (error) {
    console.error('Failed to list items:', error);
    res.status(500).json({ error: 'Unable to load reported items.' });
  }
});

app.get('/api/items/:type/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const type = req.params['type'];
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0 || (type !== 'lost' && type !== 'found')) {
      res.status(400).json({ error: 'Invalid item reference.' });
      return;
    }

    if (type === 'lost') {
      const [row] = await db
        .select({ item: lostItems, reporterName: profiles.fullName })
        .from(lostItems)
        .leftJoin(profiles, eq(lostItems.reporterId, profiles.id))
        .where(eq(lostItems.id, id))
        .limit(1);
      if (!row) {
        res.status(404).json({ error: 'Lost item not found.' });
        return;
      }
      if (
        row.item.status === 'draft' &&
        (!req.profile || (req.profile.id !== row.item.reporterId && req.profile.role !== 'admin'))
      ) {
        res.status(404).json({ error: 'Lost item not found.' });
        return;
      }
      res.json({ item: formatLostItemDTO(row.item, req.profile, row.reporterName ?? undefined) });
      return;
    }

    const [row] = await db
      .select({ item: foundItems, reporterName: profiles.fullName })
      .from(foundItems)
      .leftJoin(profiles, eq(foundItems.reporterId, profiles.id))
      .where(eq(foundItems.id, id))
      .limit(1);
    if (!row) {
      res.status(404).json({ error: 'Found item not found.' });
      return;
    }
    res.json({ item: formatFoundItemDTO(row.item, req.profile, row.reporterName ?? undefined) });
  } catch (error) {
    console.error('Failed to get item detail:', error);
    res.status(500).json({ error: 'Unable to load item details.' });
  }
});

// ---------- Authenticated Profile Routes ----------

app.get('/api/profile/me', requireAuth, async (req: AuthRequest, res: Response) => {
  res.json({ profile: toProfileDTO(req.profile!) });
});

app.put('/api/profile/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data.' });
    return;
  }

  try {
    const current = req.profile!;
    const data = parsed.data;
    // Never allow a non-admin to self-assign admin; never demote an existing admin via profile edit
    const nextRole =
      current.role === 'admin'
        ? 'admin'
        : data.role ?? current.role;

    const [updated] = await db
      .update(profiles)
      .set({
        fullName: data.fullName ?? current.fullName,
        studentFacultyId: data.studentFacultyId ?? current.studentFacultyId,
        department: data.department ?? current.department,
        role: nextRole,
        avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : current.avatarUrl,
        notifyMatches: data.notifyMatches ?? current.notifyMatches,
        notifyClaims: data.notifyClaims ?? current.notifyClaims,
        notifyStatus: data.notifyStatus ?? current.notifyStatus,
        isOnboarded: Boolean(
          (data.studentFacultyId ?? current.studentFacultyId).trim() &&
            (data.department ?? current.department).trim(),
        ),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, current.id))
      .returning();

    res.json({ profile: toProfileDTO(updated) });
  } catch (error) {
    console.error('Failed to update profile:', error);
    res.status(500).json({ error: 'Unable to update your profile.' });
  }
});

// ---------- Dashboard Summary ----------

app.get('/api/dashboard/summary', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const me = req.profile!;
    const myLost = await db
      .select()
      .from(lostItems)
      .where(eq(lostItems.reporterId, me.id))
      .orderBy(desc(lostItems.createdAt));

    const myFound = await db
      .select()
      .from(foundItems)
      .where(eq(foundItems.reporterId, me.id))
      .orderBy(desc(foundItems.createdAt));

    const myClaims = await db
      .select()
      .from(ownershipClaims)
      .where(eq(ownershipClaims.claimantId, me.id))
      .orderBy(desc(ownershipClaims.createdAt));

    const [unreadRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, me.id), eq(notifications.isRead, false)));

    const myLostIds = myLost.map((i) => i.id);
    const myFoundIds = myFound.map((i) => i.id);

    let matchRows: Array<{
      match: typeof itemMatches.$inferSelect;
      lost: typeof lostItems.$inferSelect;
      found: typeof foundItems.$inferSelect;
    }> = [];

    if (myLostIds.length > 0 || myFoundIds.length > 0) {
      const orClauses = [];
      if (myLostIds.length > 0) orClauses.push(inArray(itemMatches.lostItemId, myLostIds));
      if (myFoundIds.length > 0) orClauses.push(inArray(itemMatches.foundItemId, myFoundIds));

      matchRows = await db
        .select({
          match: itemMatches,
          lost: lostItems,
          found: foundItems,
        })
        .from(itemMatches)
        .innerJoin(lostItems, eq(itemMatches.lostItemId, lostItems.id))
        .innerJoin(foundItems, eq(itemMatches.foundItemId, foundItems.id))
        .where(and(or(...orClauses), ne(itemMatches.status, 'dismissed')))
        .orderBy(desc(itemMatches.score), desc(itemMatches.createdAt))
        .limit(20);
    }

    const recoveredCount =
      myLost.filter((i) => i.status === 'recovered').length +
      myFound.filter((i) => i.status === 'returned').length +
      myClaims.filter((c) => c.status === 'completed').length;

    const activity: Array<{
      id: string;
      kind: 'lost' | 'found' | 'claim' | 'match';
      title: string;
      subtitle: string;
      status: string;
      createdAt: string;
    }> = [];

    for (const l of myLost.slice(0, 4)) {
      activity.push({
        id: `lost-${l.id}`,
        kind: 'lost',
        title: l.title,
        subtitle: `Lost report · ${l.location}`,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      });
    }
    for (const f of myFound.slice(0, 4)) {
      activity.push({
        id: `found-${f.id}`,
        kind: 'found',
        title: f.title,
        subtitle: `Found report · ${f.location}`,
        status: f.status,
        createdAt: f.createdAt.toISOString(),
      });
    }
    for (const c of myClaims.slice(0, 4)) {
      activity.push({
        id: `claim-${c.id}`,
        kind: 'claim',
        title: `Ownership claim #${c.id}`,
        subtitle: `Submitted for review`,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
      });
    }
    activity.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      myLostCount: myLost.length,
      myFoundCount: myFound.length,
      potentialMatchesCount: matchRows.length,
      recoveredCount,
      unreadNotifications: unreadRow?.count ?? 0,
      recentActivity: activity.slice(0, 8),
      matches: matchRows.map((r) => ({
        id: r.match.id,
        lostItemId: r.match.lostItemId,
        foundItemId: r.match.foundItemId,
        score: r.match.score,
        breakdown: r.match.breakdown,
        status: r.match.status,
        createdAt: r.match.createdAt.toISOString(),
        lostItem: formatLostItemDTO(r.lost, me),
        foundItem: formatFoundItemDTO(r.found, me),
      })),
    });
  } catch (error) {
    console.error('Failed to load dashboard summary:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

// ---------- Reporting Routes ----------

app.get('/api/reports/mine', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const me = req.profile!;
    const lostRows = await db
      .select()
      .from(lostItems)
      .where(eq(lostItems.reporterId, me.id))
      .orderBy(desc(lostItems.createdAt));

    const foundRows = await db
      .select()
      .from(foundItems)
      .where(eq(foundItems.reporterId, me.id))
      .orderBy(desc(foundItems.createdAt));

    res.json({
      lostItems: lostRows.map((r) => formatLostItemDTO(r, me, me.fullName)),
      foundItems: foundRows.map((r) => formatFoundItemDTO(r, me, me.fullName)),
    });
  } catch (error) {
    console.error('Failed to load user reports:', error);
    res.status(500).json({ error: 'Unable to load your reports.' });
  }
});

app.post('/api/lost-items', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createLostItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid lost item details.' });
    return;
  }

  try {
    const me = req.profile!;
    const d = parsed.data;
    const [created] = await db
      .insert(lostItems)
      .values({
        reporterId: me.id,
        title: d.title,
        category: d.category,
        description: d.description,
        brand: d.brand,
        color: d.color,
        distinguishingFeatures: d.distinguishingFeatures,
        dateLost: d.dateLost,
        timeLost: d.timeLost,
        location: d.location,
        locationDetails: d.locationDetails,
        imageUrl: d.imageUrl,
        status: d.isDraft ? 'draft' : 'open',
      })
      .returning();

    let matchesFound = 0;
    if (!d.isDraft) {
      const matched = await runMatchingForLostItem(created);
      matchesFound = matched.length;
      await writeAuditLog({
        actor: me,
        action: 'lost_item_created',
        entityType: 'lost_item',
        entityId: created.id,
        details: { title: created.title, category: created.category, matchesFound },
      });
    }

    res.status(201).json({
      item: formatLostItemDTO(created, me, me.fullName),
      matchesFound,
    });
  } catch (error) {
    console.error('Failed to create lost item:', error);
    res.status(500).json({ error: 'Unable to save lost item report.' });
  }
});

app.post('/api/found-items', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createFoundItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid found item details.' });
    return;
  }

  try {
    const me = req.profile!;
    const d = parsed.data;
    const [created] = await db
      .insert(foundItems)
      .values({
        reporterId: me.id,
        title: d.title,
        category: d.category,
        description: d.description,
        brand: d.brand,
        color: d.color,
        privateNotes: d.privateNotes,
        dateFound: d.dateFound,
        timeFound: d.timeFound,
        location: d.location,
        locationDetails: d.locationDetails,
        imageUrl: d.imageUrl,
        status: 'open',
      })
      .returning();

    const matched = await runMatchingForFoundItem(created);
    await writeAuditLog({
      actor: me,
      action: 'found_item_created',
      entityType: 'found_item',
      entityId: created.id,
      details: { title: created.title, category: created.category, matchesFound: matched.length },
    });

    res.status(201).json({
      item: formatFoundItemDTO(created, me, me.fullName),
      matchesFound: matched.length,
    });
  } catch (error) {
    console.error('Failed to create found item:', error);
    res.status(500).json({ error: 'Unable to save found item report.' });
  }
});

app.delete('/api/items/:type/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const type = req.params['type'];
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0 || (type !== 'lost' && type !== 'found')) {
      res.status(400).json({ error: 'Invalid item reference.' });
      return;
    }

    const me = req.profile!;
    if (type === 'lost') {
      const [existing] = await db.select().from(lostItems).where(eq(lostItems.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Item not found.' });
        return;
      }
      if (existing.reporterId !== me.id && me.role !== 'admin') {
        res.status(403).json({ error: 'You cannot delete another user report.' });
        return;
      }
      await db.delete(lostItems).where(eq(lostItems.id, id));
      await writeAuditLog({
        actor: me,
        action: 'lost_item_deleted',
        entityType: 'lost_item',
        entityId: id,
        details: { title: existing.title },
      });
    } else {
      const [existing] = await db.select().from(foundItems).where(eq(foundItems.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Item not found.' });
        return;
      }
      if (existing.reporterId !== me.id && me.role !== 'admin') {
        res.status(403).json({ error: 'You cannot delete another user report.' });
        return;
      }
      await db.delete(foundItems).where(eq(foundItems.id, id));
      await writeAuditLog({
        actor: me,
        action: 'found_item_deleted',
        entityType: 'found_item',
        entityId: id,
        details: { title: existing.title },
      });
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete item:', error);
    res.status(500).json({ error: 'Unable to remove this report.' });
  }
});

// Publish a saved lost draft
app.post('/api/lost-items/:id/publish', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid item reference.' });
      return;
    }
    const me = req.profile!;
    const [existing] = await db.select().from(lostItems).where(eq(lostItems.id, id)).limit(1);
    if (!existing || (existing.reporterId !== me.id && me.role !== 'admin')) {
      res.status(404).json({ error: 'Draft report not found.' });
      return;
    }
    const [updated] = await db
      .update(lostItems)
      .set({ status: 'open', updatedAt: new Date() })
      .where(eq(lostItems.id, id))
      .returning();

    const matched = await runMatchingForLostItem(updated);
    res.json({
      item: formatLostItemDTO(updated, me, me.fullName),
      matchesFound: matched.length,
    });
  } catch (error) {
    console.error('Failed to publish draft:', error);
    res.status(500).json({ error: 'Unable to publish draft report.' });
  }
});

// ---------- Smart Matches Routes ----------

app.get('/api/matches', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const me = req.profile!;
    let rows;

    if (me.role === 'admin') {
      rows = await db
        .select({ match: itemMatches, lost: lostItems, found: foundItems })
        .from(itemMatches)
        .innerJoin(lostItems, eq(itemMatches.lostItemId, lostItems.id))
        .innerJoin(foundItems, eq(itemMatches.foundItemId, foundItems.id))
        .where(ne(itemMatches.status, 'dismissed'))
        .orderBy(desc(itemMatches.score), desc(itemMatches.createdAt))
        .limit(60);
    } else {
      const myLostIds = (
        await db.select({ id: lostItems.id }).from(lostItems).where(eq(lostItems.reporterId, me.id))
      ).map((r) => r.id);
      const myFoundIds = (
        await db.select({ id: foundItems.id }).from(foundItems).where(eq(foundItems.reporterId, me.id))
      ).map((r) => r.id);

      if (myLostIds.length === 0 && myFoundIds.length === 0) {
        res.json({ matches: [] });
        return;
      }

      const orClauses = [];
      if (myLostIds.length > 0) orClauses.push(inArray(itemMatches.lostItemId, myLostIds));
      if (myFoundIds.length > 0) orClauses.push(inArray(itemMatches.foundItemId, myFoundIds));

      rows = await db
        .select({ match: itemMatches, lost: lostItems, found: foundItems })
        .from(itemMatches)
        .innerJoin(lostItems, eq(itemMatches.lostItemId, lostItems.id))
        .innerJoin(foundItems, eq(itemMatches.foundItemId, foundItems.id))
        .where(and(or(...orClauses), ne(itemMatches.status, 'dismissed')))
        .orderBy(desc(itemMatches.score), desc(itemMatches.createdAt))
        .limit(40);
    }

    res.json({
      matches: rows.map((r) => ({
        id: r.match.id,
        lostItemId: r.match.lostItemId,
        foundItemId: r.match.foundItemId,
        score: r.match.score,
        breakdown: r.match.breakdown,
        status: r.match.status,
        createdAt: r.match.createdAt.toISOString(),
        lostItem: formatLostItemDTO(r.lost, me),
        foundItem: formatFoundItemDTO(r.found, me),
      })),
    });
  } catch (error) {
    console.error('Failed to load matches:', error);
    res.status(500).json({ error: 'Unable to load potential matches.' });
  }
});

// ---------- Ownership Claim Routes ----------

app.post('/api/claims', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid claim details.' });
    return;
  }

  try {
    const me = req.profile!;
    const d = parsed.data;

    if (!d.foundItemId && !d.lostItemId) {
      res.status(400).json({ error: 'Please specify which item you are claiming.' });
      return;
    }

    let itemTitle = 'Campus Item';
    if (d.foundItemId) {
      const [found] = await db
        .select()
        .from(foundItems)
        .where(eq(foundItems.id, d.foundItemId))
        .limit(1);
      if (!found) {
        res.status(404).json({ error: 'Found item not found.' });
        return;
      }
      if (found.status === 'returned' || found.status === 'closed') {
        res.status(409).json({ error: 'This item has already been returned or closed.' });
        return;
      }
      itemTitle = found.title;
    }

    const [created] = await db
      .insert(ownershipClaims)
      .values({
        itemType: d.foundItemId ? 'found' : 'lost',
        foundItemId: d.foundItemId ?? null,
        lostItemId: d.lostItemId ?? null,
        claimantId: me.id,
        ownershipExplanation: d.ownershipExplanation,
        identifyingDetails: d.identifyingDetails,
        approxLossDate: d.approxLossDate,
        status: 'pending',
      })
      .returning();

    if (d.evidence.length > 0) {
      await db.insert(claimEvidence).values(
        d.evidence.map((ev) => ({
          claimId: created.id,
          evidenceType: ev.evidenceType,
          label: ev.label,
          content: ev.content,
        })),
      );
    }

    if (d.foundItemId) {
      await db
        .update(foundItems)
        .set({ status: 'claimed', updatedAt: new Date() })
        .where(eq(foundItems.id, d.foundItemId));
    }

    await notifyAdmins({
      type: 'claim_submitted',
      title: 'New Ownership Claim Submitted',
      message: `${me.fullName} submitted a claim for "${itemTitle}".`,
      linkTab: 'admin',
      relatedItemId: d.foundItemId ?? d.lostItemId ?? null,
    });

    await writeAuditLog({
      actor: me,
      action: 'claim_submitted',
      entityType: 'ownership_claim',
      entityId: created.id,
      details: { itemTitle, foundItemId: d.foundItemId, evidenceCount: d.evidence.length },
    });

    res.status(201).json({ claim: { ...created, createdAt: created.createdAt.toISOString(), updatedAt: created.updatedAt.toISOString() } });
  } catch (error) {
    console.error('Failed to submit claim:', error);
    res.status(500).json({ error: 'Unable to submit ownership claim.' });
  }
});

app.get('/api/claims/mine', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const me = req.profile!;
    const rows = await db
      .select({
        claim: ownershipClaims,
        foundItem: foundItems,
      })
      .from(ownershipClaims)
      .leftJoin(foundItems, eq(ownershipClaims.foundItemId, foundItems.id))
      .where(eq(ownershipClaims.claimantId, me.id))
      .orderBy(desc(ownershipClaims.createdAt));

    const claimIds = rows.map((r) => r.claim.id);
    const evidenceRows =
      claimIds.length > 0
        ? await db.select().from(claimEvidence).where(inArray(claimEvidence.claimId, claimIds))
        : [];

    const evMap = new Map<number, typeof evidenceRows>();
    for (const ev of evidenceRows) {
      const list = evMap.get(ev.claimId) ?? [];
      list.push(ev);
      evMap.set(ev.claimId, list);
    }

    res.json({
      claims: rows.map((r) => ({
        ...r.claim,
        createdAt: r.claim.createdAt.toISOString(),
        updatedAt: r.claim.updatedAt.toISOString(),
        reviewedAt: r.claim.reviewedAt?.toISOString() ?? null,
        completedAt: r.claim.completedAt?.toISOString() ?? null,
        itemTitle: r.foundItem?.title ?? 'Reported Item',
        itemCategory: r.foundItem?.category ?? '',
        itemLocation: r.foundItem?.location ?? '',
        itemImageUrl: r.foundItem?.imageUrl ?? '',
        itemDate: r.foundItem?.dateFound ?? '',
        evidence: (evMap.get(r.claim.id) ?? []).map((e) => ({
          ...e,
          createdAt: e.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    console.error('Failed to load claims:', error);
    res.status(500).json({ error: 'Unable to load your claims.' });
  }
});

// ---------- Notifications Routes ----------

app.get('/api/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const me = req.profile!;
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, me.id))
      .orderBy(desc(notifications.createdAt))
      .limit(60);

    res.json({
      notifications: rows.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount: rows.filter((n) => !n.isRead).length,
    });
  } catch (error) {
    console.error('Failed to load notifications:', error);
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.profile!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to mark notification read:', error);
    res.status(500).json({ error: 'Unable to update notification.' });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.profile!.id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to mark all notifications read:', error);
    res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

// ---------- Administrator Routes ----------

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const allLost = await db.select().from(lostItems).where(ne(lostItems.status, 'draft'));
    const allFound = await db.select().from(foundItems);
    const allClaims = await db.select().from(ownershipClaims);
    const allUsers = await db.select({ id: profiles.id }).from(profiles);
    const allMatches = await db.select().from(itemMatches).where(ne(itemMatches.status, 'dismissed'));
    const logs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(40);

    // Category distribution
    const catMap = new Map<string, { lost: number; found: number }>();
    for (const l of allLost) {
      const entry = catMap.get(l.category) ?? { lost: 0, found: 0 };
      entry.lost += 1;
      catMap.set(l.category, entry);
    }
    for (const f of allFound) {
      const entry = catMap.get(f.category) ?? { lost: 0, found: 0 };
      entry.found += 1;
      catMap.set(f.category, entry);
    }
    const categoryBreakdown = Array.from(catMap.entries())
      .map(([category, counts]) => ({ category, ...counts }))
      .sort((a, b) => b.lost + b.found - (a.lost + a.found))
      .slice(0, 8);

    // Location distribution
    const locMap = new Map<string, number>();
    for (const item of [...allLost, ...allFound]) {
      locMap.set(item.location, (locMap.get(item.location) ?? 0) + 1);
    }
    const locationDistribution = Array.from(locMap.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Monthly trends from actual timestamps (last 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthlyBuckets: Array<{ key: string; month: string; lost: number; found: number; returned: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyBuckets.push({ key, month: monthNames[d.getMonth()], lost: 0, found: 0, returned: 0 });
    }
    const bucketMap = new Map(monthlyBuckets.map((b) => [b.key, b]));
    for (const l of allLost) {
      const key = l.dateLost.slice(0, 7);
      const b = bucketMap.get(key);
      if (b) {
        b.lost += 1;
        if (l.status === 'recovered') b.returned += 1;
      }
    }
    for (const f of allFound) {
      const key = f.dateFound.slice(0, 7);
      const b = bucketMap.get(key);
      if (b) {
        b.found += 1;
        if (f.status === 'returned') b.returned += 1;
      }
    }

    const returnedItems =
      allLost.filter((i) => i.status === 'recovered').length +
      allFound.filter((i) => i.status === 'returned').length;

    res.json({
      totals: {
        lostReports: allLost.length,
        foundReports: allFound.length,
        pendingClaims: allClaims.filter((c) => c.status === 'pending' || c.status === 'under_review').length,
        returnedItems,
        activeUsers: allUsers.length,
        potentialMatches: allMatches.length,
      },
      monthlyTrends: monthlyBuckets.map(({ month, lost, found, returned }) => ({
        month,
        lost,
        found,
        returned,
      })),
      categoryBreakdown,
      locationDistribution,
      auditLogs: logs.map((log) => ({
        ...log,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to load admin overview:', error);
    res.status(500).json({ error: 'Unable to load analytics overview.' });
  }
});

app.get('/api/admin/claims', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        claim: ownershipClaims,
        claimant: profiles,
        foundItem: foundItems,
      })
      .from(ownershipClaims)
      .innerJoin(profiles, eq(ownershipClaims.claimantId, profiles.id))
      .leftJoin(foundItems, eq(ownershipClaims.foundItemId, foundItems.id))
      .orderBy(desc(ownershipClaims.createdAt));

    const claimIds = rows.map((r) => r.claim.id);
    const evidenceRows =
      claimIds.length > 0
        ? await db.select().from(claimEvidence).where(inArray(claimEvidence.claimId, claimIds))
        : [];

    const evMap = new Map<number, typeof evidenceRows>();
    for (const ev of evidenceRows) {
      const list = evMap.get(ev.claimId) ?? [];
      list.push(ev);
      evMap.set(ev.claimId, list);
    }

    res.json({
      claims: rows.map((r) => ({
        ...r.claim,
        createdAt: r.claim.createdAt.toISOString(),
        updatedAt: r.claim.updatedAt.toISOString(),
        reviewedAt: r.claim.reviewedAt?.toISOString() ?? null,
        completedAt: r.claim.completedAt?.toISOString() ?? null,
        claimantName: r.claimant.fullName,
        claimantEmail: r.claimant.email,
        claimantStudentId: r.claimant.studentFacultyId,
        claimantDepartment: r.claimant.department,
        itemTitle: r.foundItem?.title ?? 'Reported Item',
        itemCategory: r.foundItem?.category ?? '',
        itemLocation: r.foundItem?.location ?? '',
        itemImageUrl: r.foundItem?.imageUrl ?? '',
        itemDate: r.foundItem?.dateFound ?? '',
        privateItemNotes: r.foundItem?.privateNotes ?? '',
        evidence: (evMap.get(r.claim.id) ?? []).map((e) => ({
          ...e,
          createdAt: e.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    console.error('Failed to load admin claims:', error);
    res.status(500).json({ error: 'Unable to load ownership claims.' });
  }
});

app.patch('/api/admin/claims/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params['id']);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid claim reference.' });
    return;
  }

  const parsed = reviewClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid review update.' });
    return;
  }

  try {
    const admin = req.profile!;
    const [existing] = await db
      .select()
      .from(ownershipClaims)
      .where(eq(ownershipClaims.id, id))
      .limit(1);

    if (!existing) {
      res.status(404).json({ error: 'Claim not found.' });
      return;
    }

    // Security rule: prevent users from reviewing their own claims
    if (existing.claimantId === admin.id) {
      res.status(403).json({
        error: 'You cannot review or approve your own ownership claim. Another administrator must verify it.',
      });
      return;
    }

    const { status, adminNotes, collectionInstructions } = parsed.data;
    const now = new Date();
    const [updated] = await db
      .update(ownershipClaims)
      .set({
        status,
        adminNotes,
        collectionInstructions: collectionInstructions || existing.collectionInstructions,
        reviewedBy: admin.id,
        reviewedAt: now,
        completedAt: status === 'completed' ? now : existing.completedAt,
        updatedAt: now,
      })
      .where(eq(ownershipClaims.id, id))
      .returning();

    if (existing.foundItemId) {
      if (status === 'completed') {
        await db
          .update(foundItems)
          .set({ status: 'returned', updatedAt: now })
          .where(eq(foundItems.id, existing.foundItemId));
      } else if (status === 'rejected') {
        await db
          .update(foundItems)
          .set({ status: 'open', updatedAt: now })
          .where(eq(foundItems.id, existing.foundItemId));
      } else if (status === 'approved') {
        await db
          .update(foundItems)
          .set({ status: 'claimed', updatedAt: now })
          .where(eq(foundItems.id, existing.foundItemId));
      }
    }

    if (existing.lostItemId && status === 'completed') {
      await db
        .update(lostItems)
        .set({ status: 'recovered', updatedAt: now })
        .where(eq(lostItems.id, existing.lostItemId));
    }

    const notifMap: Record<string, { type: 'claim_under_review' | 'claim_approved' | 'claim_rejected' | 'item_returned'; title: string; message: string }> = {
      under_review: {
        type: 'claim_under_review',
        title: 'More Information Requested',
        message: adminNotes || 'An administrator is reviewing your ownership claim and requested additional details.',
      },
      approved: {
        type: 'claim_approved',
        title: 'Ownership Claim Approved',
        message: collectionInstructions || 'Your claim has been approved. Visit the Student Services Desk with your campus ID for safe collection.',
      },
      rejected: {
        type: 'claim_rejected',
        title: 'Claim Update',
        message: adminNotes || 'Your ownership claim could not be verified with the submitted details.',
      },
      completed: {
        type: 'item_returned',
        title: 'Successfully Reunited!',
        message: 'Your item handover has been confirmed. Thank you for using CampusFind.',
      },
    };

    const meta = notifMap[status];
    if (meta) {
      await notifyUser({
        userId: existing.claimantId,
        type: meta.type,
        title: meta.title,
        message: meta.message,
        linkTab: 'my-claims',
        relatedItemId: existing.foundItemId ?? existing.lostItemId ?? null,
      });
    }

    await writeAuditLog({
      actor: admin,
      action: `claim_${status}`,
      entityType: 'ownership_claim',
      entityId: id,
      details: { previousStatus: existing.status, newStatus: status, adminNotes },
    });

    res.json({
      claim: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        reviewedAt: updated.reviewedAt?.toISOString() ?? null,
        completedAt: updated.completedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    console.error('Failed to review claim:', error);
    res.status(500).json({ error: 'Unable to save claim decision.' });
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(profiles).orderBy(desc(profiles.createdAt));
    res.json({ users: rows.map(toProfileDTO) });
  } catch (error) {
    console.error('Failed to list users:', error);
    res.status(500).json({ error: 'Unable to load campus users.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params['id']);
  const parsed = adminUpdateRoleSchema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid user or role.' });
    return;
  }
  try {
    const [updated] = await db
      .update(profiles)
      .set({ role: parsed.data.role, updatedAt: new Date() })
      .where(eq(profiles.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await writeAuditLog({
      actor: req.profile!,
      action: 'user_role_updated',
      entityType: 'profile',
      entityId: id,
      details: { targetEmail: updated.email, newRole: parsed.data.role },
    });
    res.json({ user: toProfileDTO(updated) });
  } catch (error) {
    console.error('Failed to update user role:', error);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

// ---------- Static & Vite Middleware ----------

const PORT = Number(process.env['PORT'] ?? 3000);

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusFind server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusFind server:', err);
  process.exit(1);
});
