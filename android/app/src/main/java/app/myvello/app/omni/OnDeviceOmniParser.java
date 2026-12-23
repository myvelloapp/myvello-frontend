package app.myvello.app.omni;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * On-Device Omni-Parser Engine (Android Native Java).
 * Extracts structured financial metadata locally inside RAM, applies Zero-OTP Shield,
 * classifies into Subscription vs EMI, and enforces a 5-minute deduplication window.
 * Raw notification text is NEVER persisted or sent to the server.
 */
public final class OnDeviceOmniParser {

    private static final String PREFS_NAME = "myvello_omni_capture_prefs";
    private static final String KEY_PENDING_EVENTS = "pending_events_json";
    private static final String KEY_DEDUP_LOG = "dedup_window_json";
    private static final long FIVE_MINUTES_MS = 5L * 60L * 1000L;

    private static final Pattern OTP_GUARD_PATTERN = Pattern.compile(
        "\\b(otp|one time password|verification code|cvv|mpin|upi pin|secret code|do not share|pre-approved|loan offer)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AMOUNT_PATTERN_1 = Pattern.compile(
        "(?:rs\\.?|inr|₹|\\$|usd|€|eur)\\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\\.[0-9]{1,2})?|[0-9]+(?:\\.[0-9]{1,2})?)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AMOUNT_PATTERN_2 = Pattern.compile(
        "(?:amount|paid|debited|billed|emi of|mandate of|charged|total)\\s*(?:rs\\.?|inr|₹|\\$)?\\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\\.[0-9]{1,2})?|[0-9]+(?:\\.[0-9]{1,2})?)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern EMI_KEYWORDS_PATTERN = Pattern.compile(
        "\\b(emi|nach|ecs|loan|installment|instalment|bajaj|home credit|slice|lazypay|simpl|tata capital|credit card emi)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern SUB_KEYWORDS_PATTERN = Pattern.compile(
        "\\b(autopay|auto-pay|mandate|si executed|standing instruction|subscription|recurring|renewal|auto-renewal|auto-debit|netflix|spotify|prime|youtube|hotstar|jiohotstar|icloud|apple|google one|chatgpt|openai|adobe|microsoft 365|canva|jiofiber|airtel)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern TENURE_PATTERN = Pattern.compile(
        "(\\d{1,3})\\s*(?:months?|mos|installments?|emis?)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Map<String, String[]> KNOWN_MERCHANTS = new LinkedHashMap<>();

    static {
        KNOWN_MERCHANTS.put("netflix", new String[]{"Netflix", "video-streaming"});
        KNOWN_MERCHANTS.put("spotify", new String[]{"Spotify", "music"});
        KNOWN_MERCHANTS.put("amazon prime", new String[]{"Amazon Prime", "shopping-membership"});
        KNOWN_MERCHANTS.put("prime video", new String[]{"Amazon Prime", "video-streaming"});
        KNOWN_MERCHANTS.put("youtube", new String[]{"YouTube Premium", "video-streaming"});
        KNOWN_MERCHANTS.put("hotstar", new String[]{"JioHotstar", "video-streaming"});
        KNOWN_MERCHANTS.put("icloud", new String[]{"Apple iCloud", "cloud-storage"});
        KNOWN_MERCHANTS.put("apple", new String[]{"Apple Services", "software"});
        KNOWN_MERCHANTS.put("google one", new String[]{"Google One", "cloud-storage"});
        KNOWN_MERCHANTS.put("chatgpt", new String[]{"ChatGPT Plus", "ai-tools"});
        KNOWN_MERCHANTS.put("openai", new String[]{"ChatGPT Plus", "ai-tools"});
        KNOWN_MERCHANTS.put("adobe", new String[]{"Adobe Creative Cloud", "software"});
        KNOWN_MERCHANTS.put("jiofiber", new String[]{"JioFiber", "internet"});
        KNOWN_MERCHANTS.put("airtel", new String[]{"Airtel", "internet"});
        KNOWN_MERCHANTS.put("bajaj", new String[]{"Bajaj Finserv", "other"});
        KNOWN_MERCHANTS.put("home credit", new String[]{"Home Credit", "other"});
        KNOWN_MERCHANTS.put("lazypay", new String[]{"LazyPay", "other"});
        KNOWN_MERCHANTS.put("slice", new String[]{"Slice", "other"});
        KNOWN_MERCHANTS.put("tata capital", new String[]{"Tata Capital", "other"});
    }

    private OnDeviceOmniParser() {}

    public static synchronized JSONObject processAndQueue(
        Context context,
        String packageName,
        String title,
        String bodyText,
        long timestampMs
    ) {
        try {
            String fullText = ((title != null ? title : "") + " " + (bodyText != null ? bodyText : "")).trim();
            if (fullText.isEmpty()) return null;

            // 1. Zero-OTP Shield
            if (OTP_GUARD_PATTERN.matcher(fullText).find()) {
                return null;
            }

            // 2. Classify module strictly (must match Subscription or EMI signals)
            boolean isEmi = EMI_KEYWORDS_PATTERN.matcher(fullText).find();
            boolean isSub = SUB_KEYWORDS_PATTERN.matcher(fullText).find();
            if (!isEmi && !isSub) {
                return null; // Ignore casual P2P transfers & non-recurring alerts
            }

            String suggestedModule = isEmi ? "emi" : "subscription";

            // 3. Extract Monetary Amount
            Double amount = extractAmount(fullText);
            if (amount == null || amount <= 0) {
                return null;
            }

            // 4. Extract Merchant & Category
            String lower = fullText.toLowerCase(Locale.ROOT);
            String merchantName = "Recurring Payment";
            String categorySlug = "other";
            boolean knownMerchant = false;

            for (Map.Entry<String, String[]> entry : KNOWN_MERCHANTS.entrySet()) {
                if (lower.contains(entry.getKey())) {
                    merchantName = entry.getValue()[0];
                    categorySlug = entry.getValue()[1];
                    knownMerchant = true;
                    break;
                }
            }

            if (!knownMerchant && title != null && !title.trim().isEmpty()) {
                String cleanTitle = title.replaceAll("[^A-Za-z0-9 &.]", " ").trim();
                if (cleanTitle.length() >= 2 && cleanTitle.length() <= 40) {
                    merchantName = cleanTitle;
                }
            }

            // 5. 5-Minute Window Deduplication across Bank SMS + UPI notifications
            if (isDuplicateWithinFiveMinutes(context, amount, merchantName, timestampMs)) {
                return null;
            }

            double confidence = knownMerchant ? 0.92 : 0.80;
            boolean isTrialTrap = amount <= 10.0 && (lower.contains("trial") || lower.contains("mandate") || lower.contains("autopay"));

            SimpleDateFormat dateFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
            isoFmt.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date eventDate = new Date(timestampMs);

            JSONObject extracted = new JSONObject();
            extracted.put("amount", amount);
            extracted.put("currency", fullText.contains("$") || lower.contains("usd") ? "USD" : "INR");
            extracted.put("merchant_name", merchantName);
            extracted.put("transaction_date", dateFmt.format(eventDate));
            extracted.put("transaction_type", isEmi ? "emi_debit" : "autopay_mandate");
            extracted.put("billing_cycle", lower.contains("year") || lower.contains("annual") ? "yearly" : "monthly");
            extracted.put("category_slug", categorySlug);
            extracted.put("is_trial_trap", isTrialTrap);

            if (isEmi) {
                Matcher tm = TENURE_PATTERN.matcher(fullText);
                if (tm.find()) {
                    int tenure = Integer.parseInt(tm.group(1));
                    if (tenure >= 2 && tenure <= 360) {
                        JSONObject emiHint = new JSONObject();
                        emiHint.put("tenure_months", tenure);
                        emiHint.put("lender", merchantName);
                        extracted.put("emi_hint", emiHint);
                    }
                }
            }

            JSONObject eventJson = new JSONObject();
            eventJson.put("source", "android_notification");
            eventJson.put("source_app", packageName);
            eventJson.put("suggested_module", suggestedModule);
            eventJson.put("confidence_score", confidence);
            eventJson.put("detected_at", isoFmt.format(eventDate));
            eventJson.put("extracted_data", extracted);

            enqueueEvent(context, eventJson);
            return eventJson;
        } catch (Exception e) {
            return null;
        }
    }

    private static Double extractAmount(String text) {
        Matcher m1 = AMOUNT_PATTERN_1.matcher(text);
        if (m1.find() && m1.group(1) != null) {
            try {
                return Double.parseDouble(m1.group(1).replace(",", ""));
            } catch (NumberFormatException ignored) {}
        }
        Matcher m2 = AMOUNT_PATTERN_2.matcher(text);
        if (m2.find() && m2.group(1) != null) {
            try {
                return Double.parseDouble(m2.group(1).replace(",", ""));
            } catch (NumberFormatException ignored) {}
        }
        return null;
    }

    private static boolean isDuplicateWithinFiveMinutes(Context context, double amount, String merchant, long timestampMs) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONArray log = new JSONArray(prefs.getString(KEY_DEDUP_LOG, "[]"));
            JSONArray fresh = new JSONArray();
            String normMerchant = merchant.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
            boolean duplicate = false;

            for (int i = 0; i < log.length(); i++) {
                JSONObject item = log.getJSONObject(i);
                long ts = item.optLong("ts", 0L);
                if (Math.abs(timestampMs - ts) <= FIVE_MINUTES_MS) {
                    fresh.put(item);
                    double prevAmt = item.optDouble("amt", -1);
                    String prevMerch = item.optString("m", "");
                    if (Math.abs(prevAmt - amount) <= 0.01 &&
                        (prevMerch.equals(normMerchant) || prevMerch.contains(normMerchant) || normMerchant.contains(prevMerch) || normMerchant.equals("recurringpayment"))) {
                        duplicate = true;
                    }
                }
            }

            if (!duplicate) {
                JSONObject entry = new JSONObject();
                entry.put("amt", amount);
                entry.put("m", normMerchant);
                entry.put("ts", timestampMs);
                fresh.put(entry);
            }

            prefs.edit().putString(KEY_DEDUP_LOG, fresh.toString()).apply();
            return duplicate;
        } catch (Exception e) {
            return false;
        }
    }

    private static void enqueueEvent(Context context, JSONObject eventJson) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONArray queue = new JSONArray(prefs.getString(KEY_PENDING_EVENTS, "[]"));
            queue.put(eventJson);
            prefs.edit().putString(KEY_PENDING_EVENTS, queue.toString()).apply();
        } catch (Exception ignored) {}
    }

    public static synchronized JSONArray getPendingEvents(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            return new JSONArray(prefs.getString(KEY_PENDING_EVENTS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static synchronized void clearEventsCount(Context context, int count) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONArray queue = new JSONArray(prefs.getString(KEY_PENDING_EVENTS, "[]"));
            JSONArray remaining = new JSONArray();
            for (int i = count; i < queue.length(); i++) {
                remaining.put(queue.get(i));
            }
            prefs.edit().putString(KEY_PENDING_EVENTS, remaining.toString()).apply();
        } catch (Exception ignored) {}
    }
}
