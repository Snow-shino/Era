package com.era.today;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** Pure scheduling logic. All times are local civil minutes within a single day. */
public final class Planner {
    static final int END = 1440;
    static final class Routine {
        final String id, title;
        final int days, preferred, duration, priority, latestEnd;
        final boolean fixed;
        Routine(String id, String title, int days, int preferred, int duration, boolean fixed) {
            this(id,title,days,preferred,duration,fixed,1,END);
        }
        Routine(String id, String title, int days, int preferred, int duration, boolean fixed,int priority,int latestEnd) {
            if (title.trim().isEmpty() || days < 1 || days > 127 || preferred < 0 ||
                preferred >= END || duration < 1 || duration > END || preferred + duration > END || priority<0 || priority>2 || latestEnd<preferred+duration || latestEnd>END)
                throw new IllegalArgumentException("Invalid routine");
            this.id = id; this.title = title; this.days = days; this.preferred = preferred;
            this.duration = duration; this.fixed = fixed; this.priority=priority; this.latestEnd=latestEnd;
        }
        boolean occurs(LocalDate date) { return (days & (1 << (date.getDayOfWeek().getValue()-1))) != 0; }
    }
    static final class Block {
        final String id, title; final int start, end; final boolean fixed, calendar, done;
        Block(String id,String title,int start,int end,boolean fixed,boolean calendar,boolean done) {
            this.id=id; this.title=title; this.start=start; this.end=end;
            this.fixed=fixed; this.calendar=calendar; this.done=done;
        }
        boolean unscheduled() { return start < 0; }
        boolean overlaps(int a,int b) { return start >= 0 && a < end && start < b; }
    }
    static List<Block> plan(LocalDate date, List<Routine> routines, List<Block> events,
                            Map<String, Integer> done, int floor, int deadline, int buffer) {
        List<Block> result=new ArrayList<>(events);
        List<Block> occupied=new ArrayList<>();
        for (Block e:events) if (!e.unscheduled()) occupied.add(e);
        List<Routine> flexible=new ArrayList<>();
        for (Routine r:routines) {
            if (!r.occurs(date)) continue;
            if (r.fixed || done.containsKey(r.id)) {
                int start=r.fixed?r.preferred:done.get(r.id);
                Block b=new Block(r.id,r.title,start,start<0?-1:Math.min(END,start+r.duration),r.fixed,false,done.containsKey(r.id));
                result.add(b); if(!b.unscheduled()) occupied.add(b);
            } else flexible.add(r);
        }
        flexible.sort(Comparator.comparingInt((Routine r)->-r.priority).thenComparingInt(r->r.preferred));
        for (Routine r:flexible) {
            int start=Math.max(floor,r.preferred); int limit=Math.min(deadline,r.latestEnd);
            // Advance past all intersecting commitments, leaving buffer after them.
            while (start+r.duration<=limit) {
                int next=start;
                for (Block b:occupied) if (b.overlaps(Math.max(0,start-buffer),start+r.duration+buffer))
                    next=Math.max(next,b.end+buffer);
                if(next==start) break;
                start=next;
            }
            boolean fits=start+r.duration<=limit;
            Block b=new Block(r.id,r.title,fits?start:-1,fits?start+r.duration:-1,false,false,false);
            result.add(b); if(fits) occupied.add(b);
        }
        result.sort(Comparator.comparingInt(b->b.unscheduled()?END:b.start));
        return result;
    }
    static Block focus(List<Block> blocks,int now) {
        for (Block b:blocks) if (!b.done && !b.unscheduled() && b.fixed && b.start<=now && now<b.end) return b;
        for (Block b:blocks) if (!b.done && !b.unscheduled() && (!b.calendar || b.end>now) && (!b.fixed || b.end>now)) return b;
        return null;
    }
    static String time(int minute) {
        if(minute<0) return "Later";
        if(minute==END) return "Midnight";
        return LocalTime.of(minute/60,minute%60).format(DateTimeFormatter.ofPattern("h:mm a",Locale.getDefault()));
    }
    static int minute(LocalTime t) { return t.getHour()*60+t.getMinute(); }
}
