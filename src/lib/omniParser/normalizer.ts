import type { BillingCycle, ExtractedEventData } from "./types";

const KNOWN_MERCHANT_MAP: Array<{
  patterns: string[];
  merchant: string;
  categorySlug: string;
  defaultModule?: "subscription" | "emi";
}> = [
  { patterns: ["netflix"], merchant: "Netflix", categorySlug: "video-streaming" },
  { patterns: ["spotify"], merchant: "Spotify", categorySlug: "music" },
  { patterns: ["amazon prime", "prime video"], merchant: "Amazon Prime", categorySlug: "shopping-membership" },
  { patterns: ["youtube premium", "youtube"], merchant: "YouTube Premium", categorySlug: "video-streaming" },
  { patterns: ["hotstar", "jiohotstar", "disney+"], merchant: "JioHotstar", categorySlug: "video-streaming" },
  { patterns: ["icloud"], merchant: "Apple iCloud", categorySlug: "cloud-storage" },
  { patterns: ["apple.com/bill", "apple services"], merchant: "Apple Services", categorySlug: "software" },
  { patterns: ["google one"], merchant: "Google One", categorySlug: "cloud-storage" },
  { patterns: ["google play"], merchant: "Google Play", categorySlug: "software" },
  { patterns: ["chatgpt", "openai"], merchant: "ChatGPT Plus", categorySlug: "ai-tools" },
  { patterns: ["claude", "anthropic"], merchant: "Claude Pro", categorySlug: "ai-tools" },
  { patterns: ["adobe"], merchant: "Adobe Creative Cloud", categorySlug: "software" },
  { patterns: ["microsoft 365"], merchant: "Microsoft 365", categorySlug: "productivity" },
  { patterns: ["canva"], merchant: "Canva Pro", categorySlug: "software" },
  { patterns: ["jiofiber"], merchant: "JioFiber", categorySlug: "internet" },
  { patterns: ["airtel black", "airtel xstream", "airtel"], merchant: "Airtel", categorySlug: "internet" },
  { patterns: ["bajaj finserv", "bajaj"], merchant: "Bajaj Finserv", categorySlug: "other", defaultModule: "emi" },
  { patterns: ["home credit"], merchant: "Home Credit", categorySlug: "other", defaultModule: "emi" },
  { patterns: ["lazypay"], merchant: "LazyPay", categorySlug: "other", defaultModule: "emi" },
  { patterns: ["slice"], merchant: "Slice", categorySlug: "other", defaultModule: "emi" },
  { patterns: ["tata capital"], merchant: "Tata Capital", categorySlug: "other", defaultModule: "emi" },
  { patterns: ["hdfc bank", "hdfc"], merchant: "HDFC Bank", categorySlug: "other" },
  { patterns: ["icici bank", "icici"], merchant: "ICICI Bank", categorySlug: "other" },
  { patterns: ["sbi", "state bank"], merchant: "SBI", categorySlug: "other" },
];

/**
 * Zero-OTP & Noise Guard: drops short security OTPs, verification codes, CVV/PIN alerts,
 * and casual P2P/promotional spam immediately on-device before extraction runs.
 * Multi-page loan agreements, sanction letters, and tax invoices are exempted because legal
 * T&Cs often mention OTP or promotional scheme clauses in body text.
 */
export function isSensitiveOrNonFinancial(fullText: string): string | null {
  const lower = fullText.toLowerCase();

  const isLongStructuredDoc =
    fullText.length >= 450 ||
    /\b(sanction letter|loan agreement|key fact statement|mitc|equated monthly instalment|emi amount|tax invoice|account statement)\b/i.test(
      lower
    );

  if (isLongStructuredDoc) {
    return null;
  }

  if (/\b(otp|one time password|one-time password|verification code|cvv|mpin|upi pin|secret code|do not share)\b/i.test(lower)) {
    return "otp_or_security_shield";
  }

  if (/\b(pre-approved|eligible for|apply now|loan offer|upgrade now|missed|friend request|liked your)\b/i.test(lower)) {
    return "promotional_or_social";
  }

  return null;
}

function parsePositiveAmount(raw: string | undefined): number | null {
  if (!raw) return null;
  const val = parseFloat(raw.replace(/,/g, ""));
  if (!Number.isNaN(val) && val > 0 && val < 100_000_000) {
    return Math.round(val * 100) / 100;
  }
  return null;
}

export function extractCurrency(fullText: string): string {
  if (/(₹|inr|\brs\.?\b)/i.test(fullText)) return "INR";
  if (/(\$|usd)/i.test(fullText)) return "USD";
  if (/(€|eur)/i.test(fullText)) return "EUR";
  if (/(£|gbp)/i.test(fullText)) return "GBP";
  if (/\baed\b/i.test(fullText)) return "AED";
  return "INR";
}

export function extractAmount(fullText: string): number | null {
  const patterns = [
    /(?:rs\.?|inr|₹|\$|usd|€|eur|£|gbp)\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
    /(?:amount|paid|debited|billed|emi of|mandate of|charged|total)\s*(?:rs\.?|inr|₹|\$)?\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
  ];

  for (const regex of patterns) {
    const match = fullText.match(regex);
    if (match?.[1]) {
      const val = parseFloat(match[1].replace(/,/g, ""));
      if (!Number.isNaN(val) && val > 0 && val < 10_000_000) {
        return Math.round(val * 100) / 100;
      }
    }
  }
  return null;
}

export function extractBillingCycle(fullText: string): BillingCycle {
  const lower = fullText.toLowerCase();
  if (/\b(annual|annually|yearly|per year|\/yr|12 months)\b/.test(lower)) return "yearly";
  if (/\b(quarter|quarterly|3 months)\b/.test(lower)) return "quarterly";
  if (/\b(half[- ]yearly|6 months)\b/.test(lower)) return "half_yearly";
  if (/\b(weekly|per week|\/wk)\b/.test(lower)) return "weekly";
  return "monthly";
}

export function extractMerchant(title: string, text: string): {
  merchant: string;
  categorySlug: string | null;
  known: boolean;
} {
  const combinedRaw = `${title}\n${text}`;

  // 0. Explicit labeled Lender / Lending Partner / Financier / NBFC (covers any unlisted Indian NBFC)
  const labeledLenderMatch = combinedRaw.match(
    /(?:lending\s+partner|finance\s+partner|lender(?:\s+name)?|financier|nbfc(?:\s+name)?)\s*[:\-–]\s*([A-Za-z0-9][A-Za-z0-9 &.,'()-]{2,60}?)(?=\r?\n|$|\s+(?:loan\s+id|loan\s+no|application|tenure|emi|amount))/i
  );
  if (labeledLenderMatch?.[1]) {
    const lender = labeledLenderMatch[1].replace(/[.,\s]+$/, "").trim();
    if (lender.length >= 2 && !/^(your|account|bank|na|none)$/i.test(lender)) {
      return { merchant: lender, categorySlug: "other", known: true };
    }
  }

  const combined = `${title} ${text}`.toLowerCase();

  for (const entry of KNOWN_MERCHANT_MAP) {
    if (entry.patterns.some((p) => combined.includes(p))) {
      return {
        merchant: entry.merchant,
        categorySlug: entry.categorySlug,
        known: true,
      };
    }
  }

  // Extract merchant after "to ", "at ", "towards ", "for " in UPI/SMS alerts
  const recipientMatch = `${title} ${text}`.match(
    /(?:towards|paid to|to|at|for|merchant)\s+([A-Za-z0-9][A-Za-z0-9 &._-]{2,32}?)(?:\s+(?:via|on|for|ref|upi|rs|inr|₹|\.)|$)/i
  );
  if (recipientMatch?.[1]) {
    const cleaned = recipientMatch[1].trim();
    if (cleaned.length >= 2 && !/^(your|account|bank|card|upi)$/i.test(cleaned)) {
      return { merchant: cleaned, categorySlug: "other", known: false };
    }
  }

  const teamMatch = combinedRaw.match(/(?:^|\n|\s)-?\s*team\s+([A-Za-z0-9][A-Za-z0-9 &.-]{2,30})/i);
  if (teamMatch?.[1]) {
    const team = teamMatch[1].trim();
    if (team.length >= 2) {
      return { merchant: team, categorySlug: "other", known: false };
    }
  }

  const cleanTitle = title.replace(/[^A-Za-z0-9 &.]/g, " ").trim();
  if (cleanTitle.length >= 2 && cleanTitle.length <= 40) {
    return { merchant: cleanTitle, categorySlug: "other", known: false };
  }

  return { merchant: "Recurring Payment", categorySlug: "other", known: false };
}

export function extractEmiTenureHint(fullText: string): number | undefined {
  const labeledMatch = fullText.match(
    /loan\s+tenure(?:\s*\(in\s+months\))?[\s\S]{0,60}?[:\-–]\s*(\d{1,3})(?:\.0+)?\b/i
  );
  if (labeledMatch?.[1]) {
    const num = parseInt(labeledMatch[1], 10);
    if (num >= 2 && num <= 360) return num;
  }

  const match = fullText.match(/(\d{1,3})\s*(?:months?|mos|installments?|instalments?|emis?)\b/i);
  if (match?.[1]) {
    const num = parseInt(match[1], 10);
    if (num >= 2 && num <= 360) return num;
  }
  const ofMatch = fullText.match(/\b(?:emi|installment|instalment)\s*\d+\s*(?:of|\/)\s*(\d{1,3})\b/i);
  if (ofMatch?.[1]) {
    const num = parseInt(ofMatch[1], 10);
    if (num >= 2 && num <= 360) return num;
  }
  return undefined;
}

export interface LoanDocumentDetails {
  emiAmount?: number;
  originalLoanAmount?: number;
  principalOutstanding?: number;
  tenureMonths?: number;
  interestRate?: number;
  firstEmiDate?: string;
  loanStartDate?: string;
  nextInstalmentDate?: string;
  dueDay?: number;
  loanName?: string;
  loanCategory?: string;
  loanReference?: string;
  processingFee?: number;
  merchantOverride?: string;
  paidEmisCount?: number;
  paymentMethod?: string;
  debitBankName?: string;
  debitAccountNumber?: string;
}

function normalizeCustomerBankName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  const upper = cleaned.toUpperCase();
  const map: Record<string, string> = {
    "FEDERAL BANK": "Federal Bank",
    "HDFC BANK": "HDFC Bank",
    "ICICI BANK": "ICICI Bank",
    "AXIS BANK": "Axis Bank",
    "KOTAK MAHINDRA BANK": "Kotak Mahindra Bank",
    "KOTAK BANK": "Kotak Mahindra Bank",
    "STATE BANK OF INDIA": "State Bank of India",
    "SBI": "State Bank of India",
    "INDUSIND BANK": "IndusInd Bank",
    "YES BANK": "Yes Bank",
    "IDFC FIRST BANK": "IDFC First Bank",
    "CANARA BANK": "Canara Bank",
    "BANK OF BARODA": "Bank of Baroda",
    "PUNJAB NATIONAL BANK": "Punjab National Bank",
    "UNION BANK OF INDIA": "Union Bank of India",
  };
  if (map[upper]) return map[upper];
  return cleaned
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function mapTitleToLoanCategory(title?: string): string {
  const lower = (title || "").toLowerCase();
  if (/two wheeler|bike|scooter|car|auto|four wheeler|vehicle/.test(lower)) return "Vehicle Loan";
  if (/home|housing|mortgage/.test(lower)) return "Home Loan";
  if (/personal/.test(lower)) return "Personal Loan";
  if (/education|student/.test(lower)) return "Education Loan";
  if (/consumer|appliance|mobile|laptop|electronics|durable/.test(lower)) return "Consumer Durable";
  if (/gold/.test(lower)) return "Gold Loan";
  if (/business|msme|working capital/.test(lower)) return "Business Loan";
  return "Other";
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function parseDateFromSnippet(snippet: string): { iso: string; day: number } | null {
  const isoMatch = snippet.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (isoMatch) {
    const year = isoMatch[1];
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return {
        iso: `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
      };
    }
  }

  const monthWordMatch = snippet.match(
    /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s,]*(\d{4})/i
  );
  if (monthWordMatch) {
    const d = parseInt(monthWordMatch[1], 10);
    const m = MONTH_MAP[monthWordMatch[2].toLowerCase()];
    const year = monthWordMatch[3];
    if (m && d >= 1 && d <= 31) {
      return {
        iso: `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
      };
    }
  }

  const dmyMatch = snippet.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) {
    let first = parseInt(dmyMatch[1], 10);
    let second = parseInt(dmyMatch[2], 10);
    const year = dmyMatch[3];
    if (second > 12 && first <= 12) {
      const tmp = first;
      first = second;
      second = tmp;
    }
    if (first >= 1 && first <= 31 && second >= 1 && second <= 12) {
      return {
        iso: `${year}-${String(second).padStart(2, "0")}-${String(first).padStart(2, "0")}`,
        day: first,
      };
    }
  }

  return null;
}

function subtractMonthsFromIso(isoDate: string, monthsBack: number): string | undefined {
  const parts = isoDate.split("-").map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return undefined;
  const [y0, m0, d0] = parts;
  const totalMonths = y0 * 12 + (m0 - 1) - monthsBack;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12; // 0-11
  const daysInMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(d0, daysInMonth);
  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

function estimateTheoreticalEmi(
  principal: number,
  tenureMonths: number,
  annualRate?: number
): number {
  const r = (annualRate ?? 15) / 1200;
  if (r <= 0 || tenureMonths <= 0) return principal / Math.max(1, tenureMonths);
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

function stripLeadingOcrRupeeDigit(
  rawStr: string,
  val: number,
  predicate: (candidate: number) => boolean
): number {
  if (/^[23]/.test(rawStr.trim()) && rawStr.replace(/,/g, "").length >= 4) {
    const withoutFirst = rawStr.trim().slice(1).replace(/^,/, "");
    const stripped = parsePositiveAmount(withoutFirst);
    if (stripped && predicate(stripped)) {
      return stripped;
    }
  }
  return val;
}

function recoverPaidEmisFromOutstanding(
  principal: number,
  outstanding: number,
  emiAmount: number,
  tenureMonths: number,
  annualRate?: number
): { paidCount: number; balanceDiff: number } | null {
  if (principal <= 0 || outstanding <= 0 || outstanding >= principal || emiAmount <= 0 || tenureMonths <= 1) {
    return null;
  }

  const r = (annualRate ?? 15) / 1200;
  let bal = principal;
  let bestK = 0;
  let bestDiff = Infinity;

  for (let k = 1; k <= tenureMonths; k++) {
    bal = bal * (1 + r) - emiAmount;
    const diff = Math.abs(bal - outstanding);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestK = k;
    }
  }

  if (bestK > 0 && bestDiff <= principal * 0.035) {
    return { paidCount: bestK, balanceDiff: bestDiff };
  }
  return null;
}

/**
 * Computes how many monthly EMI due dates have already occurred up to `referenceDate`
 * (inclusive of due date == today), clamped to `[0, tenureMonths]`.
 */
export function calculateElapsedEmis(
  firstEmiDateStr: string,
  tenureMonths?: number,
  referenceDate: Date = new Date()
): number {
  const parts = firstEmiDateStr.split("-").map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;

  const [startYear, startMonth, dueDay] = parts;
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  const maxMonths = tenureMonths && tenureMonths > 0 ? tenureMonths : 600;
  let elapsed = 0;

  for (let i = 0; i < maxMonths; i++) {
    const totalMonths = startMonth - 1 + i;
    const y = startYear + Math.floor(totalMonths / 12);
    const m = (totalMonths % 12) + 1;
    const daysInMonth = new Date(y, m, 0).getDate();
    const actualDay = Math.min(dueDay, daysInMonth);

    if (
      y < refYear ||
      (y === refYear && m < refMonth) ||
      (y === refYear && m === refMonth && actualDay <= refDay)
    ) {
      elapsed++;
    } else {
      break;
    }
  }

  return elapsed;
}

export function extractLoanDocumentDetails(
  fullText: string,
  merchant: string,
  referenceDate: Date = new Date()
): LoanDocumentDetails {
  const details: LoanDocumentDetails = {};

  // 0. Product / Loan Title (useful both for loan_name and cropped screenshots lacking bank name)
  const knownLoanProductMatch =
    fullText.match(
      /product\s+type\s*(?:[:\-–]\s*|\s+)(Two Wheeler Finance|Two Wheeler Loan|Four Wheeler Loan|Car Loan|Auto Loan|Personal Loan|Home Loan|Housing Loan|Business Loan|Education Loan|Consumer Durable Loan|Gold Loan)\b/i
    ) ||
    fullText.match(
      /\b(Two Wheeler Finance|Two Wheeler Loan|Four Wheeler Finance|Four Wheeler Loan|Car Loan|Auto Loan|Personal Loan|Home Loan|Housing Loan|Business Loan|Education Loan|Consumer Durable Loan|Gold Loan)\b/i
    );
  const rawProductTitle = knownLoanProductMatch?.[1]?.trim();
  if (rawProductTitle) {
    details.loanCategory = mapTitleToLoanCategory(rawProductTitle);
    if (merchant === "Recurring Payment" || merchant === "Loan") {
      details.merchantOverride = rawProductTitle;
      details.loanName = rawProductTitle;
    } else {
      details.loanName = `${merchant} ${rawProductTitle}`.slice(0, 120);
    }
  }

  // 0b. Loan Account / Application Reference Number
  const refMatch = fullText.match(
    /(?:loan\s*(?:account|a\/c|acc)?\s*(?:number|no\.?|id|#)|application\s*(?:number|no\.?)|reference\s*(?:no\.?|number))\s*[:.\-–]?\s*([A-Z0-9][A-Z0-9\-\/]{5,24})/i
  );
  if (refMatch?.[1] && /\d/.test(refMatch[1])) {
    details.loanReference = refMatch[1].trim().toUpperCase();
  }

  // 1. Original / Gross / Sanctioned / Approved / Disbursed Loan Amount
  const loanPatterns = [
    /(?:gross\s+loan\s+amount|sanctioned(?:\s+loan)?\s+amount|approved\s+loan\s+amount|disbursed(?:\s+loan)?\s+amount|loan\s+amount|principal\s+amount)(?:\s*\([^)]*\))?[\s\S]{0,60}?(?:rs\.?|inr|₹|%)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /(?:rs\.?|inr|₹)\s*([1-9][0-9,]*(?:\.[0-9]{1,2})?)\s+(?:has\s+been\s+|was\s+)?disbursed\b/i,
    /(?:gross|sanctioned|approved|disbursed)?\s*loan\s+amount(?:\s*\([^)]*\))?[\s\S]{0,35}?[:\-–\n]\s*(?:rs\.?|inr|₹|%)?\s*([1-9][0-9]{0,2}(?:,[0-9]{2,3})+|[1-9][0-9]{3,}(?:\.[0-9]{1,2})?)/i,
  ];
  for (const regex of loanPatterns) {
    const match = fullText.match(regex);
    const parsed = parsePositiveAmount(match?.[1]);
    if (parsed && parsed >= 100) {
      details.originalLoanAmount = parsed;
      break;
    }
  }

  // 2. Tenure (months)
  details.tenureMonths = extractEmiTenureHint(fullText);

  // 3. Interest Rate per annum (%)
  const ratePatterns = [
    /(?:rate\s+of\s+interest(?:\s+per\s+annum|\s+p\.?\s*a\.?)?|interest\s+rate)(?:\s*%)?[\s\S]{0,65}?(?:[:\-–\n]\s*|\s+)([0-9]{1,2}(?:\.[0-9]{1,2})?)\s*%/i,
    /rate\s+of\s+interest(?:\s+per\s+annum|\s+p\.?\s*a\.?)?(?:\s*%)?[\s\S]{0,30}?[:\-–]\s*([0-9]{1,2}(?:\.[0-9]{1,2})?)\b/i,
    /interest\s+rate[\s\S]{0,25}?[:\-–]\s*([0-9]{1,2}(?:\.[0-9]{1,2})?)\s*%?/i,
  ];
  for (const regex of ratePatterns) {
    const match = fullText.match(regex);
    if (match?.[1]) {
      const rate = parseFloat(match[1]);
      if (!Number.isNaN(rate) && rate > 0 && rate <= 60) {
        details.interestRate = Math.round(rate * 100) / 100;
        break;
      }
    }
  }

  // 4. Monthly EMI / Next Instalment amount (prioritized over Loan Amount)
  const emiPatterns = [
    /emi\s+amount(?:\s*\([^)]*\))?\s*[:\-–]?\s*(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /monthly\s+instal{1,2}ment(?:\s*\/\s*equated\s+monthly\s+instal{1,2}ment)?(?:\s*\(emi\))?[\s\S]{0,90}?(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /equated\s+monthly\s+instal{1,2}ment(?:\s*\(emi\))?[\s\S]{0,70}?(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /(?:monthly\s+emi|instal{1,2}ment\s+amount)\s*[:\-–]?\s*(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /next\s+instal{1,2}ment(?!\s*date)[\s\S]{0,70}?(?:rs\.?|inr|₹|[%e])?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{3,}(?:\.[0-9]{1,2})?)(?!\s*(?:months?|mos|years?|yrs|%|\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)))/i,
    /(?:emi\s+of|monthly\s+instal{1,2}ment\s+of)\s*(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
  ];
  for (const regex of emiPatterns) {
    const match = fullText.match(regex);
    const parsed = parsePositiveAmount(match?.[1]);
    if (parsed && parsed > 0 && match?.[1]) {
      let cleanEmi = parsed;
      if (details.originalLoanAmount && details.tenureMonths) {
        const theoretical = estimateTheoreticalEmi(
          details.originalLoanAmount,
          details.tenureMonths,
          details.interestRate
        );
        if (cleanEmi > Math.max(theoretical * 1.8, (details.originalLoanAmount / details.tenureMonths) * 3)) {
          cleanEmi = stripLeadingOcrRupeeDigit(
            match[1],
            cleanEmi,
            (cand) => cand >= theoretical * 0.55 && cand <= theoretical * 1.5
          );
        }
      }
      details.emiAmount = cleanEmi;
      break;
    }
  }

  // 5. Principal Outstanding (for running loans & OCR Paid-EMI verification)
  const outstandingMatch = fullText.match(
    /(?:principal\s+outstanding|outstanding\s+principal)[\s\S]{0,70}?(?:rs\.?|inr|₹|%)?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{4,}(?:\.[0-9]{1,2})?)/i
  );
  if (outstandingMatch?.[1]) {
    const parsedOut = parsePositiveAmount(outstandingMatch[1]);
    if (parsedOut && parsedOut > 0) {
      details.principalOutstanding = details.originalLoanAmount
        ? stripLeadingOcrRupeeDigit(
            outstandingMatch[1],
            parsedOut,
            (cand) => cand <= details.originalLoanAmount!
          )
        : parsedOut;
    }
  }

  // 6. Dates: First EMI Date & Next Instalment Date (supports DD/MM/YYYY, DD MMM YYYY, YYYY-MM-DD)
  const firstEmiSnippet = fullText.match(/first\s+emi\s+date[\s\S]{0,90}/i)?.[0];
  const parsedFirst = firstEmiSnippet ? parseDateFromSnippet(firstEmiSnippet) : null;
  if (parsedFirst) {
    details.firstEmiDate = parsedFirst.iso;
    details.dueDay = parsedFirst.day;
  }

  const nextInstSnippet = fullText.match(
    /(?:next\s+instal{1,2}ment\s+date|upcoming\s+emi\s+due\s+date|emi\s+due\s+date|next\s+due\s+date)[\s\S]{0,90}/i
  )?.[0];
  const parsedNext = nextInstSnippet ? parseDateFromSnippet(nextInstSnippet) : null;
  if (parsedNext) {
    details.nextInstalmentDate = parsedNext.iso;
    if (!details.dueDay) {
      details.dueDay = parsedNext.day;
    }
  }

  // 7. Already Paid EMIs: explicit count -> Remaining tenure -> Amortization match -> Date elapsed
  const explicitPaidMatch =
    fullText.match(
      /(?:instal{1,2}ments?\s*paid|emis?\s*paid|paid\s*emis?|no\.?\s*of\s*(?:emis?|instal{1,2}ments?)\s*paid)[\s\S]{0,60}?(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s,]*\d{4}\s+|[:\-–]\s*|\n\s*)(\d{1,3})\b(?!\s*(?:[\/\-]\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)))/i
    ) ||
    fullText.match(/\b(?:emi|instal{1,2}ment)\s*(\d{1,3})\s*(?:of|\/)\s*(\d{1,3})\b/i);

  const remainingMatch = fullText.match(
    /(?:balance|remaining|pending)\s*(?:tenure|emis?|instal{1,2}ments?)\s*[:\-–]?\s*(\d{1,3})\b/i
  );

  const maxCap = details.tenureMonths && details.tenureMonths > 0 ? details.tenureMonths : 600;
  if (explicitPaidMatch?.[1]) {
    const paid = parseInt(explicitPaidMatch[1], 10);
    if (!Number.isNaN(paid) && paid >= 0 && paid <= maxCap) {
      details.paidEmisCount = paid;
    }
  } else if (remainingMatch?.[1] && details.tenureMonths) {
    const remaining = parseInt(remainingMatch[1], 10);
    if (!Number.isNaN(remaining) && remaining >= 0 && remaining <= details.tenureMonths) {
      details.paidEmisCount = details.tenureMonths - remaining;
    }
  }

  // Amortization cross-check: recovers OCR-dropped digits like "11" read as "1" or '"'
  if (
    details.originalLoanAmount &&
    details.principalOutstanding &&
    details.emiAmount &&
    details.tenureMonths
  ) {
    const recovered = recoverPaidEmisFromOutstanding(
      details.originalLoanAmount,
      details.principalOutstanding,
      details.emiAmount,
      details.tenureMonths,
      details.interestRate
    );
    if (
      recovered &&
      (details.paidEmisCount == null ||
        (Math.abs(details.paidEmisCount - recovered.paidCount) >= 2 &&
          recovered.balanceDiff < details.emiAmount * 0.5))
    ) {
      details.paidEmisCount = recovered.paidCount;
    }
  }

  // Derive First EMI Date from Next/Upcoming Instalment Date (subtracting paid count if running)
  if (!details.firstEmiDate && details.nextInstalmentDate) {
    const backMonths = details.paidEmisCount ?? 0;
    const derivedFirst =
      backMonths > 0
        ? subtractMonthsFromIso(details.nextInstalmentDate, backMonths)
        : details.nextInstalmentDate;
    if (derivedFirst) {
      details.firstEmiDate = derivedFirst;
    }
  }

  if (details.paidEmisCount == null && details.firstEmiDate) {
    const elapsed = calculateElapsedEmis(details.firstEmiDate, details.tenureMonths, referenceDate);
    if (elapsed > 0) {
      details.paidEmisCount = elapsed;
    }
  }

  // 8. Loan Start / Execution Date & Processing Fee (when explicitly in Rupees)
  const startSnippet = fullText.match(
    /(?:date\s+of\s+execution|sanction\s+date|disbursement\s+date|date\s*&\s*time)[\s\S]{0,45}/i
  )?.[0];
  const parsedStart = startSnippet ? parseDateFromSnippet(startSnippet) : null;
  if (parsedStart) {
    details.loanStartDate = parsedStart.iso;
  }

  const procFeeMatch = fullText.match(
    /processing\s+fees?(?:\s*\([^)]*\))?[\s\S]{0,40}?(?:rs\.?|inr|₹)\s*([1-9][0-9,]*(?:\.[0-9]{1,2})?)/i
  );
  const parsedProcFee = parsePositiveAmount(procFeeMatch?.[1]);
  if (
    parsedProcFee &&
    (!details.originalLoanAmount || parsedProcFee < details.originalLoanAmount * 0.25)
  ) {
    details.processingFee = parsedProcFee;
  }

  // 9. Debit Bank Name, Account Number & Repayment Mode (NACH / Auto-Debit / SI)
  const bankMatches = fullText.matchAll(
    /bank\s+name(?:\s*\([ivx]+\))?\s*[:\-–]?\s*([A-Za-z][A-Za-z0-9 &.\-]{2,40}?)(?=\s*[:\n]|\s+(?:bank\s+account|account|a\/c|ifsc|amount)\b)/gi
  );
  for (const m of bankMatches) {
    const candidate = (m[1] || "").replace(/\s+/g, " ").trim();
    if (
      candidate.length >= 3 &&
      !/^(?:bank|account|number|amount|na|fees|charges|bfl|bajaj)/i.test(candidate)
    ) {
      details.debitBankName = normalizeCustomerBankName(candidate);
      break;
    }
  }

  const acctMatches = fullText.matchAll(
    /(?:bank\s+account\s+(?:no\.?|number)|repayment\s+a\/c|account\s+(?:no\.?|number))\s*(?:\([ivx]+\))?\s*[:\-–]?\s*([X*\d]{4,22})/gi
  );
  for (const m of acctMatches) {
    const candidate = (m[1] || "").trim();
    if (/\d{4}/.test(candidate)) {
      details.debitAccountNumber = candidate;
      break;
    }
  }

  if (
    details.debitBankName ||
    details.debitAccountNumber ||
    /\b(nach|ecs|mandate|auto[- ]?debit|standing instruction)\b|repayment\s+mode[\s\S]{0,40}?\bsi\b/i.test(
      fullText
    )
  ) {
    details.paymentMethod = "Auto Debit";
  }

  return details;
}

export function detectTransactionType(
  fullText: string
): ExtractedEventData["transaction_type"] {
  const lower = fullText.toLowerCase();
  if (/\b(emi|nach|ecs|installment|instalment|loan)\b/.test(lower)) return "emi_debit";
  if (/\b(autopay|auto-pay|mandate|si executed|standing instruction)\b/.test(lower))
    return "autopay_mandate";
  if (/\b(subscription active|membership active|welcome to)\b/.test(lower))
    return "subscription_active";
  if (/\b(renew|renewal)\b/.test(lower)) return "renewal";
  if (/\b(payment successful|paid|debited)\b/.test(lower)) return "payment_success";
  return "debit";
}

export function normalizeOnDevice(
  title: string,
  text: string,
  timestamp: Date
): {
  extracted?: ExtractedEventData;
  knownMerchant: boolean;
  rejectReason?: string;
} {
  const fullText = `${title} ${text}`.trim();
  const guardReason = isSensitiveOrNonFinancial(fullText);
  if (guardReason) {
    return { knownMerchant: false, rejectReason: guardReason };
  }

  const { merchant, categorySlug, known } = extractMerchant(title, text);
  const looksLikeLoanDoc = /\b(emi|loan|sanction|instalment|installment|nach|ecs|bajaj|tenure|mitc)\b/i.test(
    fullText
  );
  const loanDetails = looksLikeLoanDoc ? extractLoanDocumentDetails(fullText, merchant, timestamp) : {};

  const amount = loanDetails.emiAmount ?? extractAmount(fullText);
  if (!amount || amount <= 0) {
    return { knownMerchant: false, rejectReason: "no_monetary_amount" };
  }

  const currency = extractCurrency(fullText);
  const billingCycle = extractBillingCycle(fullText);
  const txType =
    loanDetails.emiAmount || loanDetails.originalLoanAmount
      ? "emi_debit"
      : detectTransactionType(fullText);
  const lower = fullText.toLowerCase();

  // Trial Trap Alert: small ₹1 / ₹2 / ₹5 AutoPay/Trial mandate
  const isTrialTrap =
    amount <= 10 &&
    /\b(trial|free trial|mandate|autopay|auto-pay|verify)\b/.test(lower);

  const tenureMonths = loanDetails.tenureMonths ?? extractEmiTenureHint(fullText);
  const hasEmiHint = Boolean(
    tenureMonths ||
      loanDetails.originalLoanAmount ||
      loanDetails.interestRate ||
      loanDetails.firstEmiDate ||
      loanDetails.loanStartDate ||
      loanDetails.loanName ||
      loanDetails.loanCategory ||
      loanDetails.loanReference ||
      loanDetails.processingFee != null ||
      loanDetails.debitBankName ||
      loanDetails.debitAccountNumber ||
      loanDetails.paymentMethod ||
      loanDetails.paidEmisCount != null
  );

  const effectiveMerchant =
    merchant === "Recurring Payment" && loanDetails.merchantOverride
      ? loanDetails.merchantOverride
      : merchant;
  const effectiveKnown = known || Boolean(loanDetails.merchantOverride);

  return {
    knownMerchant: effectiveKnown,
    extracted: {
      amount,
      currency,
      merchant_name: effectiveMerchant,
      transaction_date: timestamp.toISOString().split("T")[0],
      transaction_type: txType,
      billing_cycle: billingCycle,
      category_slug: categorySlug,
      is_trial_trap: isTrialTrap,
      emi_hint: hasEmiHint
        ? {
            tenure_months: tenureMonths,
            lender: effectiveMerchant,
            original_loan_amount: loanDetails.originalLoanAmount,
            interest_rate: loanDetails.interestRate,
            first_emi_date: loanDetails.firstEmiDate,
            loan_start_date: loanDetails.loanStartDate,
            due_day: loanDetails.dueDay,
            loan_name: loanDetails.loanName,
            loan_category: loanDetails.loanCategory,
            loan_reference: loanDetails.loanReference,
            processing_fee: loanDetails.processingFee,
            paid_emis_count: loanDetails.paidEmisCount,
            payment_method: loanDetails.paymentMethod,
            debit_bank_name: loanDetails.debitBankName,
            debit_account_number: loanDetails.debitAccountNumber,
          }
        : null,
    },
  };
}
