import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles } from '../db/schema.ts';

export interface ProfileRecord {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  studentFacultyId: string;
  department: string;
  role: string;
  avatarUrl: string;
  notifyMatches: boolean;
  notifyClaims: boolean;
  notifyStatus: boolean;
  isOnboarded: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: ProfileRecord;
}

const INITIAL_ADMIN_EMAILS = new Set(
  [
    'mounisaatva@gmail.com',
    ...(process.env['ADMIN_EMAILS'] ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ].map((s) => s.toLowerCase()),
);

export function isInitialAdminEmail(email: string): boolean {
  return INITIAL_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function upsertProfileForFirebaseUser(
  decoded: DecodedIdToken,
): Promise<ProfileRecord> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const displayName = decoded.name?.trim() || email.split('@')[0] || 'Campus Member';
  const avatar = decoded.picture?.trim() || '';
  const shouldBeAdmin = email ? isInitialAdminEmail(email) : false;

  try {
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, decoded.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      if (shouldBeAdmin && current.role !== 'admin') {
        const [promoted] = await db
          .update(profiles)
          .set({ role: 'admin', email, updatedAt: new Date() })
          .where(eq(profiles.id, current.id))
          .returning();
        return promoted;
      }
      return current;
    }

    const [created] = await db
      .insert(profiles)
      .values({
        uid: decoded.uid,
        email,
        fullName: displayName,
        avatarUrl: avatar,
        role: shouldBeAdmin ? 'admin' : 'student',
        isOnboarded: false,
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database profile upsert failed:', error);
    throw new Error('Failed to load user profile.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.profile = await upsertProfileForFirebaseUser(decoded);
    next();
  } catch (error) {
    console.error('Authentication failed:', error);
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.profile = await upsertProfileForFirebaseUser(decoded);
  } catch {
    // Ignore invalid optional auth header and continue as anonymous viewer
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.profile || req.profile.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access is required for this action.' });
    return;
  }
  next();
};
