package com.era.today;
import java.time.*;
import java.util.*;

public final class PlannerTest {
    static final LocalDate MON=LocalDate.of(2027,1,4);
    static Planner.Routine r(String id,int days,int start,int duration,boolean fixed) {
        return new Planner.Routine(id,id,days,start,duration,fixed);
    }
    static Planner.Block event(String name,int start,int end) {
        return new Planner.Block(name,name,start,end,true,true,false);
    }
    static Planner.Block get(List<Planner.Block> list,String id) { return list.stream().filter(b->b.id.equals(id)).findFirst().orElseThrow(); }
    static void check(boolean result,String detail) { if(!result) throw new AssertionError(detail); }
    public static void main(String[] args) {
        List<Planner.Routine> routines=Arrays.asList(r("work",31,480,540,true),r("climb",31,1030,60,false),r("study",31,1080,30,false),r("weekend",96,600,30,false));
        List<Planner.Block> events=Arrays.asList(event("meeting",1050,1110),event("allDay",-1,-1));
        List<Planner.Block> day=Planner.plan(MON,routines,events,Collections.emptyMap(),0,1320,10);
        check(get(day,"work").start==480,"work fixed");
        check(get(day,"meeting").start==1050,"calendar fixed");
        check(get(day,"climb").start==1120,"calendar conflict with buffer");
        check(get(day,"study").start==1190,"transition buffer");
        check(day.stream().noneMatch(b->b.id.equals("weekend")),"weekday mask");
        check(Planner.focus(day,500).id.equals("work"),"active fixed block is focus");
        check(Planner.focus(day,1060).id.equals("meeting"),"active calendar block is focus");
        check(Planner.focus(day,1120).id.equals("climb"),"next flexible block");
        List<Planner.Block> saturday=Planner.plan(MON.plusDays(5),routines,Collections.emptyList(),Collections.emptyMap(),0,1320,10);
        check(saturday.size()==1&&get(saturday,"weekend").start==600,"weekend routine");
        Map<String,Integer> completed=new HashMap<>();completed.put("climb",1120);
        List<Planner.Block> reset=Planner.plan(MON,routines,events,completed,1240,1260,10);
        check(get(reset,"climb").done&&get(reset,"climb").start==1120,"completed slot preserved");
        check(get(reset,"study").unscheduled(),"overflow preserved");
        check(get(reset,"work").start==480,"reset preserves fixed");
        List<Planner.Block> packed=Planner.plan(MON,Arrays.asList(r("a",127,600,20,false),r("b",127,600,20,false)),Collections.emptyList(),Collections.emptyMap(),0,1440,0);
        check(get(packed,"a").end==get(packed,"b").start,"adjacent tasks no buffer");
        List<Planner.Block> free=Planner.plan(MON,Collections.singletonList(r("a",127,600,20,false)),Collections.singletonList(event("all",-1,-1)),Collections.emptyMap(),0,1440,0);
        check(get(free,"a").start==600,"all-day informational");
        check(Planner.focus(Collections.emptyList(),500)==null,"empty day");
        try {r("invalid",0,600,20,false);throw new AssertionError("invalid days");} catch(IllegalArgumentException expected){}
        List<Planner.Block> priority=Planner.plan(MON,Arrays.asList(new Planner.Routine("low","low",127,600,30,false,0,660),new Planner.Routine("high","high",127,600,45,false,2,660)),Collections.emptyList(),Collections.emptyMap(),0,1440,0);
        check(get(priority,"high").start==600,"high priority reserves slot first");
        check(get(priority,"low").unscheduled(),"latest finish enforced");
        java.time.ZoneId la=java.time.ZoneId.of("America/New_York");
        java.time.ZonedDateTime sat=java.time.LocalDate.of(2030,3,9).atTime(6,30).atZone(la);
        check(ReminderTime.next(sat.minusMinutes(1),390,63).equals(sat),"reminder rings today");
        check(ReminderTime.next(sat,390,63).toLocalDate().equals(java.time.LocalDate.of(2030,3,11)),"reminder skips Sunday");
        check(ReminderTime.next(sat,390,127).toLocalTime().equals(java.time.LocalTime.of(6,30)),"clock change keeps the wall time");
        check(ReminderTime.next(sat,390,32).toLocalDate().equals(java.time.LocalDate.of(2030,3,16)),"once a week waits a week");
        try {ReminderTime.next(sat,390,0);throw new AssertionError("no days");} catch(IllegalArgumentException expected){}
        System.out.println("22 planner checks passed");
    }
}
