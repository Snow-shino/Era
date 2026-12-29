package com.era.today;

import java.time.*;

/** When a daily reminder rings next. Days are a bitmask, Monday=1 through Sunday=64, as in Planner. */
final class ReminderTime {
    private ReminderTime() {}
    static ZonedDateTime next(ZonedDateTime now,int minute,int days) {
        if(minute<0||minute>1439||days<1||days>127) throw new IllegalArgumentException("Invalid reminder");
        for(int i=0;i<=7;i++) {
            LocalDate day=now.toLocalDate().plusDays(i);
            if((days&(1<<(day.getDayOfWeek().getValue()-1)))==0) continue;
            ZonedDateTime at=day.atTime(minute/60,minute%60).atZone(now.getZone());
            if(at.isAfter(now)) return at;
        }
        throw new IllegalStateException("No day found");
    }
}
