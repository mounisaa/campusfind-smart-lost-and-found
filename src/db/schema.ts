import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface MatchBreakdown {
  category: number;
  title: number;
  description: number;
  location: number;
  color: number;
  brand: number;
  date: number;
}

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull(),
    studentFacultyId: text('student_faculty_id').default('').notNull(),
    department: text('department').default('').notNull(),
    role: text('role').default('student').notNull(), // 'student' | 'faculty' | 'admin'
    avatarUrl: text('avatar_url').default('').notNull(),
    notifyMatches: boolean('notify_matches').default(true).notNull(),
    notifyClaims: boolean('notify_claims').default(true).notNull(),
    notifyStatus: boolean('notify_status').default(true).notNull(),
    isOnboarded: boolean('is_onboarded').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('profiles_uid_idx').on(table.uid),
    index('profiles_email_idx').on(table.email),
    index('profiles_role_idx').on(table.role),
  ],
);

export const lostItems = pgTable(
  'lost_items',
  {
    id: serial('id').primaryKey(),
    reporterId: integer('reporter_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    brand: text('brand').default('').notNull(),
    color: text('color').default('').notNull(),
    distinguishingFeatures: text('distinguishing_features').default('').notNull(),
    dateLost: text('date_lost').notNull(), // YYYY-MM-DD
    timeLost: text('time_lost').default('').notNull(),
    location: text('location').notNull(),
    locationDetails: text('location_details').default('').notNull(),
    imageUrl: text('image_url').default('').notNull(),
    status: text('status').default('open').notNull(), // 'draft' | 'open' | 'matched' | 'recovered' | 'closed'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('lost_items_reporter_idx').on(table.reporterId),
    index('lost_items_category_idx').on(table.category),
    index('lost_items_location_idx').on(table.location),
    index('lost_items_status_idx').on(table.status),
    index('lost_items_created_idx').on(table.createdAt),
  ],
);

export const foundItems = pgTable(
  'found_items',
  {
    id: serial('id').primaryKey(),
    reporterId: integer('reporter_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    brand: text('brand').default('').notNull(),
    color: text('color').default('').notNull(),
    privateNotes: text('private_notes').default('').notNull(), // Never exposed publicly
    dateFound: text('date_found').notNull(), // YYYY-MM-DD
    timeFound: text('time_found').default('').notNull(),
    location: text('location').notNull(),
    locationDetails: text('location_details').default('').notNull(),
    imageUrl: text('image_url').default('').notNull(),
    status: text('status').default('open').notNull(), // 'open' | 'matched' | 'claimed' | 'returned' | 'closed'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('found_items_reporter_idx').on(table.reporterId),
    index('found_items_category_idx').on(table.category),
    index('found_items_location_idx').on(table.location),
    index('found_items_status_idx').on(table.status),
    index('found_items_created_idx').on(table.createdAt),
  ],
);

export const itemMatches = pgTable(
  'item_matches',
  {
    id: serial('id').primaryKey(),
    lostItemId: integer('lost_item_id')
      .references(() => lostItems.id, { onDelete: 'cascade' })
      .notNull(),
    foundItemId: integer('found_item_id')
      .references(() => foundItems.id, { onDelete: 'cascade' })
      .notNull(),
    score: integer('score').notNull(),
    breakdown: jsonb('breakdown').$type<MatchBreakdown>().notNull(),
    status: text('status').default('active').notNull(), // 'active' | 'dismissed' | 'claimed'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('item_matches_pair_idx').on(table.lostItemId, table.foundItemId),
    index('item_matches_score_idx').on(table.score),
    index('item_matches_lost_idx').on(table.lostItemId),
    index('item_matches_found_idx').on(table.foundItemId),
  ],
);

export const ownershipClaims = pgTable(
  'ownership_claims',
  {
    id: serial('id').primaryKey(),
    itemType: text('item_type').default('found').notNull(), // 'found' | 'lost'
    foundItemId: integer('found_item_id').references(() => foundItems.id, {
      onDelete: 'set null',
    }),
    lostItemId: integer('lost_item_id').references(() => lostItems.id, {
      onDelete: 'set null',
    }),
    claimantId: integer('claimant_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    ownershipExplanation: text('ownership_explanation').notNull(),
    identifyingDetails: text('identifying_details').notNull(),
    approxLossDate: text('approx_loss_date').default('').notNull(),
    status: text('status').default('pending').notNull(), // 'pending' | 'under_review' | 'approved' | 'rejected' | 'completed'
    collectionInstructions: text('collection_instructions').default('').notNull(),
    adminNotes: text('admin_notes').default('').notNull(),
    reviewedBy: integer('reviewed_by').references(() => profiles.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('claims_claimant_idx').on(table.claimantId),
    index('claims_found_item_idx').on(table.foundItemId),
    index('claims_status_idx').on(table.status),
    index('claims_created_idx').on(table.createdAt),
  ],
);

export const claimEvidence = pgTable(
  'claim_evidence',
  {
    id: serial('id').primaryKey(),
    claimId: integer('claim_id')
      .references(() => ownershipClaims.id, { onDelete: 'cascade' })
      .notNull(),
    evidenceType: text('evidence_type').notNull(), // 'photo' | 'receipt' | 'description' | 'serial_number'
    label: text('label').notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('claim_evidence_claim_idx').on(table.claimId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    type: text('type').notNull(), // 'match_found' | 'claim_submitted' | 'claim_under_review' | 'claim_approved' | 'claim_rejected' | 'item_returned' | 'status_updated'
    title: text('title').notNull(),
    message: text('message').notNull(),
    linkTab: text('link_tab').default('dashboard').notNull(),
    relatedItemId: integer('related_item_id'),
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('notifications_user_idx').on(table.userId),
    index('notifications_unread_idx').on(table.userId, table.isRead),
    index('notifications_created_idx').on(table.createdAt),
  ],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorId: integer('actor_id').references(() => profiles.id, {
      onDelete: 'set null',
    }),
    actorEmail: text('actor_email').default('').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    details: jsonb('details').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_entity_idx').on(table.entityType, table.entityId),
    index('audit_logs_created_idx').on(table.createdAt),
  ],
);

export const profilesRelations = relations(profiles, ({ many }) => ({
  lostItems: many(lostItems),
  foundItems: many(foundItems),
  claims: many(ownershipClaims),
  notifications: many(notifications),
}));

export const lostItemsRelations = relations(lostItems, ({ one, many }) => ({
  reporter: one(profiles, {
    fields: [lostItems.reporterId],
    references: [profiles.id],
  }),
  matches: many(itemMatches),
}));

export const foundItemsRelations = relations(foundItems, ({ one, many }) => ({
  reporter: one(profiles, {
    fields: [foundItems.reporterId],
    references: [profiles.id],
  }),
  matches: many(itemMatches),
  claims: many(ownershipClaims),
}));

export const ownershipClaimsRelations = relations(ownershipClaims, ({ one, many }) => ({
  claimant: one(profiles, {
    fields: [ownershipClaims.claimantId],
    references: [profiles.id],
  }),
  foundItem: one(foundItems, {
    fields: [ownershipClaims.foundItemId],
    references: [foundItems.id],
  }),
  evidence: many(claimEvidence),
}));

export const claimEvidenceRelations = relations(claimEvidence, ({ one }) => ({
  claim: one(ownershipClaims, {
    fields: [claimEvidence.claimId],
    references: [ownershipClaims.id],
  }),
}));
