package app.myvello.app.omni;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONObject;

/**
 * Captures notifications strictly from whitelisted UPI/Bank/SMS apps,
 * extracts structured Subscription or EMI metadata on-device, and notifies Capacitor if active.
 */
public class FinancialNotificationListenerService extends NotificationListenerService {

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;

        String packageName = sbn.getPackageName();
        if (!AppWhitelist.isAllowed(packageName)) {
            return;
        }

        Notification notification = sbn.getNotification();
        if (notification == null || notification.extras == null) return;

        Bundle extras = notification.extras;
        CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence bigTextCs = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence textCs = extras.getCharSequence(Notification.EXTRA_TEXT);

        String title = titleCs != null ? titleCs.toString() : "";
        String body = bigTextCs != null && bigTextCs.length() > 0
            ? bigTextCs.toString()
            : (textCs != null ? textCs.toString() : "");

        JSONObject structuredEvent = OnDeviceOmniParser.processAndQueue(
            getApplicationContext(),
            packageName,
            title,
            body,
            sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis()
        );

        if (structuredEvent != null) {
            OmniCapturePlugin.emitLiveEvent(structuredEvent);
        }
    }
}
