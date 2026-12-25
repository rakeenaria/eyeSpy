import type { YearFilter } from '@/types/eyespy';

/**
 * Not every figure in the database counts the same things. These helpers say what a period
 * covers, so figures that cannot be compared are never added up or shown as one series.
 */

/**
 * Polda DIY year-end releases for 2022–2025 count traffic accidents (laka lantas) in the crime
 * total. The 2021 total and the 2026 Pusiknas figure leave them out.
 */
export function totalIncludesTraffic(year: number): boolean {
  return year >= 2022 && year <= 2025;
}

/** Years whose region and category figures come from Polres/Polda releases; earlier years use BPS. */
export const RELEASE_YEARS = [2024, 2025];

/** Source of the region and category figures; the archive holds single documented cases only. */
export function figureSource(year: YearFilter): 'bps' | 'release' | 'archive' {
  if (year === '2026') return 'archive';
  if (year === 'all' || RELEASE_YEARS.includes(Number(year))) return 'release';
  return 'bps';
}

/** Crime scene figures exist for 2026 only, so other single years leave them out. */
export function hasTkpFigures(year: YearFilter): boolean {
  return year === '2026' || year === 'all';
}
