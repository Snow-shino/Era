package com.era.today;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import java.time.*;

/** Three daily reminders. All are off until turned on in Routines. Nothing leaves the phone. */
public final class Reminders extends BroadcastReceiver {
    private static final String RING="com.era.today.REMIND",CHANNEL="era_reminders";
    enum Kind {
        MORNING("Morning activation","Ten minutes in. Tick it off in Era as you go.",420,63),
        WORKOUT("Time for your workout","Today's session is ready in Era. Short on time? The 25-minute version counts.",1080,63),
        EVENING("Log your day","Steps, water, food and creatine, then bed.",1260,127);
        final String title,text;final int minute,days;
        Kind(String title,String text,int minute,int days){this.title=title;this.text=text;this.minute=minute;this.days=days;}
    }
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("era_reminders",Context.MODE_PRIVATE);}
    static boolean on(Context c,Kind k){return prefs(c).getBoolean(k.name()+"_on",false);}
    static int minute(Context c,Kind k){int m=prefs(c).getInt(k.name()+"_at",k.minute);return m<0||m>1439?k.minute:m;}
    static void set(Context c,Kind k,boolean on,int minute) {
        prefs(c).edit().putBoolean(k.name()+"_on",on).putInt(k.name()+"_at",minute).apply();schedule(c,k);
    }
    static boolean allowed(Context c) {
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) return false;
        return c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
    private static PendingIntent ring(Context c,Kind k) {
        return PendingIntent.getBroadcast(c,k.ordinal(),new Intent(c,Reminders.class).setAction(RING+"."+k.name()),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void schedule(Context c,Kind k) {
        AlarmManager alarms=c.getSystemService(AlarmManager.class);PendingIntent p=ring(c,k);
        alarms.cancel(p);
        // Inexact on purpose: it needs no special alarm permission and may ring a few minutes late.
        if(on(c,k)) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,ReminderTime.next(ZonedDateTime.now(),minute(c,k),k.days).toInstant().toEpochMilli(),p);
    }
    static void scheduleAll(Context c){for(Kind k:Kind.values())schedule(c,k);}
    @Override public void onReceive(Context c,Intent i) {
        String action=i==null?null:i.getAction();if(action==null)return;
        for(Kind k:Kind.values()) if(action.equals(RING+"."+k.name())) {if(on(c,k)){show(c,k);schedule(c,k);}return;}
        // Restart, app update, clock or time zone change: alarms are set again.
        if(action.equals(Intent.ACTION_BOOT_COMPLETED)||action.equals(Intent.ACTION_MY_PACKAGE_REPLACED)||action.equals(Intent.ACTION_TIME_CHANGED)||action.equals(Intent.ACTION_TIMEZONE_CHANGED)) scheduleAll(c);
    }
    private static void show(Context c,Kind k) {
        if(!allowed(c)) return;
        NotificationManager m=c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(CHANNEL,"Daily reminders",NotificationManager.IMPORTANCE_DEFAULT));
        Intent open=new Intent(c,MainActivity.class).setAction("com.era.today.OPEN.ERA").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap=PendingIntent.getActivity(c,100,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        m.notify(200+k.ordinal(),new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.reminder).setColor(0xffff8538).setContentTitle(k.title).setContentText(k.text)
            .setStyle(new Notification.BigTextStyle().bigText(k.text)).setContentIntent(tap).setAutoCancel(true).build());
    }
}
