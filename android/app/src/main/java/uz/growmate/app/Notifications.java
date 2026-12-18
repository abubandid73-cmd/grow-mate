package uz.growmate.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Everything about notifications that runs without the app's web part: the saved session for the
 * background check (InboxWorker), showing notifications, and the evening reminder alarm (ReminderReceiver).
 */
final class Notifications {
    static final String PREFS = "growmate_notifier";
    static final String CHANNEL = "default";
    static final String EXTRA_SCREEN = "gm_screen";
    static final String EXTRA_THREAD = "gm_thread";
    private static final String WORK_PERIODIC = "inbox";
    private static final String WORK_NOW = "inbox-now";
    private static final int REMINDER_ID = 7001;

    private Notifications() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Grow Mate", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Sherik so‘rovlari, check-in va xabarlar");
        nm.createNotificationChannel(ch);
    }

    /** Shows one notification; tapping it opens the app on `screen` (and `thread`, a chat). */
    static void show(Context c, int id, String title, String body, String screen, String thread) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return;
        ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA_SCREEN, screen == null ? "home" : screen);
        if (thread != null && !thread.isEmpty()) open.putExtra(EXTRA_THREAD, thread);
        PendingIntent tap = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setColor(ContextCompat.getColor(c, R.color.notification_accent))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(tap);
        try {
            NotificationManagerCompat.from(c).notify(id, b.build());
        } catch (SecurityException ignored) {
            // permission withdrawn meanwhile
        }
    }

    // --- The background check ---

    static Constraints online() {
        return new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
    }

    /** Every 15 minutes (Android's shortest; it may wait longer while the phone sleeps). */
    static void startChecking(Context c) {
        PeriodicWorkRequest work = new PeriodicWorkRequest.Builder(InboxWorker.class, 15, TimeUnit.MINUTES)
            .setConstraints(online())
            .build();
        WorkManager.getInstance(c).enqueueUniquePeriodicWork(WORK_PERIODIC, ExistingPeriodicWorkPolicy.KEEP, work);
    }

    static void checkNow(Context c) {
        OneTimeWorkRequest work = new OneTimeWorkRequest.Builder(InboxWorker.class).setConstraints(online()).build();
        WorkManager.getInstance(c).enqueueUniqueWork(WORK_NOW, ExistingWorkPolicy.REPLACE, work);
    }

    static void stopChecking(Context c) {
        WorkManager.getInstance(c).cancelUniqueWork(WORK_PERIODIC);
        WorkManager.getInstance(c).cancelUniqueWork(WORK_NOW);
    }

    // --- The evening reminder ---

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private static PendingIntent reminderIntent(Context c) {
        Intent i = new Intent(c, ReminderReceiver.class);
        return PendingIntent.getBroadcast(c, REMINDER_ID, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Sets the alarm for the next reminder time (today if still ahead and not skipped, else tomorrow). */
    static void scheduleReminder(Context c) {
        SharedPreferences p = prefs(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = reminderIntent(c);
        am.cancel(pi);
        if (!p.getBoolean("reminderOn", false) || p.getString("token", null) == null) return;
        String[] hm = p.getString("reminderTime", "20:00").split(":");
        Calendar at = Calendar.getInstance();
        at.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hm[0]));
        at.set(Calendar.MINUTE, Integer.parseInt(hm[1]));
        at.set(Calendar.SECOND, 0);
        at.set(Calendar.MILLISECOND, 0);
        boolean skipToday = today().equals(p.getString("skipDate", ""));
        if (at.getTimeInMillis() <= System.currentTimeMillis() || skipToday) at.add(Calendar.DAY_OF_YEAR, 1);
        // Not exact (that needs a special permission), but allowed while the phone sleeps: a few minutes late at most.
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pi);
    }

    static void showReminder(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("reminderOn", false) || p.getString("token", null) == null) return;
        if (today().equals(p.getString("skipDate", ""))) return;
        // The partner's name is only right on the day the app wrote it.
        String body = today().equals(p.getString("textDate", "")) ? p.getString("body", "") : p.getString("plainBody", "");
        show(c, REMINDER_ID, p.getString("title", "Grow Mate"), body, "checkin", null);
    }
}
