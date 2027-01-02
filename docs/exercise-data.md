# Exercise data and body XP

## Source
`exercises.json` is built from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (887 exercises, public domain / Unlicense). It is cached for offline use. Only name, category, equipment and muscles are kept. The build script applies the corrections listed below.

## How muscles map to Era body groups
| Database muscle | Era group |
|---|---|
| abdominals | Core |
| abductors, adductors | Hips |
| biceps | Biceps |
| calves | Calves |
| chest | Chest |
| forearms | Grip |
| glutes | Glutes |
| hamstrings | Hamstrings |
| lats, middle back, lower back, traps | Back |
| quadriceps | Quads |
| shoulders | Shoulders |
| triceps | Triceps |
| neck | (not tracked) |

## XP rules (v1.13)
- **Main muscles get full XP and supporting muscles get half.** Before v1.13, every listed muscle got the same XP.
- **Strength:** 9 XP per set with reps (max 6 sets), plus 6 XP for checking off a plan exercise. Capped at 32 per exercise. Weight is optional for custom logs, so bodyweight work counts.
- **Timed blocks** inside a lifting workout (wall time, HIIT) use the activity formula below.
- **Activities:** minutes × effort (easy 0.6, moderate 0.8, hard 1.0), capped at 45 per workout. Moderate 45 minutes gives about the same XP as the old run log.
- **Imported climbs:** Score each send or repeat as 4, unsent attempt as 2, capped at 45 base XP per day. Give full credit to grip and back; half rounded to biceps, core and shoulders. Subtract any same-day wall credit per muscle, never below zero. Replay the stored ticks, not gym points or guessed minutes. Removing the import reverses only its extra XP. Skill levels remain separate.
- **Elevation:** 1 XP per 100 ft of gain goes to glutes and quads, up to 20. This applies to hikes, runs, walks, bikes and snowshoeing.
- **No XP** for warm-ups, cool-downs, mobility, rest or stretches. This matches the original app.
- **Quick run logs** from notifications now use the same Run model as a logged run.

## Challenges (v1.20)
XP from challenges is worked out from your logs, so each one pays once and nothing can be farmed.
- **Daily (two a day):** full Daily Grind +10 (Mon–Sat) plus one of: protein goal +4 to every muscle (Mon, Sun), dyno you haven't stuck before +20, tap to claim (Tue), finish the session +15 to that day's muscles (Wed, Fri), water goal +3 to every muscle (Thu), extra run/hike/ride 20+ min +10 (Sat), recovery walk 20+ min +10 (Sun).
- **Weekly (Mon–Sun):** Daily Grind 6/6 +25 · protein goal 6 of 7 days +8 to every muscle · 4 plan sessions +10 to every muscle · 4 weigh-ins +4 to every muscle · dead hang 5 sec longer than last week's best +25 to grip.
- **Monthly tests:** max dead hang, max pull-ups, broad jump, plank. First result +15, then +40 for a new record once per 4-week phase.
- **Steps:** a third daily challenge every day: hit your step goal (default 8,000) for +8 to calves and glutes. Log steps on the Today card after 5 PM, or the next morning.
- **Habit streaks:** steps (+6 to +75 to legs), protein and water (+2 to +25 to every muscle) at 3, 7, 14, 30, 60 and 100 days in a row.
- **Daily Grind streak:** milestones at 3, 6, 12, 24, 48 and 96 days (+10 to +80). Sundays don't count or break it.
- No XP for losing weight or eating less, and no penalties.

## Weight estimate
A straight-line fit of the last 21 days of weigh-ins (needs 5+ weigh-ins over 10+ days), drawn 30 or 60 days ahead. Until then it uses the goal-weight plan pace. It's re-fitted every time you log, and real loss usually slows as you get lighter.

## Daily Grind (Mon–Sat)
Each checked strength item counts as its 3 sets (27 XP to main muscles). The run counts as a 14-minute moderate run. Mobility earns no XP.

| Item | Main | Supporting |
|---|---|---|
| Explosive push-ups | Chest | Triceps, Shoulders, Core |
| Squat jumps | Quads, Glutes | Calves, Hamstrings |
| Plank variations | Core | Shoulders |
| Dead hangs | Grip | Back, Shoulders |
| Negative pull-ups | Back, Biceps | Grip, Shoulders |
| Assisted pull-ups | Back | Biceps, Grip |
| Top isometric hold | Back, Biceps | Grip |
| Protein drink (20 g+) | — (logs 20 g protein) | — |

## Activity muscle maps
| Activity | Main | Supporting |
|---|---|---|
| Hike | Quads, Glutes, Calves | Hamstrings, Hips, Core |
| Run | Quads, Hamstrings, Glutes, Calves | Core, Hips |
| Walk | Calves, Glutes | Quads, Hamstrings |
| Bike | Quads, Glutes | Hamstrings, Calves |
| Climb | Grip, Back | Biceps, Core, Shoulders |
| Ski / board | Quads, Glutes | Core, Hips, Hamstrings |
| Snowshoe | Quads, Glutes, Calves | Hips, Hamstrings, Core |
| Swim | Back, Shoulders | Chest, Triceps, Core |
| Row | Back, Quads | Glutes, Hamstrings, Biceps, Core |
| Yoga | Core | Shoulders, Hips |
| Boxing | Shoulders, Core | Back, Chest, Triceps, Calves |
| Other | You pick | — |

## Plan changes in v1.17 (lose weight, jump higher, get stronger, grip)
- Tuesday is dyno day: deadpoints, then no-impact dynos (touch and let go), then full dynos with cues. Pull-up progression moved to Wed/Fri/Sat so arms are fresh.
- Wednesday adds box jumps (3 × 4 max height) before the split squats, while legs are fresh.
- Daily Grind squat jumps: 3 × 5 max height with full reset (power, not conditioning); 3 × 3 easy on Thursday.
- Friday adds farmer's carries for crushing grip with no finger-pulley strain.
- Nutrition: no deficit on Tuesday so you jump fresh.

## Plan changes in v1.16 (for results)
- Monday shoulder and arm circuits: 2 → 3 rounds (more weekly volume where you want growth). Reverse wrist curls added to balance all the gripping from climbing.
- Friday: dumbbell pullovers → face pulls; assisted pull-ups → seated dumbbell shoulder press (pull-ups now happen in the Daily Grind). This evens out pushing vs pulling.
- Daily Grind: explosive push-ups 3 × 8 fast (power drops after ~8 reps); easier squat jumps on Thursday after leg day; dead-hang time goes up only on non-climbing days.
- Retired exercises keep their saved history and still appear on days you logged them.

## Audit of the built-in plan (fixed in v1.13)
| Exercise | Before | After | Why |
|---|---|---|---|
| Incline bench Arnold press | Shoulders, Triceps, **Chest** | Shoulders / Triceps | The word "bench" matched the chest-press pattern by mistake. |
| Dumbbell lateral raises | Shoulders, **Triceps** | Shoulders | Lateral raises are shoulder abduction. The triceps don't move the weight. |
| Barbell glute bridge | Hamstrings, **Quads** | Glutes / Hamstrings | Glutes are the prime mover. The app had no glute group before. |
| Dumbbell Romanian deadlift | Hamstrings, **Quads** | Hamstrings, Glutes / Back, Grip | This is a hip hinge. Knee extension is minimal. |
| Dumbbell Bulgarian split squat | Quads | Quads, Glutes / Hamstrings, Hips | Glutes were missing. |
| Leg press | Quads | Quads, Glutes / Hamstrings | Glutes were missing. |
| Dumbbell pullovers | Back, **Biceps** | Back, Chest / Triceps | The elbows stay fixed, so the biceps barely work. The chest is a main mover. |
| Rope straight-arm pushdown | **Nothing** | Back / Triceps, Core | No pattern matched, so it earned no XP. This is a lat exercise. |
| Hammer curls | Biceps | Biceps / Grip | Brachioradialis (forearm) is heavily involved. |
| Dyno timing and landing practice | Grip, Back, Core | Grip, Back / Core, Shoulders, Quads, Glutes | Dynos are driven by the legs. |
| Running (quick log) | Quads, Calves | Quads, Hamstrings, Glutes, Calves / Core, Hips | Hamstrings and glutes were missing. |

Glutes and Hips are new groups on the body map, so existing history now earns XP for them too.

## Corrections to free-exercise-db
- **Glutes promoted to main mover** in squats, lunges, step-ups, leg press, deadlifts, good mornings, swings, hip thrusts and bridges. The source data lists them as secondary or misses them.
- **Calves removed** as a supporting muscle on squats, deadlifts, leg press, hip thrusts, bridges and swings. Calves only stabilise in these. They're kept for lunges, step-ups and jumps.
- **Box jumps, tuck jumps and hops** changed from hamstring-primary to quads and glutes.
- **Grip added** to pull-ups and chin-ups.
- **Specific fixes:** Barbell Deadlift (was lower-back only), Mountain Climbers (core is primary), Kettlebell Thruster (legs are a main mover), Dumbbell Floor Press (chest is a main mover, not only triceps), Hanging Leg Raise (grip added).
- **Duplicate muscles removed.**

Every changed entry is listed below as primary / secondary.

| Exercise | Source data | Era | Reason |
|---|---|---|---|
| Axle Deadlift | lower back / forearms, glutes, hamstrings, middle back, quadriceps, traps | lower back, glutes / forearms, hamstrings, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Band Good Morning | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Band Good Morning (Pull Through) | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Barbell Deadlift | lower back / calves, forearms, glutes, hamstrings, lats, middle back, quadriceps, traps | hamstrings, glutes, lower back / quadriceps, forearms, lats, middle back, traps | Conventional deadlift is a hip-extension lift: glutes, hamstrings and spinal erectors are all prime movers. |
| Barbell Full Squat | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Barbell Glute Bridge | glutes / calves, hamstrings | glutes / hamstrings | Calves only stabilise here. |
| Barbell Hack Squat | quadriceps / calves, forearms, hamstrings | quadriceps / forearms, hamstrings | Calves only stabilise here. |
| Barbell Hip Thrust | glutes / calves, hamstrings | glutes / hamstrings | Calves only stabilise here. |
| Barbell Lunge | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Barbell Side Split Squat | quadriceps / calves, hamstrings, lower back | quadriceps / hamstrings, lower back | Calves only stabilise here. |
| Barbell Squat | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Barbell Squat To A Bench | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Barbell Step Ups | quadriceps / calves, glutes, hamstrings, quadriceps | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Barbell Walking Lunge | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Bent-Arm Barbell Pullover | lats / chest, lats, shoulders, triceps | lats / chest, shoulders, triceps | Removed duplicate muscle. |
| Bodyweight Squat | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Bodyweight Walking Lunge | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Box Jump (Multiple Response) | hamstrings / abductors, adductors, calves, glutes, quadriceps | quadriceps, glutes / hamstrings, abductors, adductors, calves | Jumps are driven by quads and glutes. |
| Box Skip | hamstrings / abductors, adductors, calves, glutes, quadriceps | quadriceps, glutes / hamstrings, abductors, adductors, calves | Jumps are driven by quads and glutes. |
| Box Squat | quadriceps / adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Box Squat with Bands | quadriceps / abductors, adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / abductors, adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Box Squat with Chains | quadriceps / abductors, adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / abductors, adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Cable Deadlifts | quadriceps / forearms, glutes, hamstrings, lower back | quadriceps, glutes / forearms, hamstrings, lower back | Hip hinges and bridges are glute-dominant. |
| Car Deadlift | quadriceps / forearms, glutes, hamstrings, lower back, traps | quadriceps, glutes / forearms, hamstrings, lower back, traps | Hip hinges and bridges are glute-dominant. |
| Chair Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Clean Deadlift | hamstrings / forearms, glutes, lower back, middle back, quadriceps, traps | hamstrings, glutes / forearms, lower back, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Clean and Press | shoulders / abdominals, calves, glutes, hamstrings, lower back, middle back, quadriceps, shoulders, traps, triceps | shoulders / abdominals, calves, glutes, hamstrings, lower back, middle back, quadriceps, traps, triceps | Removed duplicate muscle. |
| Deadlift with Bands | lower back / forearms, glutes, hamstrings, middle back, quadriceps, traps | lower back, glutes / forearms, hamstrings, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Deadlift with Chains | lower back / forearms, glutes, hamstrings, middle back, quadriceps, traps | lower back, glutes / forearms, hamstrings, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Deficit Deadlift | lower back / forearms, glutes, hamstrings, middle back, quadriceps, traps | lower back, glutes / forearms, hamstrings, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Dumbbell Floor Press | triceps / chest, shoulders | chest, triceps / shoulders | A floor press is a chest press with a shortened range; chest and triceps share the work. |
| Dumbbell Lunges | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Dumbbell Rear Lunge | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Dumbbell Squat | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Dumbbell Squat To A Bench | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Dumbbell Step Ups | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Elevated Back Lunge | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Frankenstein Squat | quadriceps / abdominals, calves, glutes, hamstrings | quadriceps, glutes / abdominals, hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Front Barbell Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Front Barbell Squat To A Bench | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Front Box Jump | hamstrings / abductors, adductors, calves, glutes, quadriceps | quadriceps, glutes / hamstrings, abductors, adductors, calves | Jumps are driven by quads and glutes. |
| Front Squat (Clean Grip) | quadriceps / abdominals, glutes, hamstrings | quadriceps, glutes / abdominals, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Front Squats With Two Kettlebells | quadriceps / calves, glutes | quadriceps, glutes / — | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Goblet Squat | quadriceps / calves, glutes, hamstrings, shoulders | quadriceps, glutes / hamstrings, shoulders | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Good Morning | hamstrings / abdominals, glutes, lower back | hamstrings, glutes / abdominals, lower back | Hip hinges and bridges are glute-dominant. |
| Good Morning off Pins | hamstrings / abdominals, glutes, lower back | hamstrings, glutes / abdominals, lower back | Hip hinges and bridges are glute-dominant. |
| Hack Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Hanging Bar Good Morning | hamstrings / abdominals, glutes, lower back | hamstrings, glutes / abdominals, lower back | Hip hinges and bridges are glute-dominant. |
| Hanging Leg Raise | abdominals / — | abdominals / forearms | Hanging from the bar loads grip. |
| Hurdle Hops | hamstrings / abductors, adductors, calves, glutes, hamstrings | quadriceps, glutes / hamstrings, abductors, adductors, calves | Jumps are driven by quads and glutes. |
| Jefferson Squats | quadriceps / calves, glutes, hamstrings, lower back, traps | quadriceps, glutes / hamstrings, lower back, traps | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Jerk Dip Squat | quadriceps / abdominals, calves | quadriceps / abdominals | Calves only stabilise here. |
| Kettlebell One-Legged Deadlift | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Kettlebell Pistol Squat | quadriceps / calves, glutes, hamstrings, shoulders | quadriceps, glutes / hamstrings, shoulders | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Kettlebell Thruster | shoulders / quadriceps, triceps | shoulders, quadriceps / glutes, triceps | Thruster drives from a squat, so legs are a prime mover. |
| Kettlebell Turkish Get-Up (Squat style) | shoulders / abdominals, calves, hamstrings, quadriceps, triceps | shoulders / abdominals, hamstrings, quadriceps, triceps | Calves only stabilise here. |
| Knee Tuck Jump | hamstrings / abductors, adductors, calves, glutes, quadriceps | quadriceps, glutes / hamstrings, abductors, adductors, calves | Jumps are driven by quads and glutes. |
| Leg Press | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Leverage Deadlift | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Hip hinges and bridges are glute-dominant. |
| Lunge Sprint | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / calves, hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Lying Machine Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Mountain Climbers | quadriceps / chest, hamstrings, shoulders | abdominals / quadriceps, shoulders, chest | Trunk stabilisation is the main demand; legs and shoulders assist. |
| Narrow Stance Hack Squats | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Narrow Stance Leg Press | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Narrow Stance Squats | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Olympic Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| One-Arm Kettlebell Swings | hamstrings / calves, glutes, lower back, shoulders | hamstrings, glutes / lower back, shoulders | Hip hinges and bridges are glute-dominant; calves only stabilise here. |
| One-Arm Overhead Kettlebell Squats | quadriceps / calves, glutes, hamstrings, shoulders | quadriceps, glutes / hamstrings, shoulders | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| One-Arm Side Deadlift | quadriceps / abdominals, calves, glutes, hamstrings, lower back, traps | quadriceps, glutes / abdominals, hamstrings, lower back, traps | Hip hinges and bridges are glute-dominant; calves only stabilise here. |
| One Leg Barbell Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Overhead Squat | quadriceps / abdominals, calves, glutes, hamstrings, lower back, shoulders, triceps | quadriceps, glutes / abdominals, hamstrings, lower back, shoulders, triceps | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Plie Dumbbell Squat | quadriceps / abdominals, calves, glutes, hamstrings | quadriceps, glutes / abdominals, hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Pullups | lats / biceps, middle back | lats / biceps, middle back, forearms | Hanging from a bar loads grip. |
| Reverse Band Box Squat | quadriceps / abductors, adductors, calves, forearms, glutes, hamstrings, lower back | quadriceps, glutes / abductors, adductors, forearms, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Reverse Band Deadlift | lower back / abductors, adductors, calves, glutes, hamstrings, quadriceps | lower back, glutes / abductors, adductors, hamstrings, quadriceps | Hip hinges and bridges are glute-dominant; calves only stabilise here. |
| Reverse Band Power Squat | quadriceps / adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Reverse Band Sumo Deadlift | hamstrings / abductors, adductors, calves, forearms, glutes, lower back, quadriceps, traps | hamstrings, glutes / abductors, adductors, forearms, lower back, quadriceps, traps | Hip hinges and bridges are glute-dominant; calves only stabilise here. |
| Rickshaw Deadlift | quadriceps / forearms, glutes, hamstrings, lower back, traps | quadriceps, glutes / forearms, hamstrings, lower back, traps | Hip hinges and bridges are glute-dominant. |
| Rocky Pull-Ups/Pulldowns | lats / biceps, middle back, shoulders | lats / biceps, middle back, shoulders, forearms | Hanging from a bar loads grip. |
| Romanian Deadlift | hamstrings / calves, glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant; calves only stabilise here. |
| Romanian Deadlift from Deficit | hamstrings / forearms, glutes, lower back, traps | hamstrings, glutes / forearms, lower back, traps | Hip hinges and bridges are glute-dominant. |
| Seated Good Mornings | lower back / glutes | lower back, glutes / — | Hip hinges and bridges are glute-dominant. |
| Single-Leg High Box Squat | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Sledgehammer Swings | abdominals / calves, forearms, lats, middle back, shoulders | abdominals / forearms, lats, middle back, shoulders | Calves only stabilise here. |
| Smith Machine Leg Press | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Smith Machine Pistol Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Smith Machine Squat | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Smith Machine Stiff-Legged Deadlift | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Smith Single-Leg Split Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Snatch Deadlift | hamstrings / forearms, glutes, hamstrings, lower back, quadriceps, traps | hamstrings, glutes / forearms, lower back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Speed Box Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Speed Squats | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Split Snatch | hamstrings / calves, forearms, glutes, hamstrings, lower back, quadriceps, shoulders, traps, triceps | hamstrings / calves, forearms, glutes, lower back, quadriceps, shoulders, traps, triceps | Removed duplicate muscle. |
| Split Squat with Dumbbells | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press. |
| Squat Jerk | quadriceps / calves, glutes, hamstrings, shoulders, triceps | quadriceps, glutes / hamstrings, shoulders, triceps | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Squat with Bands | quadriceps / adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Squat with Chains | quadriceps / adductors, calves, glutes, hamstrings, lower back | quadriceps, glutes / adductors, hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Squat with Plate Movers | quadriceps / abductors, adductors, calves, glutes, hamstrings | quadriceps, glutes / abductors, adductors, hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Squats - With Bands | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Stiff-Legged Barbell Deadlift | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Stiff-Legged Dumbbell Deadlift | hamstrings / glutes, lower back | hamstrings, glutes / lower back | Hip hinges and bridges are glute-dominant. |
| Stiff Leg Barbell Good Morning | lower back / glutes, hamstrings | lower back, glutes / hamstrings | Hip hinges and bridges are glute-dominant. |
| Sumo Deadlift | hamstrings / adductors, forearms, glutes, lower back, middle back, quadriceps, traps | hamstrings, glutes / adductors, forearms, lower back, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Sumo Deadlift with Bands | hamstrings / adductors, forearms, glutes, lower back, middle back, quadriceps, traps | hamstrings, glutes / adductors, forearms, lower back, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Sumo Deadlift with Chains | hamstrings / abductors, adductors, forearms, glutes, lower back, middle back, quadriceps, traps | hamstrings, glutes / abductors, adductors, forearms, lower back, middle back, quadriceps, traps | Hip hinges and bridges are glute-dominant. |
| Suspended Split Squat | quadriceps / abductors, adductors, calves, glutes, hamstrings | quadriceps, glutes / abductors, adductors, hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Trap Bar Deadlift | quadriceps / glutes, hamstrings | quadriceps, glutes / hamstrings | Hip hinges and bridges are glute-dominant. |
| V-Bar Pullup | lats / biceps, middle back, shoulders | lats / biceps, middle back, shoulders, forearms | Hanging from a bar loads grip. |
| Vertical Swing | hamstrings / glutes, quadriceps, shoulders | hamstrings, glutes / quadriceps, shoulders | Hip hinges and bridges are glute-dominant. |
| Weighted Pull Ups | lats / biceps, middle back | lats / biceps, middle back, forearms | Hanging from a bar loads grip. |
| Weighted Sissy Squat | quadriceps / calves, glutes, hamstrings | quadriceps / glutes, hamstrings | Calves only stabilise here. |
| Weighted Squat | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Wide-Grip Rear Pull-Up | lats / biceps, middle back, shoulders | lats / biceps, middle back, shoulders, forearms | Hanging from a bar loads grip. |
| Wide Stance Barbell Squat | quadriceps / calves, glutes, hamstrings, lower back | quadriceps, glutes / hamstrings, lower back | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
| Zercher Squats | quadriceps / calves, glutes, hamstrings | quadriceps, glutes / hamstrings | Glutes are a prime mover in squats, lunges and leg press; calves only stabilise here. |
