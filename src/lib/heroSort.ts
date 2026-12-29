/**
 * Universal hero banner card sort (Method B):
 * 0. Upcoming / Today (`days >= 0`) — soonest first (`0, 1, 3, 30...`)
 * 1. Expired / Overdue (`days < 0`) — most recently expired first (`-1, -5, -30...`)
 * 2. Missing date / Lifetime (`days == null`) — last
 */
export function compareHeroDays(
  aDays: number | null | undefined,
  bDays: number | null | undefined
): number {
  const aBucket = aDays == null ? 2 : aDays >= 0 ? 0 : 1;
  const bBucket = bDays == null ? 2 : bDays >= 0 ? 0 : 1;
  if (aBucket !== bBucket) return aBucket - bBucket;
  if (aBucket === 0) return (aDays as number) - (bDays as number);
  if (aBucket === 1) return (bDays as number) - (aDays as number);
  return 0;
}
