package app.myvello.app.omni;

import android.content.ComponentName;
import android.content.Intent;
import android.provider.Settings;
import android.text.TextUtils;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.lang.ref.WeakReference;

@CapacitorPlugin(name = "OmniCapture")
public class OmniCapturePlugin extends Plugin {

    private static WeakReference<OmniCapturePlugin> activeInstance = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    public static void emitLiveEvent(JSONObject eventJson) {
        OmniCapturePlugin plugin = activeInstance.get();
        if (plugin != null && eventJson != null) {
            try {
                JSObject jsObj = JSObject.fromJSONObject(eventJson);
                plugin.notifyListeners("onFinancialEventDetected", jsObj);
            } catch (Exception ignored) {}
        }
    }

    @PluginMethod
    public void isPermissionGranted(PluginCall call) {
        boolean granted = isNotificationServiceEnabled();
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void openPermissionSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Unable to open notification listener settings", e);
        }
    }

    @PluginMethod
    public void getPendingEvents(PluginCall call) {
        try {
            JSONArray raw = OnDeviceOmniParser.getPendingEvents(getContext());
            JSArray jsArray = new JSArray(raw.toString());
            JSObject res = new JSObject();
            res.put("events", jsArray);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to read pending events", e);
        }
    }

    @PluginMethod
    public void clearSyncedEvents(PluginCall call) {
        int count = call.getInt("count", 0);
        if (count > 0) {
            OnDeviceOmniParser.clearEventsCount(getContext(), count);
        }
        JSObject res = new JSObject();
        res.put("cleared", true);
        call.resolve(res);
    }

    private boolean isNotificationServiceEnabled() {
        String pkgName = getContext().getPackageName();
        final String flat = Settings.Secure.getString(
            getContext().getContentResolver(),
            "enabled_notification_listeners"
        );
        if (!TextUtils.isEmpty(flat)) {
            final String[] names = flat.split(":");
            for (String name : names) {
                final ComponentName cn = ComponentName.unflattenFromString(name);
                if (cn != null && TextUtils.equals(pkgName, cn.getPackageName())) {
                    return true;
                }
            }
        }
        return false;
    }
}
