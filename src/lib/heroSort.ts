/**
 * Universal hero banner card sort (1-day overdue grace front):
 * 0. Yesterday overdue (-1), Today (0), Upcoming (1, 2, 3...) — ascending (`-1, 0, 1, 3, 30...`)
 * 1. Older Expired / Overdue (`days < -1`) — most recently expired first (`-2, -5, -30...`)
 * 2. Missing date / Lifetime (`days == null`) — last
 */
export function compareHeroDays(
  aDays: number | null | undefined,
  bDays: number | null | undefined
): number {
  const aBucket = aDays == null ? 2 : aDays >= -1 ? 0 : 1;
  const bBucket = bDays == null ? 2 : bDays >= -1 ? 0 : 1;
  if (aBucket !== bBucket) return aBucket - bBucket;
  if (aBucket === 0) return (aDays as number) - (bDays as number);
  if (aBucket === 1) return (bDays as number) - (aDays as number);
  return 0;
}
