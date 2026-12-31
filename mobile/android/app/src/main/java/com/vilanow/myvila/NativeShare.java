package com.vilanow.myvila;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONObject;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.util.Arrays;
import java.util.List;

/**
 * Exposed to the website as window.MyVilaNative. Android's WebView has no Web Share API and
 * ignores downloads, so the site hands text and files here and they open in the share sheet.
 * Only pages from the MyVila site may use it.
 */
public class NativeShare {
    private static final String ALLOWED_HOST = "myvila.vilanow.com";
    private static final int MAX_BYTES = 20 * 1024 * 1024;
    private static final List<String> ALLOWED_MIME = Arrays.asList(
        "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain", "text/html",
        "application/pdf", "audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg"
    );

    private final Activity activity;
    private final WebView webView;

    NativeShare(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    /** Runs the action on the UI thread, only if the page currently shown is the MyVila site. */
    private void onTrustedPage(Runnable action) {
        activity.runOnUiThread(() -> {
            String url = webView.getUrl();
            Uri uri = url == null ? null : Uri.parse(url);
            if (uri != null && "https".equals(uri.getScheme()) && ALLOWED_HOST.equals(uri.getHost())) {
                action.run();
            }
        });
    }

    @JavascriptInterface
    public void shareText(String title, String text) {
        if (text == null || text.length() > 20000) return;
        onTrustedPage(() -> {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            if (title != null && !title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
            activity.startActivity(Intent.createChooser(send, title == null || title.isEmpty() ? "Share" : title));
        });
    }

    @JavascriptInterface
    public void shareFile(String base64, String filename, String mime, String title, String text) {
        String type = mime == null ? "" : mime.split(";")[0].trim().toLowerCase();
        if (base64 == null || !ALLOWED_MIME.contains(type)) return;
        final byte[] bytes;
        try {
            bytes = Base64.decode(base64, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            return;
        }
        if (bytes.length == 0 || bytes.length > MAX_BYTES) return;
        String safe = filename == null ? "" : filename.replaceAll("[^A-Za-z0-9._ -]", "_").trim();
        if (safe.isEmpty() || safe.startsWith(".")) safe = "myvila-file";
        if (safe.length() > 80) safe = safe.substring(safe.length() - 80);
        final String name = safe;
        onTrustedPage(() -> {
            try {
                File dir = new File(activity.getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) return;
                File file = new File(dir, name);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(bytes);
                }
                Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", file);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(type);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
                if (title != null && !title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.startActivity(Intent.createChooser(send, "Save or share " + name));
            } catch (Exception ignored) {
                // A failed share must never crash the app.
            }
        });
    }

    /**
     * Asks for notification permission (Android 13+) and hands this device's push token to the
     * site through a "myvila-push-token" event. Does nothing when Firebase is not configured.
     */
    @JavascriptInterface
    public void registerPush() {
        onTrustedPage(() -> {
            if (FirebaseApp.getApps(activity).isEmpty()) return;
            if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(activity,
                    Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(activity,
                    new String[] {Manifest.permission.POST_NOTIFICATIONS}, 7101);
            }
            FirebaseMessaging.getInstance().getToken().addOnSuccessListener(token -> {
                if (token == null) return;
                activity.getSharedPreferences(AlertMessagingService.PREFS, Activity.MODE_PRIVATE)
                    .edit().putString("token", token).apply();
                activity.runOnUiThread(() -> webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('myvila-push-token',{detail:{token:"
                        + JSONObject.quote(token) + "}}))", null));
            });
        });
    }

    /** Whether this device can show alert notifications right now. */
    @JavascriptInterface
    public boolean notificationsEnabled() {
        return androidx.core.app.NotificationManagerCompat.from(activity).areNotificationsEnabled();
    }
}
