package com.vilanow.myvila;

import android.app.PendingIntent;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/** Shows security alert pushes; tapping one opens the matching page in the app. */
public class AlertMessagingService extends FirebaseMessagingService {
    static final String PREFS = "myvila_push";

    @Override
    public void onNewToken(String token) {
        // The site registers the token next time it runs (see NativeShare.registerPush).
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("token", token).apply();
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        Map<String, String> data = message.getData();
        String title = data.get("title");
        if (title == null || title.isEmpty()) return;
        boolean panic = "1".equals(data.get("panic"));
        String link = data.get("link");
        if (link == null || !link.startsWith("/") || link.startsWith("//")) link = "/app";

        AlertChannels.create(this);
        Intent open = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(MainActivity.EXTRA_LINK, link);
        int id = (data.get("notification_id") != null ? data.get("notification_id") : title).hashCode();
        PendingIntent tap = PendingIntent.getActivity(this, id, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder n = new NotificationCompat.Builder(this, panic ? AlertChannels.PANIC : AlertChannels.SECURITY)
            .setSmallIcon(R.drawable.ic_stat_alert)
            .setColor(panic ? 0xFFE5484D : 0xFFC9A227)
            .setContentTitle(title)
            .setContentText(data.get("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(data.get("body")))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(panic ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_MESSAGE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(tap);
        try {
            NotificationManagerCompat.from(this).notify(id, n.build());
        } catch (SecurityException ignored) {
            // Notifications not allowed on this device.
        }
    }
}
