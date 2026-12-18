package com.vilanow.myvila;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;

/** Notification channels. Panic alerts ring like an alarm; other incidents use the default sound. */
final class AlertChannels {
    static final String PANIC = "panic_alerts";
    static final String SECURITY = "security_alerts";

    private AlertChannels() {}

    static void create(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel panic = new NotificationChannel(PANIC, "Panic alerts", NotificationManager.IMPORTANCE_HIGH);
        panic.setDescription("A resident or guard has pressed the panic button");
        Uri alarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (alarm == null) alarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        panic.setSound(alarm, new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build());
        panic.enableVibration(true);
        panic.setVibrationPattern(new long[] {0, 400, 200, 400, 200, 800});
        panic.enableLights(true);
        panic.setLightColor(0xFFE5484D);
        panic.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);

        NotificationChannel security = new NotificationChannel(SECURITY, "Security incidents", NotificationManager.IMPORTANCE_HIGH);
        security.setDescription("Incidents reported in your estate");
        security.enableVibration(true);

        nm.createNotificationChannel(panic);
        nm.createNotificationChannel(security);
    }
}
