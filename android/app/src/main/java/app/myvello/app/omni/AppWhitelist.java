package app.myvello.app.omni;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/**
 * Privacy Safeguard: Strict package whitelist for Android Notification Listener.
 * Only UPI/Payment apps, major Indian Banks, and default SMS apps are permitted.
 * All messaging, email, and social media apps are ignored at the OS boundary.
 */
public final class AppWhitelist {

    private static final Set<String> ALLOWED_PACKAGES;

    static {
        Set<String> pkgs = new HashSet<>();
        // UPI & Payment Wallets
        pkgs.add("com.google.android.apps.nbu.paisa.user"); // Google Pay
        pkgs.add("com.phonepe.app");                        // PhonePe
        pkgs.add("com.phonepe.app.business");               // PhonePe Business
        pkgs.add("net.one97.paytm");                        // Paytm
        pkgs.add("com.dreamplug.androidapp");               // CRED
        pkgs.add("in.org.npci.upiapp");                     // BHIM UPI
        pkgs.add("in.amazon.mShop.android.shopping");       // Amazon Pay
        pkgs.add("com.mobikwik_new");                       // MobiKwik
        pkgs.add("com.freecharge.android");                 // Freecharge

        // Major Indian Banks
        pkgs.add("com.snapwork.hdfc");                      // HDFC Bank
        pkgs.add("com.sbi.lotusintouch");                   // SBI YONO
        pkgs.add("com.sbi.SBIFreedomPlus");                 // SBI YONO Lite
        pkgs.add("com.csam.icici.bank.imobile");            // ICICI iMobile
        pkgs.add("com.axis.mobile");                        // Axis Mobile
        pkgs.add("com.msf.kbank.mobile");                   // Kotak Mobile Banking
        pkgs.add("com.canarabank.mobility");                // Canara ai1
        pkgs.add("com.idfcfirstbank.optimus");              // IDFC First Bank
        pkgs.add("com.yesbank");                            // YES Bank
        pkgs.add("com.fss.indus");                          // IndusInd Bank

        // Default SMS Apps (avoids invasive READ_SMS permission while capturing Bank/NBFC SMS notifications)
        pkgs.add("com.google.android.apps.messaging");      // Google Messages
        pkgs.add("com.samsung.android.messaging");          // Samsung Messages
        pkgs.add("com.android.mms");                        // AOSP SMS
        pkgs.add("com.oneplus.mms");                        // OnePlus Messages
        pkgs.add("com.miui.mms");                           // Xiaomi Messages

        ALLOWED_PACKAGES = Collections.unmodifiableSet(pkgs);
    }

    private AppWhitelist() {}

    public static boolean isAllowed(String packageName) {
        if (packageName == null) return false;
        return ALLOWED_PACKAGES.contains(packageName);
    }
}
