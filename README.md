# Era

Personal offline app: training, nutrition, boards, videos and studio planning.

- Log the built-in plan or your own workouts (hikes, runs, lifting, climbing and more). Logged training earns body-part XP.
- Daily Grind morning checklist (Mon–Sat) with pull-up progression. On the comeback plan its amounts follow the week.
- Logged lifts show last time, best weight and new PRs. Hikes and runs can be imported from GPX files.
- Today card with progress rings and a one-tap "Next up"; tap any row to check it; finish a whole block in one tap; "Same as last week" fills your sets.
- Nutrition plan: protein, calories and water from your details, one-tap food logging, and weekly weigh-ins. Optional Simple / low activity mode keeps meals separate from workouts and skips automatic calorie/weight-loss adjustments.
- Monthly Reset (menu or Nutrition): editable weekly grocery, pleasure and gas limits, weekly spending and savings tracking, a subscription review, low-waste meal and grocery checklists, and flexible weekly habits. Limits start blank; every entry is stored locally and included in backups.
- Daily challenges, weekly quests, monthly fitness tests and a Daily Grind streak, all paying body XP.
- Weight chart with a 7-day average and a projected estimate toward your goal.
- Ready-made routines in the logger: the 7-day Climbing & Fitness plan and two boxing workouts.
- Ghost Step: the switch in Training changes the view of Road to 5, not the workout log. Tap Target to see the standard for the current exercise. Optional tempo pulls and quick-step cues use recent completed, smooth sessions; no extra sets, minutes or XP. All exercise logging still uses Road to 5.
- Rest-day handoff: open `#rest=YYYY-MM-DD` on the device with the active plan. Only the local current day is eligible. Opening the link never saves a choice. Tap **Rest today** to change the remaining session in Training and Schedule, or **Keep workout** to dismiss. Logged sets keep their XP. **Show planned day** reverses a chosen rest day; a pain hold is separate.
- Comeback plan: six training days and one rest day for climbing, dry tooling, ice climbing and snowboarding, with a 25-minute version of any session. Every exercise sets its next step from what you log: up after clean sessions, back after misses, pain or a break. Every fourth week is light. Rules are in `athlete-core.js`.
- Goals & levels: a body part stays at level 0 until you meet its goal, then moves up one small step at a time. Goals are editable. XP still counts the training you logged. The four sport paths stay visible. Older movement milestones track levels, not exercise readiness. They stay out of Goals during Road to 5 and any recovery hold, even with Ghost Step switched off.
- Boss fights: the monthly checks as six bosses, one a day in every fourth, light week. A new record wins, a miss costs nothing.
- Climb log: grade and sent or not, with your hardest send and the last four weeks. V grades or your gym's own.
- Color circuits (Yellow to White, with rough V ranges) as a ready-made grade set, and a round counter for clearing every problem of one grade.
- Coach review every Wednesday and Sunday evening, or at the next open after: reads training, water, food, steps, sleep, energy, weight and climbs, and changes at most two things, each with a reason and an undo. Food only moves on a two-week trend, by 100 calories, never below its floor. Rules and tests are in `coach-core.js` and `tests/coach.test.cjs`.
- Copy my check-in: a short text summary built on the device. It goes nowhere until you copy and paste it, and private notes stay out unless ticked.
- Creatine tick with a streak, promises to yourself with their own XP and level (kept apart from body levels, and a blank day costs nothing), and savings goals you name on your device.
- Schedule: the training plan fills the Schedule tab by itself (morning activation, creatine, the day's session or rest day, evening log, coach review) and follows short days, light weeks and a new start date. Ticks match the Training page. Times can be changed, rows hidden, and your own or imported tasks stay as they are.
- Missed-workout pot: off until set up. Each planned workout with nothing logged by the end of the day adds pretend money to a bar toward a savings goal, shown apart from what is really saved. Rest days, short sessions and days marked hurt or sick never count.
- Exercise search uses free-exercise-db (public domain). Muscle mapping and audit notes are in [docs/exercise-data.md](docs/exercise-data.md).
- All data stays on the device. Use Settings → Export backup.

## Road to 5 · climbing block
In Physical → Training, open **Road to 5**, choose Day 1 and tap **Start plan**.
The optional link fragment `#road5=YYYY-MM-DD` preselects a local date without activating anything. Pick a Saturday for Sat/Tue morning run-walks, Mon/Fri strength, Wed wall practice and Sun/Thu recovery. The 13-week strip is relative to the chosen start. Schedule → Plan times sets the morning slot.

- Tap each completed set. Rate it Smooth only for controlled, comfortable work with 2–3 reps left. Tough, missing sets, time off and pain can hold or regress the exercise. Never stack missed work. Rest instead if sore. Stop for pain and seek care for persistent symptoms, a pop or swelling.
- The day-14 pull-up check is optional and readiness-gated, not an outcome guarantee. Log wall grades using V grades to unlock harder projects. Use coached-only settings only when qualified supervision and prerequisites are in place.
- The block replaces the usual daily activation and sessions, not your data. Pause in Progressions & settings to view the previous plan. Dates stay fixed. After day 91 the previous program is shown again; review its load before resuming.
- Changes live in `athlete.road` in the same on-device JSON backup. Checkpoint results and boulders use the existing test and climb logs. No cloud sync. Test with `node --test tests/*.cjs`.
- Training rationale: [return after inactivity](https://www.nsca.com/about-us/position-statements/safe-return-to-training/), [resistance training](https://pubmed.ncbi.nlm.nih.gov/41843416/), [load and climbing injuries](https://pmc.ncbi.nlm.nih.gov/articles/PMC10756908/), [bouldering skills](https://thebmc.co.uk/en/how-to-train-for-bouldering), [run-walk intervals](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/). Gates and exact doses are conservative programming choices, not medical clearance.

## Quick log and nutrition
Sleep uses separate whole hours and minutes. Existing backup values remain compatible. View the past seven nights alongside energy in Quick log. Road to 5 includes optional feet-supported movement practice later on day one. Logging pain takes priority over switching plans or reaching the end of the block.

Nutrition includes a calorie ring, protein progress and seven days of selectable food logs. The optional chart target is display-only, not a coaching change. A meal link carries a private preview in its URL fragment: only share it with the intended person. Confirm in your usual browser to save to this device. Duplicate item IDs on the same date are skipped. No meal payload is stored in the repository.

## Android Today widget
An optional native Android app with a resizable home-screen planner, recurring routines, direct check-off, brain dump and read-only synced calendar commitments, and daily reminders you can switch on. See [Android setup and testing](android/README.md).

## Miniature Workshop / Hobbies
Open Hobbies from the web menu or Android bottom tab. The illustrated offline workshop includes supply checklists, Amazon and YouTube links, a wizard-first wire-armature, clay face, felt clothing and replacement-eyelid guide, step-by-step needle-felting lessons, production tasks, approval checkpoints and progress notes. Progress persists in a separate local-storage key and can be exported/imported as its own JSON backup. External links require connectivity; no product prices or stock are guaranteed.
