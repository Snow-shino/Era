package com.era.today;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

final class DeviceCalendar {
    static final ExecutorService WORK=Executors.newSingleThreadExecutor();
    static boolean allowed(Context c) { return c.checkSelfPermission(Manifest.permission.READ_CALENDAR)==PackageManager.PERMISSION_GRANTED; }
    static boolean refresh(Context context) {
        TodayStore store=new TodayStore(context);
        if(!allowed(context)) { store.clearCalendar(); return false; }
        LocalDate day=LocalDate.now(); ZoneId zone=ZoneId.systemDefault();
        long from=day.atStartOfDay(zone).toInstant().toEpochMilli();
        long to=day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        Uri.Builder builder=Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(builder,from-86400000L); ContentUris.appendId(builder,to+86400000L);
        String[] projection={Instances.EVENT_ID,Instances.TITLE,Instances.BEGIN,Instances.END,
            Instances.ALL_DAY,Instances.AVAILABILITY,Instances.SELF_ATTENDEE_STATUS,Instances.STATUS};
        List<Planner.Block> events=new ArrayList<>();
        try(Cursor cursor=context.getContentResolver().query(builder.build(),projection,
                Instances.VISIBLE+"=1",null,Instances.BEGIN+" ASC")) {
            if(cursor==null) return false;
            while(cursor.moveToNext()) {
                if(cursor.getInt(5)==Events.AVAILABILITY_FREE ||
                    cursor.getInt(6)==Attendees.ATTENDEE_STATUS_DECLINED ||
                    cursor.getInt(7)==Events.STATUS_CANCELED) continue;
                String title=cursor.getString(1); if(title==null || title.trim().isEmpty()) title="Calendar event";
                long start=cursor.getLong(2),end=cursor.getLong(3);
                if(cursor.getInt(4)==1) {
                    // All-day calendar instances use UTC dates; they are informational.
                    LocalDate a=Instant.ofEpochMilli(start).atZone(ZoneOffset.UTC).toLocalDate();
                    LocalDate b=Instant.ofEpochMilli(end).atZone(ZoneOffset.UTC).toLocalDate();
                    if(!day.isBefore(a)&&day.isBefore(b)) events.add(new Planner.Block("cal:"+cursor.getLong(0)+":"+start,title+" (all day)",-1,-1,true,true,false));
                    continue;
                }
                if(end<=from || start>=to) continue;
                int a=start<=from?0:Planner.minute(Instant.ofEpochMilli(start).atZone(zone).toLocalTime());
                int b=end>=to?1440:Planner.minute(Instant.ofEpochMilli(end).atZone(zone).toLocalTime());
                if(b<=a) b=Math.min(1440,a+1);
                events.add(new Planner.Block("cal:"+cursor.getLong(0)+":"+start,title,a,b,true,true,false));
            }
        } catch(RuntimeException ex) { return false; }
        if(!day.equals(LocalDate.now())||!allowed(context)) return false;
        store.saveCalendar(day.toString(),events); return true;
    }
}
