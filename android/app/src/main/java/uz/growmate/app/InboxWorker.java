package uz.growmate.app;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

/**
 * The background check that replaces Google push: asks our server what arrived since the last check
 * (GET /api/inbox, server/push.ts) and shows each item as a notification in the app's language.
 * Runs every ~15 minutes with internet (Notifications.startChecking), and once when the app opens.
 */
public class InboxWorker extends Worker {

    public InboxWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        SharedPreferences p = Notifications.prefs(c);
        String token = p.getString("token", null);
        String apiBase = p.getString("apiBase", null);
        if (token == null || apiBase == null) return Result.success();
        long after = p.getLong("after", 0);
        String lang = p.getString("lang", "uz");
        HttpURLConnection conn = null;
        try {
            URL url = new URL(apiBase + "/api/inbox?after=" + after + "&lang=" + URLEncoder.encode(lang, "UTF-8"));
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(20_000);
            conn.setReadTimeout(20_000);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            int status = conn.getResponseCode();
            if (status == 401) {
                // Signed out elsewhere or the account was deleted: stop asking.
                p.edit().remove("token").apply();
                Notifications.stopChecking(c);
                return Result.success();
            }
            if (status != 200) return Result.retry();
            JSONObject body = new JSONObject(read(conn.getInputStream()));
            JSONArray items = body.optJSONArray("items");
            long newest = after;
            // The very first check after signing in only marks where to start: nothing old pops up.
            boolean show = after > 0;
            if (items != null) {
                for (int i = 0; i < items.length(); i++) {
                    JSONObject it = items.getJSONObject(i);
                    newest = Math.max(newest, it.optLong("at", 0));
                    if (show) {
                        Notifications.show(c, it.optString("id").hashCode(), it.optString("title"), it.optString("body"),
                            it.optString("screen", "home"), it.optString("thread", null));
                    }
                }
            }
            if (after == 0) newest = Math.max(newest, body.optLong("now", System.currentTimeMillis()));
            p.edit().putLong("after", newest).apply();
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String read(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toString("UTF-8");
    }
}
