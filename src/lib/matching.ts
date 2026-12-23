import type { MatchBreakdown } from '../db/schema.ts';

export interface MatchCandidateInput {
  title: string;
  category: string;
  description: string;
  brand: string;
  color: string;
  location: string;
  locationDetails?: string;
  date: string; // YYYY-MM-DD
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'was', 'were', 'has',
  'have', 'had', 'near', 'left', 'found', 'lost', 'item', 'very', 'some',
  'inside', 'outside', 'next', 'under', 'over', 'into', 'onto', 'about',
]);

function tokenize(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
  return new Set(cleaned);
}

function tokenSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      overlap += 1;
      continue;
    }
    // Partial prefix match for slight variations (e.g. "calc" vs "calculator")
    for (const candidate of setB) {
      if (
        (token.length >= 4 && candidate.startsWith(token)) ||
        (candidate.length >= 4 && token.startsWith(candidate))
      ) {
        overlap += 0.65;
        break;
      }
    }
  }

  const union = new Set([...setA, ...setB]).size;
  const jaccard = union > 0 ? overlap / union : 0;
  const containment = overlap / Math.min(setA.size, setB.size);
  return Math.min(1, jaccard * 0.55 + containment * 0.45);
}

function exactOrPartialStringScore(a: string, b: string): number {
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (!cleanA || !cleanB) return 0;
  if (cleanA === cleanB) return 1;
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return 0.85;
  return tokenSimilarity(cleanA, cleanB);
}

function computeDateCompatibility(lostDate: string, foundDate: string): number {
  const dLost = new Date(`${lostDate}T12:00:00`);
  const dFound = new Date(`${foundDate}T12:00:00`);
  if (Number.isNaN(dLost.getTime()) || Number.isNaN(dFound.getTime())) return 0.3;

  const diffDays = (dFound.getTime() - dLost.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < -2) return 0.1; // Found well before it was reported lost
  const absDiff = Math.abs(diffDays);
  if (absDiff <= 1) return 1;
  if (absDiff <= 3) return 0.85;
  if (absDiff <= 7) return 0.65;
  if (absDiff <= 14) return 0.45;
  if (absDiff <= 30) return 0.25;
  return 0.1;
}

/**
 * Deterministic 7-factor CampusFind similarity scorer (0–100):
 * Category (20%), Title (20%), Description (20%), Location (15%),
 * Color (10%), Brand (10%), Date Compatibility (5%).
 */
export function computeItemMatchScore(
  lost: MatchCandidateInput,
  found: MatchCandidateInput,
): { score: number; breakdown: MatchBreakdown } {
  const categoryScore =
    lost.category.trim().toLowerCase() === found.category.trim().toLowerCase()
      ? 20
      : 0;

  const titleScore = Math.round(tokenSimilarity(lost.title, found.title) * 20);

  const descriptionScore = Math.round(
    tokenSimilarity(
      `${lost.title} ${lost.description}`,
      `${found.title} ${found.description}`,
    ) * 20,
  );

  let locationScore = 0;
  if (lost.location.trim().toLowerCase() === found.location.trim().toLowerCase()) {
    locationScore = 15;
  } else {
    const locSim = tokenSimilarity(
      `${lost.location} ${lost.locationDetails ?? ''}`,
      `${found.location} ${found.locationDetails ?? ''}`,
    );
    locationScore = Math.round(locSim * 12);
  }

  const colorScore = Math.round(exactOrPartialStringScore(lost.color, found.color) * 10);
  const brandScore = Math.round(exactOrPartialStringScore(lost.brand, found.brand) * 10);
  const dateScore = Math.round(computeDateCompatibility(lost.date, found.date) * 5);

  const breakdown: MatchBreakdown = {
    category: categoryScore,
    title: titleScore,
    description: descriptionScore,
    location: locationScore,
    color: colorScore,
    brand: brandScore,
    date: dateScore,
  };

  const total =
    breakdown.category +
    breakdown.title +
    breakdown.description +
    breakdown.location +
    breakdown.color +
    breakdown.brand +
    breakdown.date;

  return {
    score: Math.max(0, Math.min(100, total)),
    breakdown,
  };
}

export const MIN_MATCH_SCORE_THRESHOLD = 45;
