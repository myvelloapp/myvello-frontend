/**
 * 5-Minute Sliding Window Client-Side Deduplicator.
 * Prevents duplicate captures when both Bank SMS and UPI app notifications fire for one debit.
 */

export interface DedupEntry {
  amount: number;
  merchant: string;
  timestampMs: number;
  fingerprint: string;
}

const FIVE_MIN_MS = 5 * 60 * 1000;

export function normalizeMerchantKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b(pvt|ltd|limited|india|private|llc|inc|billdesk|razorpay|upi|autopay)\b/gi, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "unknown";
}

export function buildClientFingerprint(
  amount: number,
  merchant: string,
  timestamp: Date
): string {
  const bucket = Math.floor(timestamp.getTime() / FIVE_MIN_MS);
  const key = `${amount.toFixed(2)}|${normalizeMerchantKey(merchant)}|${bucket}`;
  // Lightweight deterministic hash (server computes cryptographic SHA-256)
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fp_${(hash >>> 0).toString(16)}`;
}

export class LocalDedupWindow {
  private entries: DedupEntry[] = [];

  public isDuplicate(amount: number, merchant: string, timestamp: Date): boolean {
    const nowMs = timestamp.getTime();
    this.entries = this.entries.filter((e) => Math.abs(nowMs - e.timestampMs) <= FIVE_MIN_MS);

    const norm = normalizeMerchantKey(merchant);
    const match = this.entries.find((e) => {
      if (Math.abs(e.amount - amount) > 0.01) return false;
      return (
        e.merchant === norm ||
        e.merchant.includes(norm) ||
        norm.includes(e.merchant) ||
        norm === "upi_autopay" ||
        e.merchant === "upi_autopay"
      );
    });

    if (match) return true;

    this.entries.push({
      amount,
      merchant: norm,
      timestampMs: nowMs,
      fingerprint: buildClientFingerprint(amount, merchant, timestamp),
    });

    return false;
  }
}
