import { classifyFinancialEvent, DEFAULT_OMNI_RULES } from "./classifier";
import { buildClientFingerprint, LocalDedupWindow } from "./deduplicator";
import { normalizeOnDevice } from "./normalizer";
import type { CollectorInput, OmniParserRule, ParsedFinancialEvent } from "./types";

export * from "./types";
export * from "./normalizer";
export * from "./classifier";
export * from "./deduplicator";
export * from "./emiScanDraft";
export * from "./subscriptionScanDraft";

export class OmniParserEngine {
  private dedupWindow = new LocalDedupWindow();
  private rules: OmniParserRule[];

  constructor(rules: OmniParserRule[] = DEFAULT_OMNI_RULES) {
    this.rules = rules;
  }

  public setRules(rules: OmniParserRule[]) {
    if (rules && rules.length > 0) {
      this.rules = rules;
    }
  }

  /**
   * Run privacy-first on-device normalization, rule classification, and 5-min deduplication.
   * Only returns structured financial metadata (never raw text).
   */
  public parse(input: CollectorInput, skipLocalDedup = false): ParsedFinancialEvent {
    const timestamp = input.timestamp ? new Date(input.timestamp) : new Date();
    const title = input.title || "";
    const text = input.text || "";

    const norm = normalizeOnDevice(title, text, timestamp);
    if (!norm.extracted) {
      return {
        accepted: false,
        reject_reason: norm.rejectReason || "unparseable",
        source: input.source,
        source_app: input.source_app || null,
        suggested_module: "other",
        confidence_score: 0,
        detected_at: timestamp.toISOString(),
        fingerprint: "",
      };
    }

    const classification = classifyFinancialEvent(
      `${title} ${text}`,
      norm.extracted,
      norm.knownMerchant,
      this.rules
    );

    // Reject generic one-off UPI P2P/merchant debits that have no recurring/EMI/subscription signals
    if (classification.module === "other" || classification.confidence < 0.5) {
      return {
        accepted: false,
        reject_reason: "no_recurring_or_emi_signal",
        source: input.source,
        source_app: input.source_app || null,
        suggested_module: "other",
        confidence_score: classification.confidence,
        detected_at: timestamp.toISOString(),
        fingerprint: "",
      };
    }

    if (
      !skipLocalDedup &&
      this.dedupWindow.isDuplicate(norm.extracted.amount, norm.extracted.merchant_name, timestamp)
    ) {
      return {
        accepted: false,
        reject_reason: "duplicate_within_5m_window",
        source: input.source,
        source_app: input.source_app || null,
        suggested_module: classification.module,
        confidence_score: classification.confidence,
        detected_at: timestamp.toISOString(),
        fingerprint: buildClientFingerprint(
          norm.extracted.amount,
          norm.extracted.merchant_name,
          timestamp
        ),
      };
    }

    return {
      accepted: true,
      source: input.source,
      source_app: input.source_app || null,
      suggested_module: classification.module,
      confidence_score: classification.confidence,
      detected_at: timestamp.toISOString(),
      fingerprint: buildClientFingerprint(
        norm.extracted.amount,
        norm.extracted.merchant_name,
        timestamp
      ),
      extracted_data: norm.extracted,
    };
  }
}

export const omniParser = new OmniParserEngine();
