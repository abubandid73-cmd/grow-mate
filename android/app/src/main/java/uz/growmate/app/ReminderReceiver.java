package uz.growmate.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * The evening reminder's alarm went off (shows it unless today's check-in is done, then sets tomorrow's),
 * or the phone restarted / the app was updated (alarms are lost then: set it again).
 */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (action == null) Notifications.showReminder(context);
        Notifications.scheduleReminder(context);
        if (action != null && Notifications.prefs(context).getString("token", null) != null) {
            Notifications.startChecking(context);
        }
    }
}
