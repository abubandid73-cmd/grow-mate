package uz.growmate.app;

import android.Manifest;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * The web part's handle on notifications (src/services/notifier.ts): the session for the background
 * check, the language, the evening reminder, the permission, and which notification opened the app.
 */
@CapacitorPlugin(
    name = "Notifier",
    permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications") }
)
public class NotifierPlugin extends Plugin {

    /** The notification that started or resumed the app, until the web part takes it. */
    private JSObject opened = null;

    @Override
    public void load() {
        remember(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (remember(intent)) {
            notifyListeners("opened", opened, true);
            opened = null;
        }
    }

    private boolean remember(Intent intent) {
        if (intent == null || !intent.hasExtra(Notifications.EXTRA_SCREEN)) return false;
        JSObject e = new JSObject();
        e.put("screen", intent.getStringExtra(Notifications.EXTRA_SCREEN));
        if (intent.hasExtra(Notifications.EXTRA_THREAD)) e.put("thread", intent.getStringExtra(Notifications.EXTRA_THREAD));
        intent.removeExtra(Notifications.EXTRA_SCREEN);
        intent.removeExtra(Notifications.EXTRA_THREAD);
        opened = e;
        return true;
    }

    @PluginMethod
    public void takeOpened(PluginCall call) {
        JSObject e = opened != null ? opened : new JSObject();
        opened = null;
        call.resolve(e);
    }

    @PluginMethod
    public void setSession(PluginCall call) {
        String token = call.getString("token");
        String apiBase = call.getString("apiBase");
        if (token == null || apiBase == null) {
            call.reject("token and apiBase are needed");
            return;
        }
        SharedPreferences p = Notifications.prefs(getContext());
        SharedPreferences.Editor e = p.edit().putString("token", token).putString("apiBase", apiBase.replaceAll("/+$", ""));
        // Another account: start counting its notifications afresh.
        if (!token.equals(p.getString("token", null))) e.putLong("after", 0);
        e.apply();
        Notifications.startChecking(getContext());
        Notifications.checkNow(getContext());
        Notifications.scheduleReminder(getContext());
        call.resolve();
    }

    @PluginMethod
    public void clearSession(PluginCall call) {
        Notifications.prefs(getContext()).edit().remove("token").putLong("after", 0).putBoolean("reminderOn", false).apply();
        Notifications.stopChecking(getContext());
        Notifications.scheduleReminder(getContext());
        call.resolve();
    }

    @PluginMethod
    public void setLanguage(PluginCall call) {
        Notifications.prefs(getContext()).edit().putString("lang", call.getString("lang", "uz")).apply();
        call.resolve();
    }

    @PluginMethod
    public void checkNow(PluginCall call) {
        if (Notifications.prefs(getContext()).getString("token", null) != null) Notifications.checkNow(getContext());
        call.resolve();
    }

    @PluginMethod
    public void setReminder(PluginCall call) {
        String time = call.getString("time", "20:00");
        if (!time.matches("([01][0-9]|2[0-3]):[0-5][0-9]")) {
            call.reject("bad time");
            return;
        }
        Notifications.prefs(getContext()).edit()
            .putBoolean("reminderOn", Boolean.TRUE.equals(call.getBoolean("on", false)))
            .putString("reminderTime", time)
            .putString("title", call.getString("title", "Grow Mate"))
            .putString("body", call.getString("body", ""))
            .putString("plainBody", call.getString("plainBody", call.getString("body", "")))
            .putString("textDate", Notifications.today())
            .putString("skipDate", Boolean.TRUE.equals(call.getBoolean("skipToday", false)) ? Notifications.today() : "")
            .apply();
        Notifications.scheduleReminder(getContext());
        call.resolve();
    }

    @PluginMethod
    public void permission(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(r);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionAnswered");
            return;
        }
        permission(call);
    }

    @PermissionCallback
    private void permissionAnswered(PluginCall call) {
        permission(call);
    }
}
