package uz.growmate.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Downloads the newest APK from our own site and opens Android's install screen
 * (src/services/appUpdate.ts). The address is fixed here and the file must be a newer Grow Mate,
 * so the page cannot make the app install anything else; Android itself checks the signing key.
 *
 * Only builds for the site hold REQUEST_INSTALL_PACKAGES (src/site/AndroidManifest.xml). Without
 * it, as in a Google Play build, `update` answers "unavailable".
 *
 * `update` resolves with { status }:
 *   opened      - the install screen is open
 *   ready       - downloaded, but the app was left meanwhile; call again to open the screen
 *   denied      - the person did not allow installing from this app
 *   unavailable - this build or phone cannot do it
 * and rejects when the download fails. Event `progress`: { percent }.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final String APK_URL = "https://growmate.website/GrowMate.apk";
    private static final long MAX_BYTES = 100L * 1024 * 1024;

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile boolean onScreen = true;
    private volatile boolean busy = false;

    @Override
    public void load() {
        // After an update the old download is of no use.
        worker.execute(() -> {
            if (!isNewerGrowMate(apkFile(), 0)) apkFile().delete();
        });
    }

    @Override
    protected void handleOnResume() {
        onScreen = true;
    }

    @Override
    protected void handleOnPause() {
        onScreen = false;
    }

    @Override
    protected void handleOnDestroy() {
        worker.shutdownNow();
    }

    @PluginMethod
    public void update(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N || !mayAskToInstall()) {
            finish(call, "unavailable");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent settings = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            try {
                startActivityForResult(call, settings, "afterPermission");
            } catch (RuntimeException e) {
                finish(call, "unavailable");
            }
            return;
        }
        download(call);
    }

    @ActivityCallback
    private void afterPermission(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()
        ) finish(call, "denied");
        else download(call);
    }

    private void download(PluginCall call) {
        if (busy) {
            call.reject("BUSY");
            return;
        }
        busy = true;
        int build = call.getInt("build", 0);
        worker.execute(() -> {
            try {
                File apk = apkFile();
                if (!isNewerGrowMate(apk, build)) {
                    fetch(apk);
                    if (!isNewerGrowMate(apk, build)) {
                        apk.delete();
                        throw new IOException("not a newer Grow Mate");
                    }
                }
                // Android ignores screens opened by an app that is not in front.
                if (!onScreen) {
                    finish(call, "ready");
                    return;
                }
                getActivity().runOnUiThread(() -> openInstaller(call, apk));
            } catch (IOException | RuntimeException e) {
                call.reject("DOWNLOAD_FAILED", e);
            } finally {
                busy = false;
            }
        });
    }

    private void openInstaller(PluginCall call, File apk) {
        Context context = getContext();
        try {
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(install);
            finish(call, "opened");
        } catch (RuntimeException e) {
            finish(call, "unavailable");
        }
    }

    private void fetch(File target) throws IOException {
        File part = new File(target.getPath() + ".part");
        HttpURLConnection http = (HttpURLConnection) new URL(APK_URL).openConnection();
        http.setConnectTimeout(15_000);
        http.setReadTimeout(30_000);
        http.setUseCaches(false);
        // Without this, Android may unzip on the way and hide the real length.
        http.setRequestProperty("Accept-Encoding", "identity");
        try {
            if (http.getResponseCode() != 200) throw new IOException("HTTP " + http.getResponseCode());
            long total = http.getContentLengthLong();
            long done = 0;
            int shown = -1;
            try (InputStream in = http.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] buffer = new byte[64 * 1024];
                int n;
                while ((n = in.read(buffer)) != -1) {
                    out.write(buffer, 0, n);
                    done += n;
                    if (done > MAX_BYTES) throw new IOException("too large");
                    int percent = total > 0 ? (int) (done * 100 / total) : 0;
                    if (percent != shown) {
                        shown = percent;
                        notifyListeners("progress", new JSObject().put("percent", percent));
                    }
                }
            }
            if (total > 0 && done != total) throw new IOException("cut short");
            target.delete();
            if (!part.renameTo(target)) throw new IOException("cannot save");
        } finally {
            http.disconnect();
            part.delete();
        }
    }

    private File apkFile() {
        return new File(getContext().getCacheDir(), "GrowMate-update.apk");
    }

    /** The file is a complete APK of this app, newer than the installed one and at least `build`. */
    @SuppressWarnings("deprecation")
    private boolean isNewerGrowMate(File apk, int build) {
        if (!apk.exists()) return false;
        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo file = pm.getPackageArchiveInfo(apk.getPath(), 0);
            PackageInfo mine = pm.getPackageInfo(getContext().getPackageName(), 0);
            return (
                file != null &&
                mine.packageName.equals(file.packageName) &&
                file.versionCode > mine.versionCode &&
                file.versionCode >= build
            );
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private boolean mayAskToInstall() {
        try {
            String[] asked = getContext()
                .getPackageManager()
                .getPackageInfo(getContext().getPackageName(), PackageManager.GET_PERMISSIONS)
                .requestedPermissions;
            return asked != null && Arrays.asList(asked).contains(Manifest.permission.REQUEST_INSTALL_PACKAGES);
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private void finish(PluginCall call, String status) {
        call.resolve(new JSObject().put("status", status));
    }
}
