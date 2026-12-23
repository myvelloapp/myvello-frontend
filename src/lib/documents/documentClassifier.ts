"use client";

import { extractTextFromReceiptFiles } from "@/lib/omniParser/receiptExtractor";
import { addYearsToYmd, DOCUMENT_PRESETS } from "@/lib/documents/presets";
import { documentService } from "@/services/documentService";
import type {
  DocumentCategory,
  DocumentMetadataField,
  DocumentPresetType,
} from "@/types/document";

export interface DocumentDetectionResult {
  engine?: "gemini_vision" | "local_ocr";
  isMixedDocuments?: boolean;
  conflictReason?: string;
  perFilePresets?: string[];
  presetType: DocumentPresetType;
  category: DocumentCategory;
  confidence: number;
  detectedLabel: string;
  matchedSignals: string[];
  extractedNumber: string;
  extractedIssueDate: string;
  extractedExpiryDate: string;
  suggestedRenewalDate: string;
  suggestedTitle: string;
  suggestedAuthority: string;
  extractedHolderName: string;
  extractedMetadata: Record<string, string>;
  extraFields: DocumentMetadataField[];
  rawTextPreview: string;
}

interface PresetRule {
  preset: DocumentPresetType;
  strongKeywords: string[];
  mediumKeywords: string[];
  regexPatterns: RegExp[];
  filenameHints: RegExp[];
}

const PRESET_RULES: PresetRule[] = [
  {
    preset: "aadhaar",
    strongKeywords: [
      "uidai",
      "unique identification authority",
      "aadhaar",
      "mera aadhaar",
      "meri pehchan",
      "enrolment no",
    ],
    mediumKeywords: ["government of india", "your aadhaar no", "vid", "download date"],
    regexPatterns: [/\b\d{4}\s\d{4}\s\d{4}\b/, /\b\d{12}\b/],
    filenameHints: [/aadha?r/i, /uidai/i],
  },
  {
    preset: "pan",
    strongKeywords: [
      "income tax department",
      "permanent account number",
      "e-pan",
      "govt. of india",
    ],
    mediumKeywords: ["pan", "father's name", "signature"],
    regexPatterns: [/\b[A-Z]{5}[0-9]{4}[A-Z]\b/],
    filenameHints: [/\bpan\b/i, /pan[-_ ]?card/i],
  },
  {
    preset: "gst_certificate",
    strongKeywords: [
      "goods and services tax",
      "form gst reg",
      "gst reg-06",
      "gstin",
      "constitution of business",
      "legal name of business",
    ],
    mediumKeywords: [
      "registration certificate",
      "trade name",
      "principal place of business",
      "date of liability",
      "taxpayer",
    ],
    regexPatterns: [/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/],
    filenameHints: [/\bgst\b/i, /gstin/i, /reg[-_ ]?06/i],
  },
  {
    preset: "driving_licence",
    strongKeywords: [
      "driving licence",
      "driving license",
      "indian union driving",
      "validity (nt)",
      "validity (tr)",
      "authorisation to drive",
      "cov",
      "mcwg",
      "lmv",
    ],
    mediumKeywords: ["valid till", "valid upto", "motor vehicles", "transport", "non-transport"],
    regexPatterns: [/\b[A-Z]{2}[-\s]?\d{2}[-\s]?(?:19|20)\d{2}\d{5,9}\b/],
    filenameHints: [/licen[cs]e/i, /\bdl\b/i, /driving/i],
  },
  {
    preset: "passport",
    strongKeywords: [
      "republic of india",
      "passport no",
      "type p",
      "country code ind",
      "place of issue",
      "given name",
    ],
    mediumKeywords: ["passport", "nationality", "indian", "date of expiry", "place of birth"],
    regexPatterns: [/P<IND[A-Z<]+/i, /\b[A-Z][0-9]{7}\b/],
    filenameHints: [/passport/i],
  },
  {
    preset: "voter_id",
    strongKeywords: [
      "election commission of india",
      "elector photo identity card",
      "epic no",
      "elector's name",
    ],
    mediumKeywords: ["assembly constituency", "polling station", "voter"],
    regexPatterns: [/\b[A-Z]{3}[0-9]{7}\b/],
    filenameHints: [/voter/i, /epic/i],
  },
  {
    preset: "marriage_certificate",
    strongKeywords: [
      "marriage certificate",
      "certificate of marriage",
      "hindu marriage act",
      "special marriage act",
      "solemnized",
      "bridegroom",
    ],
    mediumKeywords: ["marriage", "husband", "wife", "bride", "registrar of marriages"],
    regexPatterns: [],
    filenameHints: [/marriage/i, /wedding/i, /nikah/i],
  },
  {
    preset: "birth_certificate",
    strongKeywords: [
      "birth certificate",
      "certificate of birth",
      "registrar of births",
      "birth and death",
    ],
    mediumKeywords: ["date of birth", "place of birth", "name of mother", "name of father"],
    regexPatterns: [],
    filenameHints: [/birth/i],
  },
  {
    preset: "ration_card",
    strongKeywords: [
      "ration card",
      "national food security",
      "food and civil supplies",
      "civil supplies",
    ],
    mediumKeywords: ["nfsa", "fps", "priority household", "antyodaya", "head of family"],
    regexPatterns: [],
    filenameHints: [/ration/i],
  },
  {
    preset: "education_certificate",
    strongKeywords: [
      "marksheet",
      "statement of marks",
      "degree certificate",
      "provisional certificate",
      "consolidated mark",
      "central board of secondary education",
      "board of secondary",
    ],
    mediumKeywords: [
      "university",
      "college",
      "cgpa",
      "sgpa",
      "semester",
      "bachelor",
      "master",
      "roll no",
    ],
    regexPatterns: [],
    filenameHints: [/degree/i, /mark/i, /sslc/i, /plus ?two/i, /diploma/i, /cert/i],
  },
  {
    preset: "insurance_policy",
    strongKeywords: [
      "health insurance",
      "life insurance",
      "term insurance",
      "policy schedule",
      "sum insured",
      "irdai",
      "mediclaim",
    ],
    mediumKeywords: ["policy no", "policy number", "premium", "nominee", "policy period", "insured"],
    regexPatterns: [],
    filenameHints: [/insurance/i, /policy/i, /mediclaim/i, /lic\b/i],
  },
  {
    preset: "property_legal",
    strongKeywords: [
      "rental agreement",
      "lease agreement",
      "lease deed",
      "sale deed",
      "leave and license",
      "sub-registrar",
      "stamp duty",
    ],
    mediumKeywords: ["landlord", "tenant", "lessor", "lessee", "notary", "affidavit", "witness"],
    regexPatterns: [],
    filenameHints: [/agreement/i, /deed/i, /lease/i, /rent/i, /property/i],
  },
];

const MONTHS: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

function parseAnyDateToYmd(raw: string): string {
  const s = raw.trim();
  const dmySlash = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/.exec(s);
  if (dmySlash) {
    const day = Number(dmySlash[1]);
    const month = Number(dmySlash[2]);
    const year = Number(dmySlash[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1940 && year <= 2099) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const ymd = /\b(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})\b/.exec(s);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1940 && year <= 2099) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const dMonY = /\b(\d{1,2})[\s\-]([A-Za-z]{3,9})[\s,\-]+(\d{4})\b/.exec(s);
  if (dMonY) {
    const day = Number(dMonY[1]);
    const month = MONTHS[dMonY[2].toLowerCase()];
    const year = Number(dMonY[3]);
    if (month && day >= 1 && day <= 31 && year >= 1940 && year <= 2099) {
      return `${year}-${month}-${String(day).padStart(2, "0")}`;
    }
  }

  return "";
}

function normalizeMrzAlpha(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/0/g, "O")
    .replace(/1/g, "I")
    .replace(/5/g, "S")
    .replace(/8/g, "B")
    .replace(/2/g, "Z")
    .replace(/[^A-Z]/g, "");
}

function normalizeMrzDigits(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[ODQ]/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/Z/g, "2")
    .replace(/S/g, "5")
    .replace(/G/g, "6")
    .replace(/B/g, "8");
}

function normalizePassportNumber(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (compact.length < 8) return "";
  const first = compact[0];
  if (!/[A-Z]/.test(first)) return "";
  const digits = normalizeMrzDigits(compact.slice(1, 8));
  return /^\d{7}$/.test(digits) ? `${first}${digits}` : "";
}

function buildPassportTitle(givenName: string, surname: string, holderName: string): string {
  const given = givenName.trim();
  const sur = surname.trim();
  if (given && sur) {
    const initials = sur
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase())
      .join("");
    return `Passport of ${given} ${initials}`;
  }
  if (given) return `Passport of ${given}`;
  if (holderName.trim()) return `Passport of ${holderName.trim()}`;
  return "Indian Passport";
}

function stripTrailingPassportLabelNoise(raw: string): string {
  // Remove trailing bilingual Hindi-OCR prefix before "/" (e.g. "7Tt aPT 5 fafe/", "I 31 R/", "qT I 1/", "T/", "GITRI I ReIR/")
  let s = raw.replace(/\s*\/\s*$/, "").trim();
  // Drop trailing OCR junk tokens that precede the next field's bilingual "/" label:
  // 1) Mixed-case/digit noise tokens from the tail (e.g. "7Tt", "aPT", "5", "fafe", "31", "qT", "1", "ReIR")
  // 2) Stray 1-2 char uppercase tokens left right after them (e.g. "I", "R", "T", "QT")
  const tokens = s.split(/\s+/).filter(Boolean);
  // First remove from the earliest trailing token that contains a digit or lowercase letter (when earlier tokens are uppercase)
  const hasRealUppercaseStart = tokens.length >= 1 && /^[A-Z,.'-]{3,}$/.test(tokens[0]);
  if (hasRealUppercaseStart) {
    let end = tokens.length;
    // Scan from the end: pop trailing Hindi-OCR noise tokens
    while (end > 1) {
      const tok = tokens[end - 1];
      const isDigitNoise = /\d/.test(tok);
      const isLowerNoise = /[a-z]/.test(tok);
      const isTinyTrailing = tok.length <= 2 && /^[A-Z]+$/.test(tok);
      const isShortBilingualJunk = tok === "GITRI" || tok === "ReIR" || tok === "QT" || tok === "PT";
      if (isDigitNoise || isLowerNoise || isTinyTrailing || isShortBilingualJunk) {
        end--;
      } else {
        break;
      }
    }
    s = tokens.slice(0, end).join(" ");
  }
  return s.replace(/[,\s/|-]+$/, "").trim();
}

function extractValueAfterLabelLine(
  lines: string[],
  labelRegex: RegExp,
  options?: {
    stopRegex?: RegExp;
    maxLookahead?: number;
    stripInlineNoise?: (val: string) => string;
    stripTrailingBilingual?: boolean;
  }
): string {
  const stopRegex =
    options?.stopRegex ||
    /(?:Date\s*of\s*(?:Birth|Issue|Expiry|Expiy)|Place\s*of\s*(?:Birth|Issue)|Given\s*Name|Su[rm]name|Name\s*of\s*(?:Father|Mother|Spouse)|Legal\s*Guardian|Address|Old\s*Passport|File\s*No|Nationality|Type|Code|Sex\b|PIN\s*:)/i;
  const maxLookahead = options?.maxLookahead ?? 2;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = labelRegex.exec(line);
    if (!match) continue;

    // 1. Check inline remainder on the SAME line first (handles Tesseract inline & flattened PDF text)
    let inlineRaw = line.slice(match.index + match[0].length).trim();
    if (inlineRaw) {
      // Strip leading punctuation or slash-prefixed bilingual label tail (e.g. "/Legal Guardian")
      inlineRaw = inlineRaw.replace(/^[:\-|.,\s]+/, "").trim();
      if (options?.stripInlineNoise) {
        inlineRaw = options.stripInlineNoise(inlineRaw).trim();
      }
      // Remove any trailing label section if another field started on the same line
      const stopMatch = stopRegex.exec(inlineRaw);
      if (stopMatch && stopMatch.index > 0) {
        inlineRaw = inlineRaw.slice(0, stopMatch.index).trim();
        if (options?.stripTrailingBilingual) {
          inlineRaw = stripTrailingPassportLabelNoise(inlineRaw);
        }
      } else if (options?.stripTrailingBilingual) {
        inlineRaw = stripTrailingPassportLabelNoise(inlineRaw);
      }
      // Ignore pure watermark passport numbers (e.g. "LJ4084454" or "U4084484") or tiny noise
      const isOnlyWatermark = /^(?:L?J|[A-Z])\d{6,8}$/i.test(inlineRaw.replace(/\s+/g, ""));
      const hasLettersOrDigits = /[A-Za-z0-9]{2,}/.test(inlineRaw);
      if (hasLettersOrDigits && !isOnlyWatermark && (!stopMatch || stopMatch.index > 0)) {
        return inlineRaw;
      }
    }

    // 2. Fall back to the next 1-2 lines (handles standard stacked passport layout)
    for (let offset = 1; offset <= maxLookahead && i + offset < lines.length; offset++) {
      let candidate = lines[i + offset].trim();
      if (!candidate) continue;
      if (stopRegex.test(candidate)) break;
      if (options?.stripTrailingBilingual) {
        candidate = stripTrailingPassportLabelNoise(candidate);
      }
      return candidate;
    }
  }
  return "";
}

function parseMrzDateToYmd(yymmdd: string, kind: "dob" | "expiry"): string {
  const digits = normalizeMrzDigits(yymmdd);
  if (!/^\d{6}$/.test(digits)) return "";
  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  const currentTwoDigit = new Date().getFullYear() % 100;
  const century =
    kind === "dob" ? (yy > currentTwoDigit ? 1900 : 2000) : yy >= 80 ? 1900 : 2000;
  return `${century + yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function extractLabeledDate(text: string, labels: RegExp[]): string {
  for (const labelRegex of labels) {
    const match = labelRegex.exec(text);
    if (match && match[1]) {
      const parsed = parseAnyDateToYmd(match[1]);
      if (parsed) return parsed;
    }
  }
  return "";
}

function extractAllDates(text: string): string[] {
  const candidates: string[] = [];
  const patterns = [
    /\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}\b/g,
    /\b\d{4}[\/.\-]\d{1,2}[\/.\-]\d{1,2}\b/g,
    /\b\d{1,2}[\s\-][A-Za-z]{3,9}[\s,\-]+\d{4}\b/g,
  ];
  for (const re of patterns) {
    const matches = text.match(re) || [];
    for (const m of matches) {
      const ymd = parseAnyDateToYmd(m);
      if (ymd && !candidates.includes(ymd)) {
        candidates.push(ymd);
      }
    }
  }
  return candidates.sort();
}

function cleanExtractedValue(val?: string | null): string {
  if (!val) return "";
  return val
    .replace(/^[:\-\s|]+/, "")
    .replace(/[\s|]+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanPersonName(raw?: string | null, stripStrayColonLetter = false): string {
  if (!raw) return "";
  let s = cleanExtractedValue(raw)
    // Remove common OCR colon-misreads before multi-word capitalized names (e.g. "D Nada Amina Binyamin")
    .replace(/^(?:[DIl|•·:;*]|0(?=\s+[A-Z]))\s+(?=[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})/i, "")
    // Strip trailing/stray card label or watermark tokens (e.g. "Binyamin Name", "Binyamin EPIC")
    .replace(/\b(?:EPIC|EPI|ELECTION|COMMISSION|UIDAI)\b.*$/i, "")
    .replace(/\s+\bName\b(?:\s+.*)?$/i, "")
    .replace(/[^A-Za-z .&'-]+$/g, "")
    .trim();
  if (stripStrayColonLetter) {
    s = s.replace(/^[DIl|o0]\s+(?=[A-Z][a-z]{2,})/i, "");
  }
  // Remove leading single stray punctuation-like letter if followed by >= 2 words without a dot
  s = s.replace(/^[A-Za-z]\s+(?=[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})/, "");
  return s ? toTitleCaseName(s) : "";
}

function extractGenderValue(text: string): string {
  const labeled = /(?:SEX|GENDER)[^\n]{0,28}?(FEMALE|MALE|TRANSGENDER)/i.exec(text);
  if (labeled) return toTitleCaseName(labeled[1]);

  const noisySlash = /(?:\/|\b[a-z]{1,4})(Female|Male|Transgender)\b/.exec(text);
  if (noisySlash) return toTitleCaseName(noisySlash[1]);

  const standalone = /(?:^|[^A-Za-z])(FEMALE|MALE|TRANSGENDER)(?:$|[^A-Za-z])/i.exec(text);
  if (standalone) return toTitleCaseName(standalone[1]);

  return "";
}

function extractMultiLineAddress(
  text: string,
  labelPattern = "(?:Principal\\s*Place\\s*of\\s*Business|Present\\s*Address|Permanent\\s*Address|Residential\\s*Address|Address)"
): string {
  const stopBoundary =
    "(?:\\n\\s*(?:ELECTI|ELECTION|Date\\s*:|ASSEMBLY|PART\\s*N|NOTE\\s*\\/|Signature|Validity|Valid\\s*Till|Blood\\s*Group|COV)|$)";

  const pinMatch = new RegExp(
    `${labelPattern}\\s*[:\\-]?\\s*([\\s\\S]{5,200}?\\b[1-9]\\d{5}\\b)`,
    "i"
  ).exec(text);
  if (pinMatch && pinMatch[1]) {
    const cleaned = pinMatch[1]
      .split(/\r?\n/)
      .map((l) => l.replace(/^[:\-\s|]+/, "").trim())
      .filter(Boolean)
      .join(", ")
      .replace(/,\s*,/g, ",")
      .trim();
    if (cleaned.length >= 6) return cleaned;
  }

  const fallbackMatch = new RegExp(
    `${labelPattern}\\s*[:\\-]?\\s*([\\s\\S]{5,140}?)${stopBoundary}`,
    "i"
  ).exec(text);
  if (fallbackMatch && fallbackMatch[1]) {
    const cleaned = fallbackMatch[1]
      .split(/\r?\n/)
      .slice(0, 3)
      .map((l) => l.replace(/^[:\-\s|]+/, "").trim())
      .filter(Boolean)
      .join(", ")
      .replace(/,\s*,/g, ",")
      .trim();
    if (cleaned.length >= 5) return cleaned;
  }

  return "";
}

function extractLabeledValue(text: string, patterns: RegExp[]): string {
  for (const rx of patterns) {
    const m = rx.exec(text);
    if (m && m[1]) {
      const cleaned = cleanExtractedValue(m[1]);
      if (cleaned.length >= 2 && !/^[:\-_.]+$/.test(cleaned)) {
        return cleaned;
      }
    }
  }
  return "";
}

function toTitleCaseName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

function extractDocumentNumber(text: string, preset: DocumentPresetType): string {
  const upper = text.toUpperCase();
  if (preset === "aadhaar") {
    // Prefer 12-digit Aadhaar over 16-digit VID
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      if (/\bvid\b/i.test(line)) continue;
      const m = /\b(\d{4}\s?\d{4}\s?\d{4})\b(?!\s?\d{4})/.exec(line);
      if (m) {
        const digits = m[1].replace(/\s+/g, "");
        return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
      }
    }
  }
  if (preset === "pan") {
    const m = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/.exec(upper);
    if (m) return m[1];
  }
  if (preset === "gst_certificate") {
    const m = /\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/.exec(upper);
    if (m) return m[1];
  }
  if (preset === "voter_id") {
    const m = /\b([A-Z]{3}[0-9]{7})\b/.exec(upper);
    if (m) return m[1];
  }
  if (preset === "driving_licence") {
    const m = /\b([A-Z]{2}[-\s]?\d{2}[-\s]?(?:19|20)\d{2}\d{5,9})\b/.exec(upper);
    if (m) return m[1].replace(/\s+/g, "");
  }
  if (preset === "passport") {
    const m =
      /(?:PASSPORT\s*NO\.?[:\s-]*)([A-Z]\d{7})\b/.exec(upper) || /\b([A-Z]\d{7})\b/.exec(upper);
    if (m) return m[1];
  }
  const generic =
    /(?:POLICY\s*NO|REG(?:ISTRATION)?\s*NO|CERTIFICATE\s*NO|REF(?:ERENCE)?\s*NO|CARD\s*NO|ROLL\s*NO)[.:\s#-]*([A-Z0-9\/-]{5,24})/i.exec(
      text
    );
  return generic?.[1]?.trim() || "";
}

function extractPresetSpecificFields(
  text: string,
  preset: DocumentPresetType,
  extractedNumber: string
): {
  holderName: string;
  authority: string;
  issueDate: string;
  expiryDate: string;
  metadata: Record<string, string>;
} {
  const metadata: Record<string, string> = {};
  let holderName = "";
  let authority = "";
  let issueDate = "";
  let expiryDate = "";

  if (preset === "passport") {
    const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const normalizeMrzLine = (s: string) =>
      s
        .toUpperCase()
        .replace(/[«‹≤{[(]/g, "<")
        .replace(/[»›≥}\])]/g, "<")
        .replace(/\s+/g, "");
    const upperCompactLines = rawLines.map(normalizeMrzLine);
    const compactFull = normalizeMrzLine(text);

    // 1. Parse ICAO 9303 TD3 MRZ Line 1 (resilient to OCR digits like TH0DIKA -> THODIKA, and flattened text)
    let mrzGiven = "";
    let mrzSurname = "";
    const mrzLine1Sources = [...upperCompactLines, compactFull];
    for (const cLine of mrzLine1Sources) {
      if (!cLine.includes("<<")) continue;
      const m1 =
        /P[<(K<A-Z]?IND([A-Z0-9<]{4,})/.exec(cLine) ||
        /(?:^|[^A-Z])IND([A-Z0-9<]*<{2}[A-Z0-9<]+)/.exec(cLine);
      if (m1 && m1[1].includes("<<")) {
        // Stop before trailing filler or MRZ line 2 start
        const nameBlock = m1[1].replace(/<{3,}.*$/, "");
        const nameParts = nameBlock.split(/<{2,}/);
        const rawSur = (nameParts[0] || "")
          .split("<")
          .filter(Boolean)
          .map(normalizeMrzAlpha)
          .filter(Boolean)
          .join(" ");
        const rawGiv = (nameParts[1] || "")
          .split("<")
          .filter(Boolean)
          .map(normalizeMrzAlpha)
          .filter(Boolean)
          .join(" ");
        if (rawSur || rawGiv) {
          if (rawSur) mrzSurname = toTitleCaseName(rawSur);
          if (rawGiv) mrzGiven = toTitleCaseName(rawGiv);
          metadata.nationality = "INDIAN";
          break;
        }
      }
    }

    // 2. Parse ICAO 9303 TD3 MRZ Line 2 (space-tolerant: e.g. "U4084484<2 IND9204029M3003183...")
    let mrzPassportNo = "";
    const mrzLine2Sources = [...upperCompactLines, compactFull];
    for (const cLine of mrzLine2Sources) {
      const m2 =
        /([A-Z0-9<]{8,9})[0-9ODQILSB]([A-Z]{3})([0-9ODQILSBZ]{6})[0-9ODQILSB]([MFX<])([0-9ODQILSBZ]{6})/.exec(
          cLine
        );
      if (m2) {
        const pNo = normalizePassportNumber(m2[1]);
        if (pNo) mrzPassportNo = pNo;
        if (m2[2] === "IND") metadata.nationality = "INDIAN";
        const dob = parseMrzDateToYmd(m2[3], "dob");
        if (dob) metadata.date_of_birth = dob;
        if (m2[4] === "M") metadata.gender = "Male";
        else if (m2[4] === "F") metadata.gender = "Female";
        else if (m2[4] === "X") metadata.gender = "Other";
        const exp = parseMrzDateToYmd(m2[5], "expiry");
        if (exp) expiryDate = exp;
        break;
      }
    }
    if (mrzPassportNo) {
      metadata._mrz_passport_no = mrzPassportNo;
    }

    // 3. Given Name & Surname (MRZ preferred, inline/next-line body fallback handles "3UT9/Sumame")
    const bodySurname = extractValueAfterLabelLine(rawLines, /\bSu[rm]name\b/i);
    const bodyGiven = extractValueAfterLabelLine(rawLines, /\bGiven\s*Name(?:\(s\))?\b/i);
    const finalSurname =
      mrzSurname ||
      (bodySurname ? toTitleCaseName(bodySurname.replace(/[^A-Za-z .'-]/g, "").trim()) : "");
    const finalGiven =
      mrzGiven ||
      (bodyGiven ? toTitleCaseName(bodyGiven.replace(/[^A-Za-z .'-]/g, "").trim()) : "");
    if (finalGiven) metadata.given_name = finalGiven;
    if (finalSurname) metadata.surname = finalSurname;
    if (finalGiven || finalSurname) {
      holderName = [finalGiven, finalSurname].filter(Boolean).join(" ");
    }

    if (!metadata.nationality && /\bINDIAN\b/i.test(text)) {
      metadata.nationality = "INDIAN";
    }

    // 4. Date of Birth & Sex/Gender fallback from Page 1 dual-column row ("02/04/1992 M")
    const dobSexLine = extractValueAfterLabelLine(rawLines, /\bDate\s*of\s*Birth\b(?:\s*[^\n]{0,18}Sex)?/i);
    if (dobSexLine) {
      if (!metadata.date_of_birth) {
        const parsedDob = parseAnyDateToYmd(dobSexLine);
        if (parsedDob) metadata.date_of_birth = parsedDob;
      }
      if (!metadata.gender) {
        const sexToken = /\b(FEMALE|MALE|M|F)\b/i.exec(dobSexLine.trim());
        if (sexToken) {
          const val = sexToken[1].toUpperCase();
          metadata.gender = val === "M" || val === "MALE" ? "Male" : "Female";
        }
      }
    }
    if (!metadata.date_of_birth) {
      const dob = extractLabeledDate(text, [/(?:Date\s*of\s*Birth|DOB)[:\s-]+([^\n]{6,22})/i]);
      if (dob) metadata.date_of_birth = dob;
    }

    // 5. Place of Birth (inline OR next-line; strips Hindi OCR noise like "GITRI I ReIR")
    const pobLine = extractValueAfterLabelLine(rawLines, /\bPlace\s*of\s*Birth\b/i, {
      stopRegex: /(?:GITRI|ReIR|Place\s*of\s*Issue|Date\s*of\s*(?:Issue|Expiry))/i,
      stripTrailingBilingual: true,
    });
    if (pobLine) {
      const cleanPob = pobLine
        .replace(/\/.*$/, "")
        .replace(/[^A-Za-z0-9 ,.-]/g, "")
        .replace(/\s*,\s*/g, ", ")
        .replace(/\s{2,}/g, " ")
        .trim();
      if (cleanPob.length >= 2) metadata.place_of_birth = cleanPob;
    }

    // 6. Place of Issue -> Issuing Authority (inline OR next-line; strips trailing Hindi OCR like "7Tt aPT 5 fafe")
    const poiLine = extractValueAfterLabelLine(rawLines, /\bPlace\s*of\s*Issue\b/i, {
      stopRegex: /(?:Date\s*of\s*(?:Issue|Expiry|Expiy))/i,
      stripTrailingBilingual: true,
    });
    if (poiLine) {
      const cleanPoi = stripTrailingPassportLabelNoise(
        poiLine
          .replace(/\/.*$/, "")
          .replace(/[^A-Za-z0-9 ,.-]/g, "")
          .trim()
      );
      if (cleanPoi.length >= 2) {
        metadata.place_of_issue = cleanPoi;
        authority = `Passport Office, ${toTitleCaseName(cleanPoi)}`;
      }
    }

    // 7. Date of Issue & Date of Expiry from dual-column line ("19/03/2020 18/03/2030")
    const issueExpLine = extractValueAfterLabelLine(
      rawLines,
      /\bDate\s*of\s*(?:Issue|Expiry|Expiy)\b/i,
      {
        stopRegex: /^P</i,
        maxLookahead: 2,
        stripInlineNoise: (val) => val.replace(/^.*?(?:Expiry|Expiy|Issue)\b[:\s-]*/i, ""),
      }
    );
    if (issueExpLine) {
      const dateMatches = issueExpLine.match(/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}\b/g) || [];
      const parsedList = dateMatches.map(parseAnyDateToYmd).filter(Boolean);
      if (parsedList.length >= 2) {
        const sorted = [...parsedList].sort();
        if (sorted[0] !== metadata.date_of_birth) issueDate = sorted[0];
        if (!expiryDate) expiryDate = sorted[sorted.length - 1];
      } else if (parsedList.length === 1) {
        if (parsedList[0] !== metadata.date_of_birth && parsedList[0] !== expiryDate) {
          issueDate = parsedList[0];
        }
      }
    }

    // 8. Page 2: Father / Legal Guardian (independent from Mother & Spouse, strips watermark + trailing Hindi OCR)
    const fatherLine = extractValueAfterLabelLine(
      rawLines,
      /\bName\s*of\s*Father(?:\s*\/\s*Legal\s*Guardian)?|\bLegal\s*Guardian\b/i,
      {
        stripTrailingBilingual: true,
        stripInlineNoise: (val) =>
          val
            .replace(/^\/?\s*Legal\s*Guardian\b/i, "")
            .replace(/\bL?J?[A-Z]?\d{6,8}\b/gi, "")
            .trim(),
      }
    );
    if (fatherLine) {
      const cleanFather = stripTrailingPassportLabelNoise(
        fatherLine.replace(/[^A-Za-z0-9 .'-]/g, "").trim()
      );
      if (cleanFather.length >= 2) {
        metadata.father_name = toTitleCaseName(cleanFather);
      }
    }

    // 9. Page 2: Mother's Name
    const motherLine = extractValueAfterLabelLine(rawLines, /\bName\s*of\s*Mother\b/i, {
      stripTrailingBilingual: true,
    });
    if (motherLine) {
      const cleanMother = stripTrailingPassportLabelNoise(
        motherLine.replace(/[^A-Za-z0-9 .'-]/g, "").trim()
      );
      if (cleanMother.length >= 2) {
        metadata.mother_name = toTitleCaseName(cleanMother);
      }
    }

    // 10. Page 2: Spouse's Name
    const spouseLine = extractValueAfterLabelLine(rawLines, /\bName\s*of\s*Spouse\b/i, {
      stripTrailingBilingual: true,
    });
    if (spouseLine) {
      const cleanSpouse = stripTrailingPassportLabelNoise(
        spouseLine.replace(/[^A-Za-z0-9 .'-]/g, "").trim()
      );
      if (cleanSpouse.length >= 2) {
        metadata.spouse_name = toTitleCaseName(cleanSpouse);
      }
    }

    // 11. Page 2: Residential Address (works for BOTH multi-line OCR & flattened single-line PDF text)
    const addrIdx = rawLines.findIndex((l) => /\bAddress\b/i.test(l));
    if (addrIdx >= 0) {
      const collected: string[] = [];
      const afterLabel = rawLines[addrIdx].replace(/^.*?\bAddress\b[:\s-]*/i, "").trim();
      if (afterLabel.length >= 4) {
        collected.push(afterLabel);
      }
      const alreadyHasPin = /\b[1-9]\d{5}\b/.test(afterLabel);
      if (!alreadyHasPin) {
        for (let i = addrIdx + 1; i < Math.min(rawLines.length, addrIdx + 6); i++) {
          const line = rawLines[i].trim();
          if (/\b(?:Old\s*Passport|File\s*No|Passport\s*No)\b/i.test(line)) break;
          collected.push(line);
          if (/\bPIN\s*:?\s*[1-9]\d{5}\b/i.test(line) || /\b[1-9]\d{5}\b/.test(line)) {
            break;
          }
        }
      }
      if (collected.length > 0) {
        let addr = collected.join(", ");
        // Cut off cleanly before Old Passport / File No labels if flattened onto same line
        const nextSection = /\b(?:Old\s*Passport|File\s*No|Passport\s*No)\b/i.exec(addr);
        if (nextSection) {
          addr = addr.slice(0, nextSection.index);
        }
        // If "INDIA" appears after a 6-digit PIN, end cleanly right at "INDIA"
        const pinIndia = /^([\s\S]*?\b[1-9]\d{5}\b[\s\S]{0,35}?\bINDIA\b)/i.exec(addr);
        if (pinIndia) {
          addr = pinIndia[1];
        } else {
          addr = stripTrailingPassportLabelNoise(addr);
        }
        addr = addr
          .replace(/,\s*,/g, ",")
          .replace(/\s*,\s*/g, ", ")
          .replace(/[,\s/|-]+$/, "")
          .replace(/\s{2,}/g, " ")
          .trim();
        if (addr.length >= 6) {
          metadata.address = addr;
        }
      }
    }

    // 12. Page 2: Old Passport No. (inline OR next-line, with Date & Place if present)
    const oldPpLine = extractValueAfterLabelLine(
      rawLines,
      /\bOld\s*Passport(?:\s*No\.?)?(?:\s*with\s*Date\s*and\s*Place\s*of\s*[Il]?issue)?/i
    );
    if (oldPpLine) {
      const oldParts: string[] = [];
      const oldNo = /\b([A-Z][0-9]{7,8})\b/.exec(oldPpLine.toUpperCase());
      if (oldNo) oldParts.push(oldNo[1]);
      const oldDate = /\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})\b/.exec(oldPpLine);
      if (oldDate) {
        oldParts.push(oldDate[1]);
        const parsedOldDate = parseAnyDateToYmd(oldDate[1]);
        if (parsedOldDate) metadata._old_passport_date = parsedOldDate;
      }
      const oldPlace = /\b([A-Z]{3,25})\s*$/.exec(oldPpLine.toUpperCase());
      if (oldPlace && oldPlace[1] !== oldNo?.[1]) oldParts.push(toTitleCaseName(oldPlace[1]));
      if (oldParts.length > 0) {
        metadata.old_passport_no = oldParts.join(" · ");
      }
    }

    // 13. Page 2: File Number (inline OR next-line; Indian format: 2 letters RPO + 13 digits)
    const fileLine = extractValueAfterLabelLine(rawLines, /\bFile\s*No\.?\b/i);
    if (fileLine) {
      const compact = fileLine.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (compact.length >= 10) {
        const prefix = compact.slice(0, 2).replace(/0/g, "O");
        const tail = normalizeMrzDigits(compact.slice(2));
        metadata.file_number = `${prefix}${tail}`;
      }
    }
  } else if (preset === "driving_licence") {
    holderName = extractLabeledValue(text, [
      /(?:^|\n)\s*Name(?:\s*of\s*Holder)?[:\s-]+([A-Za-z .]{2,45})/i,
    ]);
    if (holderName) holderName = toTitleCaseName(holderName);

    const guardian = extractLabeledValue(text, [
      /(?:S\/D\/W\s*of|S\/W\/D\s*of|Son\/Daughter\/Wife\s*of|Father(?:'s)?\s*Name|Guardian)[:\s-]+([A-Za-z .]{2,45})/i,
    ]);
    if (guardian) metadata.guardian_name = toTitleCaseName(guardian);

    const dob = extractLabeledDate(text, [/(?:DOB|Date\s*of\s*Birth|D\.O\.B)[:\s-]+([^\n]{6,22})/i]);
    if (dob) metadata.date_of_birth = dob;

    const bgMatch = /(?:Blood\s*Group|BG)[:\s-]*((?:AB|A|B|O)\s*[+-])/i.exec(text);
    if (bgMatch) {
      metadata.blood_group = bgMatch[1].replace(/\s+/g, "").toUpperCase();
    }

    const covCodes = Array.from(
      new Set(
        (
          text
            .toUpperCase()
            .match(/\b(?:MCWG|MCWOG|LMV-NT|LMV-TR|LMV|TRANS|HMV|HGMV|HPMV|3W-NT|3W-TR)\b/g) || []
        )
      )
    );
    if (covCodes.length > 0) {
      metadata.vehicle_classes = covCodes.join(", ");
    } else {
      const covLabeled = extractLabeledValue(text, [
        /(?:Class\s*of\s*Vehicle|COV|Authorisation\s*to\s*Drive)[:\s-]+([A-Za-z0-9 ,\/-]{2,40})/i,
      ]);
      if (covLabeled) metadata.vehicle_classes = covLabeled;
    }

    const rto = extractLabeledValue(text, [
      /(?:Licensing\s*Authority|Issuing\s*Authority)[:\s-]+([A-Za-z0-9 ,.-]{2,45})/i,
    ]);
    if (rto) {
      authority = rto;
    } else if (/^[A-Z]{2}\d{2}/.test(extractedNumber)) {
      authority = `RTO ${extractedNumber.slice(0, 4)}`;
    }

    const addr = extractMultiLineAddress(text);
    if (addr) metadata.address = addr;

    issueDate = extractLabeledDate(text, [
      /(?:Date\s*of\s*(?:First\s*)?Issue|Issue\s*Date|DOI)[:\s-]+([^\n]{6,22})/i,
    ]);
    expiryDate = extractLabeledDate(text, [
      /(?:Validity\s*\(?(?:NT|TR)?\)?|Valid\s*(?:Till|Upto|Until)|Expiry\s*Date)[:\s-]+([^\n]{6,22})/i,
    ]);
  } else if (preset === "aadhaar") {
    const vidMatch =
      /(?:VID|Virtual\s*ID)[:\s-]*(\d{4}\s?\d{4}\s?\d{4}\s?\d{4})/i.exec(text) ||
      /\b(\d{4}\s\d{4}\s\d{4}\s\d{4})\b/.exec(text);
    if (vidMatch) {
      const digits = vidMatch[1].replace(/\s+/g, "");
      metadata.vid = `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
    }

    const dobMatch = /(?:DOB|Date\s*of\s*Birth|Year\s*of\s*Birth|YOB)[:\s-]*([^\n]{4,20})/i.exec(
      text
    );
    if (dobMatch) {
      const parsedDob = parseAnyDateToYmd(dobMatch[1]);
      if (parsedDob) {
        metadata.date_of_birth = parsedDob;
      } else {
        const yr = /\b(19\d{2}|20\d{2})\b/.exec(dobMatch[1]);
        if (yr) metadata.date_of_birth = yr[1];
      }
    }

    const genderStr = extractGenderValue(text);
    if (genderStr) metadata.gender = genderStr;

    const careOf = extractLabeledValue(text, [
      /(?:C\/O|S\/O|D\/O|W\/O)[:\s-]+([A-Za-z .]{2,45})/i,
    ]);
    if (careOf) metadata.care_of = cleanPersonName(careOf);

    const pinMatch = /\b([1-9]\d{5})\b/.exec(text);
    if (pinMatch) metadata.pincode = pinMatch[1];

    const addr = extractMultiLineAddress(text);
    if (addr) metadata.address = addr;

    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const dobIdx = lines.findIndex((l) => /\b(?:DOB|Year of Birth|YOB|MALE|FEMALE)\b/i.test(l));
    if (dobIdx > 0) {
      for (let i = dobIdx - 1; i >= Math.max(0, dobIdx - 2); i--) {
        const candidate = lines[i].replace(/[^A-Za-z .]/g, "").trim();
        if (
          candidate.length >= 3 &&
          candidate.length <= 45 &&
          !/government|india|uidai|aadhaar|unique/i.test(candidate)
        ) {
          holderName = toTitleCaseName(candidate);
          break;
        }
      }
    }
    if (!holderName) {
      const explicitName = extractLabeledValue(text, [/(?:Name)[:\s-]+([A-Za-z .]{3,45})/i]);
      if (explicitName) holderName = toTitleCaseName(explicitName);
    }

    issueDate = extractLabeledDate(text, [
      /(?:Download\s*Date|Issue\s*Date|Generated\s*on)[:\s-]+([^\n]{6,22})/i,
    ]);
  } else if (preset === "pan") {
    const explicitName = extractLabeledValue(text, [/(?:^|\n)\s*Name[:\s-]+([A-Za-z .]{2,45})/i]);
    if (explicitName) holderName = toTitleCaseName(explicitName);
    const father = extractLabeledValue(text, [
      /(?:Father(?:'s)?\s*Name)[:\s-]+([A-Za-z .]{2,45})/i,
    ]);
    if (father) metadata.father_name = toTitleCaseName(father);
    const dob = extractLabeledDate(text, [/(?:Date\s*of\s*Birth|DOB)[:\s-]+([^\n]{6,22})/i]);
    if (dob) metadata.date_of_birth = dob;
  } else if (preset === "gst_certificate") {
    const legal = extractLabeledValue(text, [
      /(?:Legal\s*Name(?:\s*of\s*Business)?)[:\s-]+([A-Za-z0-9 &.,()-]{2,80})/i,
    ]);
    if (legal) holderName = legal;
    const trade = extractLabeledValue(text, [
      /(?:Trade\s*Name(?:\s*,?\s*if\s*any)?)[:\s-]+([A-Za-z0-9 &.,()-]{2,80})/i,
    ]);
    if (trade) metadata.trade_name = trade;
    const constitution = extractLabeledValue(text, [
      /(?:Constitution\s*of\s*Business)[:\s-]+([A-Za-z0-9 &.,()-]{2,60})/i,
    ]);
    if (constitution) metadata.constitution_of_business = constitution;
    const regType = extractLabeledValue(text, [
      /(?:Type\s*of\s*Registration|Registration\s*Type)[:\s-]+([A-Za-z0-9 ,()-]{2,50})/i,
    ]);
    if (regType) metadata.registration_type = regType;
    const place = extractMultiLineAddress(
      text,
      "(?:Address\\s*of\\s*Principal\\s*Place\\s*of\\s*Business|Principal\\s*Place\\s*of\\s*Business)"
    );
    if (place) metadata.principal_place = place;
    issueDate = extractLabeledDate(text, [
      /(?:Date\s*of\s*Liability|Period\s*of\s*Validity\s*From|Effective\s*Date\s*of\s*Registration|Date\s*of\s*Issue)[:\s-]+([^\n]{6,25})/i,
    ]);
    const juris = extractLabeledValue(text, [
      /(?:Approving\s*Authority|Jurisdiction|Designation)[:\s-]+([^\n]{3,70})/i,
    ]);
    if (juris) authority = juris;
  } else if (preset === "marriage_certificate") {
    const husband = extractLabeledValue(text, [
      /(?:Name\s*of\s*(?:the\s*)?(?:Husband|Bridegroom|Groom)|Husband(?:'s)?\s*Name)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (husband) metadata.husband_name = toTitleCaseName(husband);
    const wife = extractLabeledValue(text, [
      /(?:Name\s*of\s*(?:the\s*)?(?:Wife|Bride)|Wife(?:'s)?\s*Name)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (wife) metadata.wife_name = toTitleCaseName(wife);
    if (husband && wife) {
      holderName = `${toTitleCaseName(husband)} & ${toTitleCaseName(wife)}`;
    } else if (husband || wife) {
      holderName = toTitleCaseName(husband || wife);
    }
    issueDate = extractLabeledDate(text, [
      /(?:Date\s*of\s*Marriage|Solemnized\s*on)[:\s-]+([^\n]{6,24})/i,
    ]);
    const place = extractLabeledValue(text, [
      /(?:Place\s*of\s*Marriage|Venue)[:\s-]+([A-Za-z0-9 ,.-]{2,80})/i,
    ]);
    if (place) metadata.marriage_place = place;
    const regDate = extractLabeledDate(text, [
      /(?:Date\s*of\s*Registration|Registered\s*on)[:\s-]+([^\n]{6,24})/i,
    ]);
    if (regDate) metadata.registration_date = regDate;
    const actMatch = /((?:Hindu|Special|Christian|Parsi)\s*Marriage\s*Act(?:\s*,?\s*\d{4})?)/i.exec(
      text
    );
    if (actMatch) metadata.marriage_act = actMatch[1].trim();
  } else if (preset === "birth_certificate") {
    const child = extractLabeledValue(text, [
      /(?:Name\s*of\s*Child|Child(?:'s)?\s*Name|Name)[:\s-]+([A-Za-z .]{2,50})/i,
    ]);
    if (child) holderName = toTitleCaseName(child);
    issueDate = extractLabeledDate(text, [/(?:Date\s*of\s*Birth|DOB)[:\s-]+([^\n]{6,24})/i]);
    const genderMatch = /\b(MALE|FEMALE)\b/i.exec(text);
    if (genderMatch) metadata.gender = toTitleCaseName(genderMatch[1]);
    const pob = extractLabeledValue(text, [
      /(?:Place\s*of\s*Birth)[:\s-]+([A-Za-z0-9 ,.-]{2,70})/i,
    ]);
    if (pob) metadata.place_of_birth = pob;
    const mother = extractLabeledValue(text, [
      /(?:Name\s*of\s*Mother|Mother(?:'s)?\s*Name)[:\s-]+([A-Za-z .]{2,50})/i,
    ]);
    if (mother) metadata.mother_name = toTitleCaseName(mother);
    const father = extractLabeledValue(text, [
      /(?:Name\s*of\s*Father|Father(?:'s)?\s*Name)[:\s-]+([A-Za-z .]{2,50})/i,
    ]);
    if (father) metadata.father_name = toTitleCaseName(father);
    const regDate = extractLabeledDate(text, [
      /(?:Date\s*of\s*Registration|Registered\s*on)[:\s-]+([^\n]{6,24})/i,
    ]);
    if (regDate) metadata.registration_date = regDate;
  } else if (preset === "voter_id") {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // 1. Elector's Name (line-by-line scan resilient to prefix OCR noise before NAME)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/\b(?:Father|Husband|Mother|Assembly|Constituency|Part|Date\s*of\s*Birth)\b|&/i.test(line)) {
        continue;
      }
      const labelMatch = /\b(?:Elector(?:'s)?\s*)?Name\b(.*)$/i.exec(line);
      if (!labelMatch) continue;

      const trailingRaw = (labelMatch[1] || "").trim();
      const hadInlineColon = /^[:\-]/.test(trailingRaw);
      const inlineLetters = trailingRaw.replace(/[^A-Za-z]/g, "");

      if (inlineLetters.length >= 3) {
        const cleaned = cleanPersonName(trailingRaw, !hadInlineColon);
        if (cleaned && !/^(?:name|father|husband|epic|date|sex)/i.test(cleaned)) {
          holderName = cleaned;
          break;
        }
      } else if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (!/\b(?:Father|Husband|Mother|Date|Sex|Address|Assembly)\b/i.test(nextLine)) {
          const hadNextColon = /^[:\-]/.test(nextLine);
          const cleaned = cleanPersonName(nextLine, !hadNextColon);
          if (cleaned && !/^(?:name|father|husband|epic|date|sex)/i.test(cleaned)) {
            holderName = cleaned;
            break;
          }
        }
      }
    }

    // Fallback: if OCR garbled the "NAME" label itself, inspect lines right above FATHER'S / HUSBAND'S
    if (!holderName) {
      const fatherIdx = lines.findIndex((l) => /\b(?:Father|Husband)(?:'s)?\b/i.test(l));
      const searchEnd = fatherIdx > 0 ? fatherIdx : Math.min(lines.length, 10);
      for (let i = Math.max(0, searchEnd - 3); i < searchEnd; i++) {
        const cleaned = cleanPersonName(lines[i], true);
        if (
          cleaned &&
          cleaned.split(/\s+/).length >= 2 &&
          !/election|commission|india|identity|card|elector|epic/i.test(cleaned) &&
          !/\d{3,}/.test(lines[i])
        ) {
          holderName = cleaned;
          break;
        }
      }
    }

    // 2. Father's / Husband's Name (handles stacked two-column OCR like "FATHER'S Binyamin\nNAME EPI")
    const relMatch =
      /(?:Father(?:'s)?\s*Name|Husband(?:'s)?\s*Name|Relation\s*Name|Father(?:'s)?|Husband(?:'s)?)\s*([:\-]?)\s*\n?\s*([A-Za-z][A-Za-z .]{1,50})/i.exec(
        text
      );
    if (relMatch && relMatch[2]) {
      const hadColon = Boolean(relMatch[1]?.trim());
      const candidate = relMatch[2].replace(/^\s*Name\b([:\-\s]*)/i, "").trim();
      const cleanedRel = cleanPersonName(candidate, !hadColon);
      if (cleanedRel && !/^(?:name|epic|epi)$/i.test(cleanedRel)) {
        metadata.relation_name = cleanedRel;
      }
    }

    // 3. Date of Birth / Age (e.g. "DATE OF BIRTH/AGE: 21/01/1997/18")
    const dobRaw = extractLabeledValue(text, [
      /(?:Date\s*of\s*Birth(?:\s*\/\s*Age)?|DOB(?:\s*\/\s*Age)?)\s*[:\-]?\s*([^\n]{4,28})/i,
    ]);
    if (dobRaw) {
      const dateToken = /\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})\b/.exec(dobRaw);
      const parsedDob = parseAnyDateToYmd(dobRaw);
      if (dateToken) {
        metadata.date_of_birth = dateToken[1].replace(/[.\-]/g, "/");
      } else if (parsedDob) {
        metadata.date_of_birth = parsedDob;
      } else {
        metadata.date_of_birth = dobRaw;
      }
    }

    // 4. Gender (handles noisy bilingual OCR like "elothel SEX mlFemale P")
    const genderStr = extractGenderValue(text);
    if (genderStr) {
      metadata.gender = genderStr;
    }

    // 5. Assembly Constituency (strips "No.", "& NAME", and trailing "PART NO. / NOTE / nDeg" noise)
    const constMatch =
      /(?:Assembly\s*Constituency(?:\s*No\.?)?|Constituency)\s*[:\-]?\s*([\s\S]{2,110}?)(?=\n\s*(?:PART\s*N|NOTE\s*\/|nDeg|1\.\s*Mere|$)|PART\s*N[O0]|nDeg|NOTE\/|$)/i.exec(
        text
      );
    if (constMatch && constMatch[1]) {
      const rawConst = constMatch[1]
        .replace(/\r?\n/g, " ")
        .replace(/&/g, " ")
        .replace(/\b(?:No\.?|and|Name|F\s*IIDIA|INDIA)\b/gi, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
      const numAndName = /^(\d{1,3})\s*[,:\-]?\s*([A-Za-z][A-Za-z .-]{2,45})/.exec(rawConst);
      if (numAndName) {
        metadata.constituency = `${numAndName[1]} - ${numAndName[2].trim()}`;
      } else if (rawConst.length >= 2) {
        metadata.constituency = rawConst;
      }
    }

    // 6. Multi-line Address ending with PIN code
    const addr = extractMultiLineAddress(text);
    if (addr) {
      metadata.address = addr;
    }

    // 7. Issue Date on back of card ("Date: 09/01/2016 ELECTORAL REGISTRATION OFFICER")
    issueDate = extractLabeledDate(text, [
      /(?:^|\n)\s*Date\s*[:\-]\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i,
    ]);
  } else if (preset === "education_certificate") {
    const name = extractLabeledValue(text, [
      /(?:Student(?:'s)?\s*Name|Candidate(?:'s)?\s*Name|This\s*is\s*to\s*certify\s*that|Name)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (name) holderName = toTitleCaseName(name);
    const qual = extractLabeledValue(text, [
      /(?:Degree|Course|Examination|Programme)[:\s-]+([A-Za-z0-9 .()&-]{2,65})/i,
    ]);
    if (qual) metadata.qualification = qual;
    const grade = extractLabeledValue(text, [
      /(?:CGPA|SGPA|Percentage|Division|Grade|Result)[:\s-]+([A-Za-z0-9 .%\/]{1,35})/i,
    ]);
    if (grade) metadata.grade_percentage = grade;
    const yearMatch = /(?:Year\s*of\s*Passing|Session)[:\s-]*(\d{4})/i.exec(text);
    if (yearMatch) metadata.year_of_passing = yearMatch[1];
  } else if (preset === "insurance_policy") {
    const insured = extractLabeledValue(text, [
      /(?:Proposer\s*Name|Policy\s*Holder|Name\s*of\s*Insured|Insured\s*Name)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (insured) holderName = toTitleCaseName(insured);
    const plan = extractLabeledValue(text, [
      /(?:Plan\s*Name|Product\s*Name|Policy\s*Type)[:\s-]+([A-Za-z0-9 .&-]{2,70})/i,
    ]);
    if (plan) metadata.plan_name = plan;
    const sum = extractLabeledValue(text, [
      /(?:Sum\s*Insured|Sum\s*Assured|Coverage\s*Amount)[:\s-]+([A-Za-z0-9₹$,. ]{2,30})/i,
    ]);
    if (sum) metadata.sum_insured = sum;
    const prem = extractLabeledValue(text, [
      /(?:Total\s*Premium|Net\s*Premium|Annual\s*Premium|Premium)[:\s-]+([A-Za-z0-9₹$,. \/]{2,30})/i,
    ]);
    if (prem) metadata.premium_amount = prem;
    const nominee = extractLabeledValue(text, [
      /(?:Nominee(?:\s*Name)?)[:\s-]+([A-Za-z .]{2,50})/i,
    ]);
    if (nominee) metadata.nominee_name = toTitleCaseName(nominee);
  } else if (preset === "property_legal") {
    const party1 = extractLabeledValue(text, [
      /(?:Landlord|Lessor|Seller|Owner|First\s*Party)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    const party2 = extractLabeledValue(text, [
      /(?:Tenant|Lessee|Buyer|Second\s*Party)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (party1) holderName = toTitleCaseName(party1);
    if (party2) metadata.second_party = toTitleCaseName(party2);
    const propAddr = extractLabeledValue(text, [
      /(?:Premises|Property\s*Address|Situated\s*at)[:\s-]+([^\n]{5,120})/i,
    ]);
    if (propAddr) metadata.property_address = propAddr;
    const rent = extractLabeledValue(text, [
      /(?:Monthly\s*Rent|Rent|Consideration\s*Amount)[:\s-]+([A-Za-z0-9₹$,. \/]{2,35})/i,
    ]);
    if (rent) metadata.consideration_value = rent;
  } else {
    const name = extractLabeledValue(text, [
      /(?:Holder\s*Name|Issued\s*To|Name)[:\s-]+([A-Za-z .]{2,55})/i,
    ]);
    if (name) holderName = toTitleCaseName(name);
  }

  return { holderName, authority, issueDate, expiryDate, metadata };
}

function extractGenericExtraFields(
  text: string,
  preset: DocumentPresetType,
  alreadyCapturedValues: Set<string>
): DocumentMetadataField[] {
  if (!text) return [];
  const extras: DocumentMetadataField[] = [];
  const seenLabels = new Set<string>();
  const skipLabelRe =
    /^(?:government|republic|ministry|http|www|page|note|signature|disclaimer|terms|conditions|valid|issue|expiry|date|name|address|dob|gender|sex|age|part\s*no|assembly\s*constituency|constituency|father|husband|mother|spouse|date\s*of\s*birth|date\s*of\s*birth\/age|file\s*no|old\s*passport|place\s*of\s*birth|place\s*of\s*issue|surname|given\s*name|nationality|type|code|pin)$/i;

  const lines = text.split(/\r?\n/);
  for (const rawLine of lines) {
    if (extras.length >= (preset === "custom" ? 6 : 3)) break;
    const line = rawLine.trim();
    const match = /^([A-Za-z][A-Za-z0-9 \/-]{2,28})\s*[:\-]\s*([^\n]{2,80})$/.exec(line);
    if (!match) continue;

    const label = cleanExtractedValue(match[1]);
    const value = cleanExtractedValue(match[2]);
    const lowerLabel = label.toLowerCase();

    if (
      skipLabelRe.test(lowerLabel) ||
      seenLabels.has(lowerLabel) ||
      alreadyCapturedValues.has(value.toLowerCase()) ||
      value.length < 2
    ) {
      continue;
    }

    seenLabels.add(lowerLabel);
    const key = lowerLabel
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 48);
    if (!key) continue;

    extras.push({ key: `extra_${key}`, label, value });
  }

  return extras;
}

/**
 * Pure text classifier & structured field extractor (reused by both OCR upload and Link import).
 */
export function detectDocumentFromText(
  extractedText: string,
  filenames = ""
): DocumentDetectionResult {
  const lowerText = extractedText.toLowerCase();
  const upperText = extractedText.toUpperCase();

  let bestPreset: DocumentPresetType = "custom";
  let bestScore = 0;
  let bestSignals: string[] = [];

  for (const rule of PRESET_RULES) {
    let score = 0;
    const signals: string[] = [];

    for (const kw of rule.strongKeywords) {
      if (lowerText.includes(kw)) {
        score += 35;
        signals.push(kw);
      }
    }
    for (const kw of rule.mediumKeywords) {
      if (lowerText.includes(kw)) {
        score += 15;
        signals.push(kw);
      }
    }
    for (const rx of rule.regexPatterns) {
      if (rx.test(upperText) || rx.test(extractedText)) {
        score += 32;
        signals.push("ID pattern");
      }
    }
    for (const fRx of rule.filenameHints) {
      if (fRx.test(filenames)) {
        score += 24;
        signals.push("filename hint");
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestPreset = rule.preset;
      bestSignals = signals;
    }
  }

  const confidence = bestScore === 0 ? 0 : Math.min(98, Math.max(35, bestScore));
  if (bestScore < 20) {
    bestPreset = "custom";
  }

  const meta = DOCUMENT_PRESETS[bestPreset];
  let extractedNumber = extractDocumentNumber(extractedText, bestPreset);
  const specific = extractPresetSpecificFields(extractedText, bestPreset, extractedNumber);

  // Prefer deterministic MRZ passport number when available (fixes OCR like "U 4D84484")
  if (bestPreset === "passport" && specific.metadata._mrz_passport_no) {
    extractedNumber = specific.metadata._mrz_passport_no;
    delete specific.metadata._mrz_passport_no;
  }
  const oldPassportDate = specific.metadata._old_passport_date || "";
  if (specific.metadata._old_passport_date) {
    delete specific.metadata._old_passport_date;
  }

  let extractedIssueDate =
    specific.issueDate ||
    extractLabeledDate(extractedText, [
      /(?:date of issue|issue date|issued on|download date|date of marriage|registered on|policy start|from date)[:\s-]*([^\n\r]{6,22})/i,
    ]);
  let extractedExpiryDate =
    specific.expiryDate ||
    extractLabeledDate(extractedText, [
      /(?:valid till|valid upto|validity\s*\(?(?:nt|tr)?\)?|date of expiry|expiry date|expires on|valid until|end date|policy end|date of maturity)[:\s-]*([^\n\r]{6,22})/i,
    ]);

  // Fallback smart date sorting when document has distinct dates
  if (!extractedIssueDate || !extractedExpiryDate) {
    const allDates = extractAllDates(extractedText);
    const currentYear = new Date().getFullYear();
    const excludedIssueDates = new Set<string>(
      [
        specific.metadata.date_of_birth,
        specific.metadata.registration_date,
        oldPassportDate,
        extractedExpiryDate,
      ].filter(Boolean)
    );
    if (!extractedExpiryDate) {
      const futureDate = allDates.find((d) => Number(d.slice(0, 4)) >= currentYear);
      if (futureDate && meta.defaultValidityMode === "expirable") {
        extractedExpiryDate = futureDate;
        excludedIssueDates.add(futureDate);
      }
    }
    if (!extractedIssueDate && allDates.length > 0) {
      const candidates = allDates.filter(
        (d) => Number(d.slice(0, 4)) >= 1985 && !excludedIssueDates.has(d)
      );
      if (candidates.length > 0 && bestPreset !== "aadhaar") {
        if (bestPreset === "passport" && extractedExpiryDate) {
          // Prefer date matching Indian passport validity (expiry - 10 yrs adult or expiry - 5 yrs minor)
          const expYear = Number(extractedExpiryDate.slice(0, 4));
          const expMatch = candidates.find(
            (d) => Number(d.slice(0, 4)) === expYear - 10 || Number(d.slice(0, 4)) === expYear - 5
          );
          extractedIssueDate = expMatch || candidates[candidates.length - 1];
        } else {
          extractedIssueDate = candidates[0];
        }
      }
    }
  }

  let suggestedRenewalDate = "";
  if (bestPreset === "aadhaar" && extractedIssueDate) {
    suggestedRenewalDate = addYearsToYmd(extractedIssueDate, 10);
  }

  const suggestedTitle =
    bestPreset === "passport"
      ? buildPassportTitle(
          specific.metadata.given_name || "",
          specific.metadata.surname || "",
          specific.holderName
        )
      : bestPreset === "gst_certificate" && (specific.metadata.trade_name || specific.holderName)
      ? `GST Certificate - ${specific.metadata.trade_name || specific.holderName}`
      : bestPreset === "voter_id" && specific.holderName
      ? `Voter ID of ${specific.holderName}`
      : specific.holderName && bestPreset !== "custom"
      ? `${meta.shortLabel} of ${specific.holderName}`
      : bestPreset === "custom"
      ? filenames.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Personal Document"
      : meta.label;

  const capturedValues = new Set<string>(
    [
      extractedNumber,
      specific.holderName,
      specific.authority,
      extractedIssueDate,
      extractedExpiryDate,
      ...Object.values(specific.metadata),
    ]
      .filter(Boolean)
      .map((v) => v.toLowerCase())
  );

  const extraFields = extractGenericExtraFields(extractedText, bestPreset, capturedValues);

  return {
    engine: "local_ocr",
    presetType: bestPreset,
    category: meta.category,
    confidence,
    detectedLabel: meta.label,
    matchedSignals: Array.from(new Set(bestSignals)).slice(0, 4),
    extractedNumber,
    extractedIssueDate,
    extractedExpiryDate,
    suggestedRenewalDate,
    suggestedTitle,
    suggestedAuthority:
      specific.authority || (bestPreset === "custom" ? "" : meta.defaultIssuingAuthority),
    extractedHolderName: specific.holderName,
    extractedMetadata: specific.metadata,
    extraFields,
    rawTextPreview: extractedText.slice(0, 400),
  };
}

/**
 * Smart hybrid document analyzer:
 *  1. Primary: Backend Gemini Vision AI (zero-noise multilingual extraction, in-memory only)
 *  2. Fallback: Local on-device Tesseract OCR + regex classifier (works offline / without API key)
 */
export async function detectDocumentSmart(
  files: File[],
  onProgress?: (status: string) => void
): Promise<DocumentDetectionResult> {
  if (files.length === 0) {
    return detectDocumentFromText("", "");
  }

  try {
    onProgress?.("Analyzing document with Vision AI...");
    const aiRes = await documentService.analyzeDocumentsWithAi<DocumentDetectionResult>(files);
    if (aiRes && !aiRes.fallback && aiRes.data && aiRes.data.presetType) {
      return {
        ...aiRes.data,
        engine: "gemini_vision",
      };
    }
  } catch {
    // Gracefully fall back to on-device OCR if offline, rate-limited, or unconfigured
  }

  onProgress?.("Switching to on-device scan...");
  return detectDocumentPresetLocally(files, onProgress);
}

/**
 * Automatically identifies non-vehicle personal documents in-browser using OCR + PDF text extraction.
 */
export async function detectDocumentPresetLocally(
  files: File[],
  onProgress?: (status: string) => void
): Promise<DocumentDetectionResult> {
  const filenames = files.map((f) => f.name).join(" ");
  let extractedText = "";

  try {
    extractedText = await extractTextFromReceiptFiles(files, onProgress, {
      enhanceDocument: true,
    });
  } catch {
    extractedText = "";
  }

  return detectDocumentFromText(extractedText, filenames);
}
