export const ITEM_CATEGORIES = [
  'ID Cards',
  'Mobile Phones',
  'Wallets',
  'Books',
  'Calculators',
  'Keys',
  'Electronics',
  'Bags',
  'Accessories',
  'Other',
] as const;

export const CAMPUS_LOCATIONS = [
  'Library',
  'Cafeteria',
  'Auditorium',
  'Classroom',
  'Laboratory',
  'Parking Area',
  'Hostel',
  'Sports Ground',
  'Main Entrance',
  'Engineering Block',
  'Student Center',
  'Other',
] as const;

export const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
  'Mathematics & Statistics',
  'Physics & Applied Sciences',
  'Business & Management',
  'Design & Architecture',
  'Biotechnology',
  'Humanities & Social Sciences',
  'Administration',
] as const;

export const CLAIM_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  completed: 'Completed',
};

export const ITEM_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  open: 'Open',
  matched: 'Matched',
  claimed: 'Claim Pending',
  recovered: 'Recovered',
  returned: 'Returned',
  closed: 'Closed',
};

export const GENERATED_ITEM_IMAGES = {
  calculator: '/src/assets/images/item_calculator_1797997971395.jpg',
  headphones: '/src/assets/images/item_headphones_1797997970989.jpg',
  wallet: '/src/assets/images/item_wallet_1797997972017.jpg',
  backpack: '/src/assets/images/item_backpack_1797997971022.jpg',
  heroCampus: '/src/assets/images/hero_campus_aerial_1797997970557.jpg',
  authLibrary: '/src/assets/images/auth_campus_library_1797997969820.jpg',
} as const;

export const MATCH_WEIGHTS = {
  category: 20,
  title: 20,
  description: 20,
  location: 15,
  color: 10,
  brand: 10,
  date: 5,
} as const;

export function formatShortDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '—';
  const d = typeof dateStr === 'string' ? new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`) : dateStr;
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '';
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(d);
}

export function isValidImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/images/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
