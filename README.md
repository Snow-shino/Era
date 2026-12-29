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
- Comeback plan: six training days and one rest day for climbing, dry tooling, ice climbing and snowboarding, with a 25-minute version of any session. Every exercise sets its next step from what you log: up after clean sessions, back after misses, pain or a break. Every fourth week is light. Rules are in `athlete-core.js`.
- Goals & levels: a body part stays at level 0 until you meet its goal, then moves up one small step at a time. Goals are editable. XP still counts the training you logged. Four sport paths and a list of moves that open later.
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

## Android Today widget
An optional native Android app with a resizable home-screen planner, recurring routines, direct check-off, brain dump and read-only synced calendar commitments, and daily reminders you can switch on. See [Android setup and testing](android/README.md).

## Miniature Workshop / Hobbies
Open Hobbies from the web menu or Android bottom tab. The illustrated offline workshop includes supply checklists, Amazon and YouTube links, a wizard-first wire-armature, clay face, felt clothing and replacement-eyelid guide, step-by-step needle-felting lessons, production tasks, approval checkpoints and progress notes. Progress persists in a separate local-storage key and can be exported/imported as its own JSON backup. External links require connectivity; no product prices or stock are guaranteed.
