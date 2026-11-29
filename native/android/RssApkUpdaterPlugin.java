package com.riyaz.rssliquidflowpro;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "RssApkUpdater")
public class RssApkUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void getInstalledVersion(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            JSObject result = new JSObject();
            result.put("versionCode", code);
            result.put("versionName", info.versionName == null ? "" : info.versionName);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read installed app version", error);
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url");
        String expectedSha256 = call.getString("sha256");
        if (url == null || !url.startsWith("https://") || expectedSha256 == null ||
            !expectedSha256.matches("(?i)^[a-f0-9]{64}$")) {
            call.reject("Invalid secure update URL or SHA-256 checksum");
            return;
        }
        executor.execute(() -> {
            File apk = null;
            try {
                URL source = new URL(url);
                String host = source.getHost().toLowerCase(Locale.ROOT);
                if (!(host.equals("github.com") || host.endsWith(".githubusercontent.com"))) {
                    throw new SecurityException("Update must be downloaded from the configured RSS GitHub release host");
                }
                HttpURLConnection connection = (HttpURLConnection) source.openConnection();
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(60000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "RSS-Liquid-Flow-Pro-Updater");
                connection.connect();
                if (connection.getResponseCode() < 200 || connection.getResponseCode() >= 300) {
                    throw new IllegalStateException("Update server returned HTTP " + connection.getResponseCode());
                }
                apk = new File(getContext().getCacheDir(), "rss-liquid-flow-pro-update.apk");
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[64 * 1024];
                    int read;
                    long total = 0;
                    while ((read = input.read(buffer)) != -1) {
                        total += read;
                        if (total > 250L * 1024L * 1024L) throw new IllegalStateException("APK exceeds the 250 MB safety limit");
                        digest.update(buffer, 0, read);
                        output.write(buffer, 0, read);
                    }
                    output.getFD().sync();
                } finally {
                    connection.disconnect();
                }
                StringBuilder actual = new StringBuilder();
                for (byte value : digest.digest()) actual.append(String.format(Locale.ROOT, "%02x", value));
                if (!actual.toString().equalsIgnoreCase(expectedSha256)) {
                    apk.delete();
                    throw new SecurityException("Downloaded APK checksum does not match the signed update manifest");
                }

                if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
                    Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName()));
                    settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(settings);
                    JSObject result = new JSObject();
                    result.put("status", "permission-required");
                    call.resolve(result);
                    return;
                }

                Uri contentUri = FileProvider.getUriForFile(getContext(),
                    getContext().getPackageName() + ".rssupdater.fileprovider", apk);
                Intent install = new Intent(Intent.ACTION_VIEW);
                install.setDataAndType(contentUri, "application/vnd.android.package-archive");
                install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(install);
                JSObject result = new JSObject();
                result.put("status", "installer-opened");
                call.resolve(result);
            } catch (Exception error) {
                if (apk != null && apk.exists()) apk.delete();
                call.reject("RSS update failed: " + error.getMessage(), error);
            }
        });
    }
}
