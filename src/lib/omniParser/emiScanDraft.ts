import type { ExtractedEventData } from "./types";
import type { EmiListItem } from "@/services/emiService";
import { normalizeMerchantKey } from "./deduplicator";

export interface ScannedEmiDraft {
  discoveryId?: number;
  source?: string;
  bankName?: string;
  loanName?: string;
  loanCategory?: string;
  loanReference?: string;
  originalAmount?: number;
  emiAmount?: number;
  interestRate?: number;
  processingFee?: number;
  tenureMonths?: number;
  paidEmisCount?: number;
  loanStartDate?: string;
  firstEmiDate?: string;
  dueDay?: number;
  currency?: string;
  paymentMethod?: string;
  debitBankName?: string;
  debitAccountNumber?: string;
  notes?: string;
}

const DRAFT_STORAGE_KEY = "myvello_scanned_emi_draft";

function isGenericProductTitle(value?: string): boolean {
  if (!value) return false;
  return /^(Two Wheeler|Four Wheeler|Car|Auto|Personal|Home|Housing|Business|Education|Consumer Durable|Gold)\s+(Finance|Loan|EMI)$/i.test(
    value.trim()
  );
}

export function buildDraftFromExtractedEvent(
  data: ExtractedEventData,
  meta?: { discoveryId?: number; source?: string }
): ScannedEmiDraft {
  const hint = data.emi_hint;
  const rawMerchant = (hint?.lender || data.merchant_name || "").trim();
  const isProductTitleOnly =
    isGenericProductTitle(rawMerchant) || rawMerchant === "Recurring Payment";

  const firstEmiDate = hint?.first_emi_date || data.transaction_date;
  const dueDay =
    hint?.due_day ||
    (firstEmiDate ? parseInt(firstEmiDate.split("-")[2] || "", 10) || undefined : undefined);

  return {
    discoveryId: meta?.discoveryId,
    source: meta?.source,
    bankName: isProductTitleOnly ? "" : rawMerchant,
    loanName: hint?.loan_name || (isProductTitleOnly ? rawMerchant : `${rawMerchant} EMI`),
    loanCategory: hint?.loan_category || "Personal Loan",
    loanReference: hint?.loan_reference,
    originalAmount: hint?.original_loan_amount,
    emiAmount: data.amount,
    interestRate: hint?.interest_rate,
    processingFee: hint?.processing_fee,
    tenureMonths: hint?.tenure_months,
    paidEmisCount: hint?.paid_emis_count,
    loanStartDate: hint?.loan_start_date,
    firstEmiDate,
    dueDay,
    currency: data.currency || "INR",
    paymentMethod: hint?.payment_method,
    debitBankName: hint?.debit_bank_name,
    debitAccountNumber: hint?.debit_account_number,
    notes: meta?.source ? `Pre-filled via ${meta.source.replace(/_/g, " ")}` : "Pre-filled via On-Device Scanner",
  };
}

export function saveScannedEmiDraft(draft: ScannedEmiDraft): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore quota/storage restrictions
  }
}

export function readScannedEmiDraft(): ScannedEmiDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScannedEmiDraft;
  } catch {
    return null;
  }
}

export function clearScannedEmiDraft(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface DuplicateEmiMatch {
  emi: EmiListItem;
  matchReason: "loan_reference" | "loan_signature";
}

function tokensOverlapKey(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const tokA = a.split("_").filter((t) => t.length >= 3);
  const tokB = b.split("_").filter((t) => t.length >= 3);
  return tokA.some((t) => tokB.includes(t));
}

export function findDuplicateExistingEmi(
  criteria: {
    loanReference?: string;
    bankName?: string;
    loanName?: string;
    originalAmount?: number;
    emiAmount?: number;
    tenureMonths?: number;
  },
  existingEmis: EmiListItem[]
): DuplicateEmiMatch | null {
  const candidates = existingEmis.filter(
    (e) => e.status === "active" || e.status === "completed"
  );
  if (candidates.length === 0) return null;

  const refNorm = (criteria.loanReference || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (refNorm.length >= 4) {
    const exactRef = candidates.find(
      (e) =>
        (e.loan_reference || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase() === refNorm
    );
    if (exactRef) {
      return { emi: exactRef, matchReason: "loan_reference" };
    }
  }

  const emiAmt = criteria.emiAmount || 0;
  const principal = criteria.originalAmount || 0;
  const tenure = criteria.tenureMonths || 0;
  const combinedNorm = normalizeMerchantKey(
    `${criteria.bankName || ""} ${criteria.loanName || ""}`.trim()
  );

  if (emiAmt > 0 && principal > 0 && tenure > 0) {
    for (const loan of candidates) {
      const emiMatch =
        Math.abs(Number(loan.emi_amount) - emiAmt) <= Math.max(5, emiAmt * 0.01);
      const principalMatch =
        Math.abs(Number(loan.original_loan_amount) - principal) <=
        Math.max(25, principal * 0.01);
      const tenureMatch = Number(loan.total_emis) === tenure;
      if (!(emiMatch && principalMatch && tenureMatch)) continue;

      const existingNorm = normalizeMerchantKey(
        `${loan.lender_name} ${loan.loan_name}`.trim()
      );
      if (combinedNorm === "unknown" || tokensOverlapKey(combinedNorm, existingNorm)) {
        return { emi: loan, matchReason: "loan_signature" };
      }
    }
  }

  return null;
}
