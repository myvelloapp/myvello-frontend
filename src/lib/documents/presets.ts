import type {
  DocumentCategory,
  DocumentPresetType,
  DocumentValidityMode,
} from "@/types/document";

export interface DocumentFieldSchema {
  key: string;
  label: string;
  placeholder: string;
  required?: boolean;
  inputType?: "text" | "date";
  target: "holder_name" | "document_number" | "issuing_authority" | "issue_date" | "metadata";
}

export interface DocumentPresetDefinition {
  key: DocumentPresetType;
  label: string;
  shortLabel: string;
  category: DocumentCategory;
  defaultValidityMode: DocumentValidityMode;
  defaultIssuingAuthority: string;
  numberLabel: string;
  numberPlaceholder: string;
  issueDateLabel: string;
  expiryDateLabel: string;
  renewalDateLabel: string;
  defaultReminderDays: number[];
  autoSuggestRenewalYears?: number;
  renewalWindowDays?: number;
  officialPortalUrl?: string;
  officialPortalLabel?: string;
  indianRuleHint: string;
  badgeBgClass: string;
  badgeTextClass: string;
  gradientBg: string;
}

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  identity: "Identity IDs",
  certificates: "Certificates",
  education: "Education",
  health_insurance: "Health & Life Insurance",
  legal_property: "Legal & Property",
  other: "Other Records",
};

/**
 * Non-vehicle Indian Personal Document Presets.
 * Vehicle-specific documents (RC, PUC, Motor Insurance) belong to the dedicated Vehicles module.
 */
export const DOCUMENT_PRESETS: Record<DocumentPresetType, DocumentPresetDefinition> = {
  aadhaar: {
    key: "aadhaar",
    label: "Aadhaar Card",
    shortLabel: "Aadhaar",
    category: "identity",
    defaultValidityMode: "periodic_update",
    defaultIssuingAuthority: "UIDAI",
    numberLabel: "Aadhaar Number",
    numberPlaceholder: "XXXX XXXX 1234",
    issueDateLabel: "Issued / Last Updated",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "10-Yr Document Update Due",
    defaultReminderDays: [60, 30, 7, 0],
    autoSuggestRenewalYears: 10,
    officialPortalUrl: "https://myaadhaar.uidai.gov.in/",
    officialPortalLabel: "myAadhaar Portal",
    indianRuleHint:
      "UIDAI recommends updating Proof of Identity & Address every 10 years (and child biometrics at age 5 & 15).",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
  },
  pan: {
    key: "pan",
    label: "PAN Card",
    shortLabel: "PAN",
    category: "identity",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "Income Tax Department of India",
    numberLabel: "PAN Number",
    numberPlaceholder: "ABCDE1234F",
    issueDateLabel: "Date of Issue",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Review / Correction Date",
    defaultReminderDays: [30, 7, 0],
    officialPortalUrl: "https://www.incometax.gov.in/",
    officialPortalLabel: "Income Tax Portal",
    indianRuleHint: "PAN cards have lifetime validity and do not expire.",
    badgeBgClass: "bg-orange-50 border-orange-200/80",
    badgeTextClass: "text-orange-900",
    gradientBg: "linear-gradient(135deg, #FB923C 0%, #EA580C 100%)",
  },
  driving_licence: {
    key: "driving_licence",
    label: "Driving Licence",
    shortLabel: "Licence",
    category: "identity",
    defaultValidityMode: "expirable",
    defaultIssuingAuthority: "State Transport / RTO",
    numberLabel: "Licence Number",
    numberPlaceholder: "KL07 20200012345",
    issueDateLabel: "Date of Issue",
    expiryDateLabel: "Valid Till (Canceling Date)",
    renewalDateLabel: "Renewal Window Opens",
    defaultReminderDays: [90, 30, 15, 7, 1, 0],
    renewalWindowDays: 365,
    officialPortalUrl: "https://parivahan.gov.in/",
    officialPortalLabel: "Sarathi Parivahan",
    indianRuleHint:
      "Private DL validity depends on age (up to 40 yrs, 10 yrs, up to 60 yrs, or 5 yrs). Renewable 1 yr before/after expiry.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #F97316 0%, #C2410C 100%)",
  },
  passport: {
    key: "passport",
    label: "Indian Passport",
    shortLabel: "Passport",
    category: "identity",
    defaultValidityMode: "expirable",
    defaultIssuingAuthority: "Ministry of External Affairs",
    numberLabel: "Passport Number",
    numberPlaceholder: "Z1234567",
    issueDateLabel: "Date of Issue",
    expiryDateLabel: "Date of Expiry",
    renewalDateLabel: "6-Month Travel Cutoff",
    defaultReminderDays: [180, 90, 30, 7, 1, 0],
    renewalWindowDays: 365,
    officialPortalUrl: "https://www.passportindia.gov.in/",
    officialPortalLabel: "Passport Seva",
    indianRuleHint:
      "Valid 10 years (adults) or 5 years (minors). Most countries require 6 months remaining validity for travel.",
    badgeBgClass: "bg-orange-50 border-orange-200/80",
    badgeTextClass: "text-orange-950",
    gradientBg: "linear-gradient(135deg, #EA580C 0%, #9A3412 100%)",
  },
  voter_id: {
    key: "voter_id",
    label: "Voter ID (EPIC)",
    shortLabel: "Voter ID",
    category: "identity",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "Election Commission of India",
    numberLabel: "EPIC Number",
    numberPlaceholder: "ABC1234567",
    issueDateLabel: "Date of Issue",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Address / Roll Check Date",
    defaultReminderDays: [30, 7, 0],
    officialPortalUrl: "https://voters.eci.gov.in/",
    officialPortalLabel: "ECI Voters Portal",
    indianRuleHint: "Voter IDs are valid for life while your name stays active on the electoral roll.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #FBBF24 0%, #B45309 100%)",
  },
  gst_certificate: {
    key: "gst_certificate",
    label: "GST Certificate",
    shortLabel: "GST Cert",
    category: "certificates",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "Goods and Services Tax Council",
    numberLabel: "GSTIN Number",
    numberPlaceholder: "29ABCDE1234F1Z5",
    issueDateLabel: "Registration / Liability Date",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Return / Amendment Review",
    defaultReminderDays: [30, 7, 0],
    officialPortalUrl: "https://www.gst.gov.in/",
    officialPortalLabel: "GST Portal",
    indianRuleHint: "GST Registration Certificate (Form GST REG-06) remains valid unless cancelled or surrendered.",
    badgeBgClass: "bg-orange-50 border-orange-200/80",
    badgeTextClass: "text-orange-950",
    gradientBg: "linear-gradient(135deg, #EA580C 0%, #B45309 100%)",
  },
  marriage_certificate: {
    key: "marriage_certificate",
    label: "Marriage Certificate",
    shortLabel: "Marriage Cert",
    category: "certificates",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "Local Registrar / Municipality",
    numberLabel: "Registration Number",
    numberPlaceholder: "REG/2022/1048",
    issueDateLabel: "Marriage / Registration Date",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Verification / Review Date",
    defaultReminderDays: [30, 7, 0],
    indianRuleHint: "Permanent official legal record; valid for life.",
    badgeBgClass: "bg-rose-50 border-rose-200/80",
    badgeTextClass: "text-rose-900",
    gradientBg: "linear-gradient(135deg, #FB7185 0%, #EA580C 100%)",
  },
  birth_certificate: {
    key: "birth_certificate",
    label: "Birth Certificate",
    shortLabel: "Birth Cert",
    category: "certificates",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "Registrar of Births & Deaths",
    numberLabel: "Registration Number",
    numberPlaceholder: "B-2019-9421",
    issueDateLabel: "Date of Birth / Issue",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Milestone Check Date",
    defaultReminderDays: [30, 7, 0],
    indianRuleHint: "Permanent lifetime birth record.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #FCD34D 0%, #D97706 100%)",
  },
  ration_card: {
    key: "ration_card",
    label: "Ration Card",
    shortLabel: "Ration Card",
    category: "certificates",
    defaultValidityMode: "periodic_update",
    defaultIssuingAuthority: "Civil Supplies Department",
    numberLabel: "Ration Card Number",
    numberPlaceholder: "1720045198",
    issueDateLabel: "Date of Issue",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "e-KYC / Audit Due Date",
    defaultReminderDays: [60, 30, 7, 0],
    indianRuleHint: "Requires periodic Aadhaar e-KYC updates and member verification.",
    badgeBgClass: "bg-orange-50 border-orange-200/80",
    badgeTextClass: "text-orange-900",
    gradientBg: "linear-gradient(135deg, #F59E0B 0%, #B45309 100%)",
  },
  education_certificate: {
    key: "education_certificate",
    label: "Education / Degree",
    shortLabel: "Education",
    category: "education",
    defaultValidityMode: "lifetime",
    defaultIssuingAuthority: "University / Board",
    numberLabel: "Certificate / Reg No",
    numberPlaceholder: "REG20214567",
    issueDateLabel: "Date of Passing / Issue",
    expiryDateLabel: "Expiry Date (Optional)",
    renewalDateLabel: "Certification Renewal",
    defaultReminderDays: [30, 7, 0],
    indianRuleHint: "Academic certificates remain valid permanently.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #FBBF24 0%, #EA580C 100%)",
  },
  insurance_policy: {
    key: "insurance_policy",
    label: "Health / Life Insurance",
    shortLabel: "Insurance",
    category: "health_insurance",
    defaultValidityMode: "expirable",
    defaultIssuingAuthority: "Insurer (LIC / Star / HDFC Ergo)",
    numberLabel: "Policy Number",
    numberPlaceholder: "POL/2026/88412",
    issueDateLabel: "Policy Start Date",
    expiryDateLabel: "Policy Renewal / Expiry Date",
    renewalDateLabel: "Grace Period Reminder",
    defaultReminderDays: [60, 30, 15, 7, 1, 0],
    renewalWindowDays: 30,
    indianRuleHint: "Health and life policies require timely renewal before grace period lapses.",
    badgeBgClass: "bg-orange-50 border-orange-200/80",
    badgeTextClass: "text-orange-900",
    gradientBg: "linear-gradient(135deg, #F97316 0%, #B45309 100%)",
  },
  property_legal: {
    key: "property_legal",
    label: "Rent / Property Deed",
    shortLabel: "Legal & Deed",
    category: "legal_property",
    defaultValidityMode: "expirable",
    defaultIssuingAuthority: "Sub-Registrar / Notary",
    numberLabel: "Deed / Doc Number",
    numberPlaceholder: "DEED/2025/334",
    issueDateLabel: "Agreement / Reg Date",
    expiryDateLabel: "Lease End / Expiry Date",
    renewalDateLabel: "Notice / Renewal Date",
    defaultReminderDays: [60, 30, 15, 7, 1, 0],
    indianRuleHint: "Rental agreements (typically 11 months) need renewal tracking; deeds can be set to Lifetime.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #D97706 0%, #92400E 100%)",
  },
  custom: {
    key: "custom",
    label: "Custom Document",
    shortLabel: "Document",
    category: "other",
    defaultValidityMode: "expirable",
    defaultIssuingAuthority: "Issuing Authority",
    numberLabel: "Document / Ref Number",
    numberPlaceholder: "REF-123456",
    issueDateLabel: "Issue Date",
    expiryDateLabel: "Expiry / Canceling Date",
    renewalDateLabel: "Renewal / Update Date",
    defaultReminderDays: [30, 7, 1, 0],
    indianRuleHint: "Set Lifetime if no expiry applies, or add custom reminder milestones below.",
    badgeBgClass: "bg-amber-50 border-amber-200/80",
    badgeTextClass: "text-amber-900",
    gradientBg: "linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)",
  },
};

export const DOCUMENT_PRESET_LIST: DocumentPresetDefinition[] = Object.values(DOCUMENT_PRESETS);

export function getPresetMeta(presetType?: string | null): DocumentPresetDefinition {
  if (presetType && presetType in DOCUMENT_PRESETS) {
    return DOCUMENT_PRESETS[presetType as DocumentPresetType];
  }
  return DOCUMENT_PRESETS.custom;
}

export function addYearsToYmd(ymd: string, years: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return "";
  const year = Number(match[1]) + years;
  return `${year}-${match[2]}-${match[3]}`;
}

export function formatDocumentDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const DOCUMENT_FIELD_SCHEMAS: Record<DocumentPresetType, DocumentFieldSchema[]> = {
  driving_licence: [
    { key: "holder_name", label: "Document Holder", placeholder: "Full name on licence", required: true, target: "holder_name" },
    { key: "document_number", label: "Licence Number", placeholder: "e.g. KL07 20200012345", target: "document_number" },
    { key: "date_of_birth", label: "Date of Birth", placeholder: "YYYY-MM-DD", inputType: "date", target: "metadata" },
    { key: "guardian_name", label: "Father / Spouse / Guardian", placeholder: "S/D/W of", target: "metadata" },
    { key: "vehicle_classes", label: "Vehicle Classes (COV)", placeholder: "e.g. MCWG, LMV", target: "metadata" },
    { key: "blood_group", label: "Blood Group", placeholder: "e.g. O+, A+", target: "metadata" },
    { key: "issue_date", label: "Date of Issue", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "issuing_authority", label: "Issuing Authority (RTO)", placeholder: "e.g. RTO Ernakulam", target: "issuing_authority" },
    { key: "address", label: "Residential Address", placeholder: "Address printed on licence", target: "metadata" },
  ],
  aadhaar: [
    { key: "holder_name", label: "Document Holder", placeholder: "Cardholder full name", required: true, target: "holder_name" },
    { key: "document_number", label: "Aadhaar Number", placeholder: "XXXX XXXX 1234", target: "document_number" },
    { key: "date_of_birth", label: "Date of Birth / YOB", placeholder: "DD/MM/YYYY or Year", target: "metadata" },
    { key: "gender", label: "Gender", placeholder: "Male / Female / Other", target: "metadata" },
    { key: "care_of", label: "C/O / Father / Husband", placeholder: "Guardian / Care of name", target: "metadata" },
    { key: "vid", label: "Virtual ID (VID)", placeholder: "16-digit VID (optional)", target: "metadata" },
    { key: "address", label: "Address", placeholder: "Address on Aadhaar", target: "metadata" },
    { key: "pincode", label: "PIN Code", placeholder: "6-digit PIN", target: "metadata" },
    { key: "issue_date", label: "Issued / Download Date", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
  ],
  pan: [
    { key: "holder_name", label: "Document Holder", placeholder: "Name on PAN card", required: true, target: "holder_name" },
    { key: "document_number", label: "PAN Number", placeholder: "ABCDE1234F", target: "document_number" },
    { key: "father_name", label: "Father's Name", placeholder: "Father's full name", target: "metadata" },
    { key: "date_of_birth", label: "Date of Birth", placeholder: "YYYY-MM-DD", inputType: "date", target: "metadata" },
    { key: "issuing_authority", label: "Issuing Authority", placeholder: "Income Tax Department", target: "issuing_authority" },
  ],
  passport: [
    { key: "holder_name", label: "Document Holder", placeholder: "Full name (Given + Surname)", required: true, target: "holder_name" },
    { key: "given_name", label: "Given Name(s)", placeholder: "First / given name", target: "metadata" },
    { key: "surname", label: "Surname", placeholder: "Family / last name", target: "metadata" },
    { key: "document_number", label: "Passport Number", placeholder: "Z1234567", target: "document_number" },
    { key: "nationality", label: "Nationality", placeholder: "INDIAN", target: "metadata" },
    { key: "date_of_birth", label: "Date of Birth", placeholder: "YYYY-MM-DD", inputType: "date", target: "metadata" },
    { key: "gender", label: "Sex / Gender", placeholder: "Male / Female", target: "metadata" },
    { key: "place_of_birth", label: "Place of Birth", placeholder: "City / State", target: "metadata" },
    { key: "place_of_issue", label: "Place of Issue", placeholder: "e.g. KOZHIKODE / KOCHI", target: "metadata" },
    { key: "issue_date", label: "Date of Issue", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "file_number", label: "File Number", placeholder: "e.g. KO2072939762520", target: "metadata" },
    { key: "father_name", label: "Father / Legal Guardian", placeholder: "Name on back page", target: "metadata" },
    { key: "mother_name", label: "Mother's Name", placeholder: "Name on back page", target: "metadata" },
    { key: "spouse_name", label: "Spouse's Name", placeholder: "Name on back page (optional)", target: "metadata" },
    { key: "address", label: "Residential Address", placeholder: "Address on back page", target: "metadata" },
    { key: "old_passport_no", label: "Old Passport No.", placeholder: "Previous passport details (optional)", target: "metadata" },
  ],
  gst_certificate: [
    { key: "holder_name", label: "Legal Name of Business", placeholder: "Registered legal entity name", required: true, target: "holder_name" },
    { key: "document_number", label: "GSTIN Number", placeholder: "29ABCDE1234F1Z5", target: "document_number" },
    { key: "trade_name", label: "Trade Name", placeholder: "Business trade name", target: "metadata" },
    { key: "constitution_of_business", label: "Constitution of Business", placeholder: "e.g. Proprietorship / Pvt Ltd", target: "metadata" },
    { key: "registration_type", label: "Registration Type", placeholder: "e.g. Regular / Composition", target: "metadata" },
    { key: "issue_date", label: "Date of Liability / Registration", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "principal_place", label: "Principal Place of Business", placeholder: "Registered business address", target: "metadata" },
    { key: "issuing_authority", label: "Approving Authority", placeholder: "GST Council / State Jurisdiction", target: "issuing_authority" },
  ],
  marriage_certificate: [
    { key: "holder_name", label: "Couple / Primary Holder", placeholder: "e.g. Bride & Groom names", required: true, target: "holder_name" },
    { key: "document_number", label: "Registration Number", placeholder: "e.g. REG/2022/1048", target: "document_number" },
    { key: "husband_name", label: "Husband / Groom Name", placeholder: "Full name of groom", target: "metadata" },
    { key: "wife_name", label: "Wife / Bride Name", placeholder: "Full name of bride", target: "metadata" },
    { key: "issue_date", label: "Date of Marriage", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "marriage_place", label: "Place of Marriage", placeholder: "Venue / City", target: "metadata" },
    { key: "registration_date", label: "Date of Registration", placeholder: "YYYY-MM-DD", inputType: "date", target: "metadata" },
    { key: "marriage_act", label: "Marriage Act", placeholder: "e.g. Hindu / Special Marriage Act", target: "metadata" },
    { key: "issuing_authority", label: "Registrar / Municipality", placeholder: "Local Registrar of Marriages", target: "issuing_authority" },
  ],
  birth_certificate: [
    { key: "holder_name", label: "Child's Full Name", placeholder: "Name of child", required: true, target: "holder_name" },
    { key: "document_number", label: "Registration Number", placeholder: "e.g. B-2019-9421", target: "document_number" },
    { key: "issue_date", label: "Date of Birth", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "gender", label: "Gender", placeholder: "Male / Female", target: "metadata" },
    { key: "place_of_birth", label: "Place of Birth", placeholder: "Hospital / City", target: "metadata" },
    { key: "mother_name", label: "Mother's Name", placeholder: "Full name of mother", target: "metadata" },
    { key: "father_name", label: "Father's Name", placeholder: "Full name of father", target: "metadata" },
    { key: "registration_date", label: "Date of Registration", placeholder: "YYYY-MM-DD", inputType: "date", target: "metadata" },
    { key: "issuing_authority", label: "Issuing Registrar", placeholder: "Registrar of Births & Deaths", target: "issuing_authority" },
  ],
  voter_id: [
    { key: "holder_name", label: "Elector's Name", placeholder: "Full name on EPIC card", required: true, target: "holder_name" },
    { key: "document_number", label: "EPIC Number", placeholder: "ABC1234567", target: "document_number" },
    { key: "relation_name", label: "Father's / Husband's Name", placeholder: "Relative name", target: "metadata" },
    { key: "date_of_birth", label: "Date of Birth / Age", placeholder: "DD/MM/YYYY or Age", target: "metadata" },
    { key: "gender", label: "Gender", placeholder: "Male / Female", target: "metadata" },
    { key: "constituency", label: "Assembly Constituency", placeholder: "Constituency name & number", target: "metadata" },
    { key: "address", label: "Address", placeholder: "Registered electoral address", target: "metadata" },
  ],
  ration_card: [
    { key: "holder_name", label: "Head of Family", placeholder: "Primary cardholder name", required: true, target: "holder_name" },
    { key: "document_number", label: "Ration Card Number", placeholder: "Card number", target: "document_number" },
    { key: "card_category", label: "Card Category", placeholder: "e.g. PHH / AAY / APL / BPL", target: "metadata" },
    { key: "fps_number", label: "FPS / Shop Number", placeholder: "Fair Price Shop code", target: "metadata" },
    { key: "members_count", label: "Total Family Members", placeholder: "e.g. 4", target: "metadata" },
    { key: "address", label: "Residential Address", placeholder: "Registered household address", target: "metadata" },
    { key: "issuing_authority", label: "Issuing Department", placeholder: "Civil Supplies Department", target: "issuing_authority" },
  ],
  education_certificate: [
    { key: "holder_name", label: "Student / Candidate Name", placeholder: "Name on certificate", required: true, target: "holder_name" },
    { key: "document_number", label: "Roll / Registration No.", placeholder: "REG20214567", target: "document_number" },
    { key: "qualification", label: "Degree / Qualification", placeholder: "e.g. B.Tech / SSLC / MBA", target: "metadata" },
    { key: "specialization", label: "Branch / Specialization", placeholder: "e.g. Computer Science", target: "metadata" },
    { key: "year_of_passing", label: "Year of Passing", placeholder: "e.g. 2022", target: "metadata" },
    { key: "grade_percentage", label: "CGPA / Grade / Percentage", placeholder: "e.g. 8.9 CGPA / First Class", target: "metadata" },
    { key: "issuing_authority", label: "University / Board", placeholder: "Board or University name", target: "issuing_authority" },
  ],
  insurance_policy: [
    { key: "holder_name", label: "Insured / Proposer Name", placeholder: "Policyholder name", required: true, target: "holder_name" },
    { key: "document_number", label: "Policy Number", placeholder: "POL/2026/88412", target: "document_number" },
    { key: "plan_name", label: "Plan Name", placeholder: "e.g. Family Floater Health Plan", target: "metadata" },
    { key: "sum_insured", label: "Sum Insured / Cover", placeholder: "e.g. ₹10,00,000", target: "metadata" },
    { key: "premium_amount", label: "Premium Amount", placeholder: "e.g. ₹18,500 / yr", target: "metadata" },
    { key: "nominee_name", label: "Nominee Name", placeholder: "Nominee full name", target: "metadata" },
    { key: "issue_date", label: "Policy Start Date", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "issuing_authority", label: "Insurance Company", placeholder: "LIC / Star / HDFC Ergo", target: "issuing_authority" },
  ],
  property_legal: [
    { key: "holder_name", label: "Primary Party Name", placeholder: "Owner / Tenant / Buyer", required: true, target: "holder_name" },
    { key: "document_number", label: "Deed / Doc Number", placeholder: "DEED/2025/334", target: "document_number" },
    { key: "second_party", label: "Second Party Name", placeholder: "Landlord / Seller / Lessor", target: "metadata" },
    { key: "property_address", label: "Property Address / Survey No.", placeholder: "Location or survey details", target: "metadata" },
    { key: "consideration_value", label: "Rent / Deed Value", placeholder: "e.g. ₹22,000/mo or ₹45L", target: "metadata" },
    { key: "issue_date", label: "Agreement / Execution Date", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
    { key: "issuing_authority", label: "Sub-Registrar / Notary", placeholder: "Registration office", target: "issuing_authority" },
  ],
  custom: [
    { key: "holder_name", label: "Document Holder", placeholder: "e.g. Self, Spouse, Business", required: true, target: "holder_name" },
    { key: "document_number", label: "Document / Ref Number", placeholder: "REF-123456", target: "document_number" },
    { key: "issuing_authority", label: "Issuing Authority", placeholder: "Issuing organisation", target: "issuing_authority" },
    { key: "issue_date", label: "Issue Date", placeholder: "YYYY-MM-DD", inputType: "date", target: "issue_date" },
  ],
};

export function maskDocumentNumber(raw?: string | null, presetType?: string | null): string {
  if (!raw) return "";
  const clean = raw.trim();
  if (!clean) return "";

  const compact = clean.replace(/\s+/g, "");
  const len = compact.length;

  if (presetType === "aadhaar" && /^\d{12}$/.test(compact)) {
    return `XXXX XXXX ${compact.slice(-4)}`;
  }

  if (presetType === "pan" && len === 10) {
    return `${compact.slice(0, 2)}****${compact.slice(-4)}`;
  }

  if (presetType === "gst_certificate" && len === 15) {
    return `${compact.slice(0, 2)}${"X".repeat(9)}${compact.slice(-4)}`;
  }

  if (len <= 4) {
    return `${"X".repeat(Math.max(0, len - 2))}${compact.slice(-2)}`;
  }

  return `${"X".repeat(Math.min(8, len - 4))}${compact.slice(-4)}`;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
