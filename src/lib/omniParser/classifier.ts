import type { ExtractedEventData, OmniParserRule, TargetModule } from "./types";

export const DEFAULT_OMNI_RULES: OmniParserRule[] = [
  {
    module: "emi",
    rule_key: "emi_nach_ecs",
    display_name: "NACH / ECS Loan Installments",
    keywords: ["emi", "nach", "ecs", "loan", "installment", "instalment", "credit card emi", "no cost emi", "repayment"],
    negative_keywords: ["pre-approved", "loan offer", "apply now"],
    priority: 5,
    is_active: true,
  },
  {
    module: "emi",
    rule_key: "emi_nbfc_lenders",
    display_name: "Indian NBFC & BNPL EMIs",
    keywords: ["bajaj", "bajaj finserv", "home credit", "slice", "lazypay", "simpl", "tata capital", "hdb financial", "kreditbee"],
    negative_keywords: ["pre-approved", "offer", "apply now"],
    priority: 15,
    is_active: true,
  },
  {
    module: "subscription",
    rule_key: "sub_autopay_mandate",
    display_name: "UPI AutoPay & Recurring Mandate",
    keywords: ["autopay", "auto-pay", "mandate", "si executed", "standing instruction", "subscription", "recurring", "renewal", "auto-renewal", "auto-debit"],
    negative_keywords: ["emi", "nach", "loan", "installment"],
    default_billing_cycle: "monthly",
    priority: 10,
    is_active: true,
  },
  {
    module: "subscription",
    rule_key: "sub_ott_streaming",
    display_name: "OTT, Cloud & Software Subscriptions",
    keywords: [
      "netflix", "spotify", "prime", "prime video", "youtube", "hotstar", "jiohotstar",
      "apple", "icloud", "google one", "chatgpt", "openai", "adobe", "microsoft 365", "canva", "jiofiber", "airtel"
    ],
    negative_keywords: ["delivered", "order shipped"],
    default_billing_cycle: "monthly",
    priority: 20,
    is_active: true,
  },
];

export function classifyFinancialEvent(
  rawText: string,
  extracted: ExtractedEventData,
  knownMerchant: boolean,
  rules: OmniParserRule[] = DEFAULT_OMNI_RULES
): {
  module: TargetModule;
  confidence: number;
  matchedRuleKey?: string;
} {
  const lower = rawText.toLowerCase();
  const activeRules = rules.filter((r) => r.is_active).sort((a, b) => a.priority - b.priority);

  let bestModule: TargetModule = "other";
  let bestScore = 0;
  let matchedRuleKey: string | undefined;

  for (const rule of activeRules) {
    if (rule.negative_keywords?.some((neg) => lower.includes(neg.toLowerCase()))) {
      continue;
    }

    const hits = rule.keywords.filter((kw) => lower.includes(kw.toLowerCase())).length;
    if (hits === 0) continue;

    let score = 0.55 + Math.min(0.25, hits * 0.12);
    if (knownMerchant) score += 0.15;
    if (extracted.amount > 0) score += 0.05;

    if (score > bestScore) {
      bestScore = Math.min(0.99, Math.round(score * 1000) / 1000);
      bestModule = rule.module;
      matchedRuleKey = rule.rule_key;
    }
  }

  // Special bias: EMI keywords trump generic AutoPay if both hit
  if (
    extracted.transaction_type === "emi_debit" ||
    /\b(emi|nach|ecs|installment|instalment|bajaj|home credit|lazypay)\b/i.test(lower)
  ) {
    bestModule = "emi";
    bestScore = Math.max(bestScore, knownMerchant ? 0.92 : 0.84);
  }

  return {
    module: bestModule,
    confidence: Math.round(bestScore * 1000) / 1000,
    matchedRuleKey,
  };
}
