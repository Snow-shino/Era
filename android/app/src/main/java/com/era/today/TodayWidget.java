package com.era.today;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

public final class TodayWidget extends AppWidgetProvider {
    private static final String MARK="com.era.today.MARK", RESET="com.era.today.RESET";
    static void updateAll(Context c) {
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        for(int id:manager.getAppWidgetIds(new ComponentName(c,TodayWidget.class))) render(c,manager,id);
    }
    private static PendingIntent open(Context c,String mode) {
        Intent i=new Intent(c,MainActivity.class).setAction("com.era.today.OPEN."+mode)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent action(Context c,String action,String id,boolean done) {
        String day=TodayStore.today();
        Intent i=new Intent(c,TodayWidget.class).setAction(action)
            .setData(Uri.parse("era://today/"+day+"/"+Uri.encode(id)+"/"+done))
            .putExtra("day",day).putExtra("id",id).putExtra("done",done);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void render(Context c,AppWidgetManager manager,int id) {
        TodayStore store=new TodayStore(c);
        if(!DeviceCalendar.allowed(c)) store.clearCalendar();
        List<Planner.Block> blocks=store.plan();
        int now=Planner.minute(LocalTime.now());
        Planner.Block focus=Planner.focus(blocks,now);
        int total=0,checked=0,later=0;
        for(Planner.Block b:blocks) if(!b.calendar) { total++; if(b.done) checked++; if(b.unscheduled()) later++; }
        Bundle options=manager.getAppWidgetOptions(id);
        int height=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,330);
        RemoteViews views=new RemoteViews(c.getPackageName(),R.layout.today_widget);
        views.setTextViewText(R.id.header,LocalDate.now().format(DateTimeFormatter.ofPattern("EEE, MMM d")));
        String sync=DeviceCalendar.allowed(c)? (store.calendarFetched()>0 && System.currentTimeMillis()-store.calendarFetched()<45*60000L?"":" · Calendar needs refresh"):" · Calendar off";
        views.setTextViewText(R.id.progress,checked+"/"+total+" done"+(later>0?" · "+later+" later":"")+sync);
        views.setProgressBar(R.id.progress_bar,Math.max(total,1),checked,false);
        views.setTextViewText(R.id.focus_label,focus==null?"TODAY":focus.start>now?"UP NEXT":focus.fixed?"RIGHT NOW":"CURRENT FOCUS");
        String label=focus==null?(total==0?"Set up your routines":later>0?"Review tasks for later":"You're all set for today"):focus.title;
        views.setTextViewText(R.id.focus,label);
        views.setOnClickPendingIntent(R.id.focus,open(c,"TODAY"));
        views.setOnClickPendingIntent(R.id.header,open(c,"TODAY"));
        views.setOnClickPendingIntent(R.id.dump,open(c,"DUMP"));
        views.setOnClickPendingIntent(R.id.reset,action(c,RESET,"reset",false));
        views.removeAllViews(R.id.tasks);
        List<Planner.Block> rows=new ArrayList<>();
        if(focus!=null && !focus.calendar) rows.add(focus);
        for(Planner.Block b:blocks) if(b!=focus && !b.done && (!b.fixed || b.unscheduled() || b.end>now)) rows.add(b);
        for(Planner.Block b:blocks) if(b.done) rows.add(b);
        int maxRows=Math.max(0,(height-205)/48);
        for(int j=0;j<Math.min(maxRows,rows.size());j++) {
            Planner.Block b=rows.get(j);
            RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.widget_row);
            row.setTextViewText(R.id.mark,b.calendar?"•":b.done?"✓":"○");
            row.setTextViewText(R.id.task,b.title); row.setTextColor(R.id.task,b.done?0xffa2a9b8:0xfff3f3f5); row.setTextColor(R.id.mark,b.done?0xff5fdfaa:b.calendar?0xffa3b3e9:0xffa2a9b8);
            row.setTextViewText(R.id.time,b.unscheduled()?"Later":Planner.time(b.start));
            row.setContentDescription(R.id.mark,b.calendar?"Calendar event":(b.done?"Undo ":"Complete ")+b.title);
            PendingIntent click=b.calendar?open(c,"TODAY"):action(c,MARK,b.id,!b.done);
            row.setOnClickPendingIntent(R.id.mark,click);
            row.setOnClickPendingIntent(R.id.task,click);
            views.addView(R.id.tasks,row);
        }
        manager.updateAppWidget(id,views);
    }
    private void refresh(Context c) {
        Context app=c.getApplicationContext();
        PendingResult pending=goAsync();
        DeviceCalendar.WORK.execute(()->{
            try { DeviceCalendar.refresh(app); updateAll(app); } finally { pending.finish(); }
        });
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids) {
        for(int id:ids) render(c,manager,id);
        refresh(c);
    }
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options) { render(c,m,id); }
    @Override public void onReceive(Context c,Intent i) {
        super.onReceive(c,i);
        String a=i.getAction();
        if(MARK.equals(a)||RESET.equals(a)) {
            if(!TodayStore.today().equals(i.getStringExtra("day"))) { updateAll(c); return; }
            TodayStore store=new TodayStore(c);
            if(MARK.equals(a)) store.mark(TodayStore.today(),i.getStringExtra("id"),i.getBooleanExtra("done",false));
            else store.reset();
            updateAll(c);
        } else if(Intent.ACTION_DATE_CHANGED.equals(a)||Intent.ACTION_TIME_CHANGED.equals(a)||Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            updateAll(c); refresh(c);
        }
    }
}
