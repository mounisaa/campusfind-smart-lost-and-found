export type UserRole = 'student' | 'faculty' | 'admin';

export interface ProfileDTO {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  studentFacultyId: string;
  department: string;
  role: UserRole;
  avatarUrl: string;
  notifyMatches: boolean;
  notifyClaims: boolean;
  notifyStatus: boolean;
  isOnboarded: boolean;
  createdAt: string;
}

export interface ItemDTO {
  id: number;
  type: 'lost' | 'found';
  reporterId: number;
  reporterName?: string;
  title: string;
  category: string;
  description: string;
  brand: string;
  color: string;
  distinguishingFeatures?: string; // Lost items only (or owner/admin)
  hasPrivateVerificationNotes?: boolean;
  privateNotes?: string; // Admin / finder only on found items
  date: string;
  time: string;
  location: string;
  locationDetails: string;
  imageUrl: string;
  status: string;
  createdAt: string;
  matchCount?: number;
}

export interface MatchBreakdownDTO {
  category: number;
  title: number;
  description: number;
  location: number;
  color: number;
  brand: number;
  date: number;
}

export interface MatchDTO {
  id: number;
  lostItemId: number;
  foundItemId: number;
  score: number;
  breakdown: MatchBreakdownDTO;
  status: string;
  createdAt: string;
  lostItem: ItemDTO;
  foundItem: ItemDTO;
}

export interface ClaimEvidenceDTO {
  id: number;
  claimId: number;
  evidenceType: string;
  label: string;
  content: string;
  createdAt: string;
}

export interface ClaimDTO {
  id: number;
  itemType: 'found' | 'lost';
  foundItemId: number | null;
  lostItemId: number | null;
  claimantId: number;
  claimantName?: string;
  claimantEmail?: string;
  claimantStudentId?: string;
  claimantDepartment?: string;
  ownershipExplanation: string;
  identifyingDetails: string;
  approxLossDate: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'completed';
  collectionInstructions: string;
  adminNotes: string;
  reviewedBy: number | null;
  reviewedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  itemTitle?: string;
  itemCategory?: string;
  itemLocation?: string;
  itemImageUrl?: string;
  itemDate?: string;
  evidence?: ClaimEvidenceDTO[];
}

export interface NotificationDTO {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  linkTab: string;
  relatedItemId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogDTO {
  id: number;
  actorId: number | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: number | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface PublicStatsDTO {
  itemsReported: number;
  itemsFound: number;
  successfulReturns: number;
  activeUsers: number;
}

export interface DashboardSummaryDTO {
  myLostCount: number;
  myFoundCount: number;
  potentialMatchesCount: number;
  recoveredCount: number;
  unreadNotifications: number;
  recentActivity: Array<{
    id: string;
    kind: 'lost' | 'found' | 'claim' | 'match';
    title: string;
    subtitle: string;
    status: string;
    createdAt: string;
  }>;
  matches: MatchDTO[];
}

export interface AdminOverviewDTO {
  totals: {
    lostReports: number;
    foundReports: number;
    pendingClaims: number;
    returnedItems: number;
    activeUsers: number;
    potentialMatches: number;
  };
  monthlyTrends: Array<{
    month: string;
    lost: number;
    found: number;
    returned: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    lost: number;
    found: number;
  }>;
  locationDistribution: Array<{
    location: string;
    count: number;
  }>;
  auditLogs: AuditLogDTO[];
}

export type AppView =
  | 'landing'
  | 'auth'
  | 'browse'
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'my-reports'
  | 'my-claims'
  | 'matches'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin';
