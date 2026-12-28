package com.era.today;

import android.content.*;
import org.json.*;
import java.time.*;
import java.util.*;

final class TodayStore {
    private final android.content.SharedPreferences prefs;
    TodayStore(Context context) { prefs=context.getSharedPreferences("era_today_v1", Context.MODE_PRIVATE); }
    private JSONArray array(String key) {
        try { return new JSONArray(prefs.getString(key,"[]")); } catch(JSONException e) { return new JSONArray(); }
    }
    static String today() { return LocalDate.now().toString(); }
    List<Planner.Routine> routines() {
        List<Planner.Routine> out=new ArrayList<>(); JSONArray arr=array("routines");
        for(int i=0;i<arr.length();i++) try {
            JSONObject j=arr.getJSONObject(i);
            out.add(new Planner.Routine(j.getString("id"),j.getString("title"),j.getInt("days"),
                j.getInt("start"),j.getInt("duration"),j.getBoolean("fixed"),j.optInt("priority",1),j.optInt("latestEnd",1440)));
        } catch(JSONException|IllegalArgumentException ignored) {}
        return out;
    }
    synchronized void saveRoutines(List<Planner.Routine> routines) {
        JSONArray arr=new JSONArray();
        for(Planner.Routine r:routines) try {
            arr.put(new JSONObject().put("id",r.id).put("title",r.title).put("days",r.days)
                .put("start",r.preferred).put("duration",r.duration).put("fixed",r.fixed).put("priority",r.priority).put("latestEnd",r.latestEnd));
        } catch(JSONException e) { throw new IllegalStateException(e); }
        prefs.edit().putString("routines",arr.toString()).apply();
    }
    Map<String,Integer> done(String date) {
        Map<String,Integer> out=new HashMap<>();
        try {
            JSONObject j=new JSONObject(prefs.getString("done:"+date,"{}"));
            Iterator<String> keys=j.keys(); while(keys.hasNext()) { String key=keys.next(); out.put(key,j.getInt(key)); }
        } catch(JSONException ignored) {}
        return out;
    }
    void mark(String date,String id,boolean value) {
        if(!date.equals(today()) || routines().stream().noneMatch(r->r.id.equals(id))) return;
        synchronized(TodayStore.class) {
            Map<String,Integer> checked=done(date);
            if(value && !checked.containsKey(id)) {
                Optional<Planner.Block> block=plan().stream().filter(b->!b.calendar&&b.id.equals(id)).findFirst();
                if(block.isPresent()) checked.put(id,block.get().start);
            } else if(!value) checked.remove(id);
            prefs.edit().putString("done:"+date,new JSONObject(checked).toString()).apply();
        }
    }
    int floor(String date) { return prefs.getInt("floor:"+date,0); }
    int deadline() { return prefs.getInt("deadline",22*60); }
    int buffer() { return prefs.getInt("buffer",10); }
    void settings(int end,int buffer) { prefs.edit().putInt("deadline",end).putInt("buffer",buffer).apply(); }
    void reset() { prefs.edit().putInt("floor:"+today(),Planner.minute(LocalTime.now())).apply(); }
    void restoreTimes() { prefs.edit().remove("floor:"+today()).apply(); }
    void brainDump(String note) {
        synchronized(TodayStore.class) {
            JSONArray arr=array("inbox");
            try { arr.put(new JSONObject().put("id",UUID.randomUUID().toString()).put("text",note).put("date",today())); }
            catch(JSONException e) { throw new IllegalStateException(e); }
            prefs.edit().putString("inbox",arr.toString()).apply();
        }
    }
    JSONArray inbox() { return array("inbox"); }
    void removeNote(String id) {
        synchronized(TodayStore.class) {
            JSONArray old=array("inbox"),next=new JSONArray();
            for(int i=0;i<old.length();i++) { JSONObject j=old.optJSONObject(i); if(j!=null && !id.equals(j.optString("id"))) next.put(j); }
            prefs.edit().putString("inbox",next.toString()).apply();
        }
    }
    // Cache only today's local device calendar; a failed query must never silently imply no commitments.
    void saveCalendar(String day,List<Planner.Block> events) {
        JSONArray arr=new JSONArray();
        for(Planner.Block e:events) try {
            arr.put(new JSONObject().put("id",e.id).put("title",e.title).put("start",e.start).put("end",e.end));
        } catch(JSONException ex) { throw new IllegalStateException(ex); }
        prefs.edit().putString("calendarDay",day).putString("calendar",arr.toString())
            .putLong("calendarFetched",System.currentTimeMillis()).apply();
    }
    void clearCalendar() { prefs.edit().remove("calendar").remove("calendarDay").remove("calendarFetched").apply(); }
    long calendarFetched() { return today().equals(prefs.getString("calendarDay",""))?prefs.getLong("calendarFetched",0):0; }
    List<Planner.Block> events() {
        List<Planner.Block> out=new ArrayList<>();
        if(calendarFetched()==0) return out;
        JSONArray arr=array("calendar");
        for(int i=0;i<arr.length();i++) try {
            JSONObject j=arr.getJSONObject(i);
            out.add(new Planner.Block(j.getString("id"),j.getString("title"),j.getInt("start"),j.getInt("end"),true,true,false));
        } catch(JSONException ignored) {}
        return out;
    }
    Set<String> skipped(String date) { return new HashSet<>(prefs.getStringSet("skip:"+date,Collections.emptySet())); }
    void setSkipped(String id,boolean skip) {
        Set<String> ids=skipped(today()); if(skip) ids.add(id); else ids.remove(id);
        prefs.edit().putStringSet("skip:"+today(),ids).apply();
    }
    List<Planner.Routine> activeRoutines(String date) {
        Set<String> skip=skipped(date); List<Planner.Routine> r=routines(); r.removeIf(x->skip.contains(x.id)); return r;
    }
    List<Planner.Block> plan() {
        LocalDate d=LocalDate.now(); return Planner.plan(d,activeRoutines(d.toString()),events(),done(d.toString()),floor(d.toString()),deadline(),buffer());
    }
}
