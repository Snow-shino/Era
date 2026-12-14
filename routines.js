/* Era v1.15 — ready-made routines for the workout logger.
   Climbing & Fitness plan (7 days) and two boxing workouts, from the user's own training document.
   Exercise names match the exercise database (or the built-in plan) so "last time" and PRs link up.
   Muscles: main / supporting Era groups, audited the same way as docs/exercise-data.md. */
const ERA_ROUTINE_CLIMB={p:['grip','back'],s:['biceps','core','shoulders']};
const ERA_ROUTINE_HIIT={p:['quads','glutes'],s:['hamstrings','calves']};
const rx=(name,sets,target,p,s,note)=>({name,sets,target,p,s,note});
const rt=(name,minutes,intensity,m,note)=>({name,timed:true,minutes,intensity,p:m.p,s:m.s,note});
const ERA_ROUTINES=[
 {id:'cf-1',group:'Climbing & Fitness plan',name:'Day 1 · Upper Body Power + Climbing',type:'strength',focus:'Strength and climbing endurance',items:[
  rx('Weighted Pull Ups',4,'3–5',['back'],['biceps','grip'],'Or lat pulldown'),
  rx('Bent Over Barbell Row',3,'5–8',['back'],['biceps','shoulders'],'Underhand or overhand'),
  rx('Standing Military Press',3,'5–8',['shoulders'],['triceps'],'Overhead press'),
  rt('On the wall: moderate routes','',  'moderate',ERA_ROUTINE_CLIMB),
  rx('Dead hangs',3,'20–30 sec',['grip'],['back','shoulders'],'Pull-up bar or fingerboard. Enter seconds as reps.')]},
 {id:'cf-2',group:'Climbing & Fitness plan',name:'Day 2 · Lower Body Power + Cardio',type:'strength',focus:'Explosive strength and fat burn',items:[
  rx('Dumbbell Bulgarian split squat',3,'5 / leg',['quads','glutes'],['hamstrings','hips']),
  rx('Barbell Deadlift',3,'5',['hamstrings','glutes','back'],['quads','grip'],'Conventional or sumo'),
  rx('Dumbbell Step Ups',3,'6–8',['quads','glutes'],['calves','hamstrings']),
  rt('HIIT cardio: bike / treadmill',15,'hard',ERA_ROUTINE_HIIT)]},
 {id:'cf-3',group:'Climbing & Fitness plan',name:'Day 3 · Climbing + Grip Training',type:'strength',focus:'Technique on the wall and grip endurance',items:[
  rt('Warm-up: easy routes','','easy',{p:[],s:[]},'Warm-up, no XP'),
  rt('Bouldering or top-rope climbing','','moderate',ERA_ROUTINE_CLIMB),
  rx('Campus board laddering',3,'3–5 ladders',['grip','back'],['biceps','shoulders'],'High finger load. Only on a fully rested day, and skip it while you are still on feet-supported finger work.'),
  rx('Pinch blocks or grippers',3,'10-sec holds',['grip'],[],'Enter seconds as reps.'),
  rx('Hanging Leg Raise',3,'10–15',['core'],['grip'])]},
 {id:'cf-4',group:'Climbing & Fitness plan',name:'Day 4 · Active Recovery',type:'yoga',intensity:'easy',focus:'Optional yoga, mobility work or gentle walking. For a walk, switch the type to Walk.'},
 {id:'cf-5',group:'Climbing & Fitness plan',name:'Day 5 · Upper Body Hypertrophy',type:'strength',focus:'Muscle growth for pulling and grip strength',items:[
  rx('Weighted Pull Ups',4,'8–10',['back'],['biceps','grip'],'Or chin-ups'),
  rx('Dumbbell Floor Press',3,'8–10',['chest','triceps'],['shoulders']),
  rx('One-Arm Dumbbell Row',3,'10–12',['back'],['biceps','shoulders']),
  rx('Dumbbell Bicep Curl',3,'10–12',['biceps'],['grip']),
  rx('Dips - Triceps Version',3,'10–12',['triceps'],['chest','shoulders'],'Weighted if possible')]},
 {id:'cf-6',group:'Climbing & Fitness plan',name:'Day 6 · Lower Body Hypertrophy + HIIT',type:'strength',focus:'Building muscle while improving conditioning',items:[
  rx('Barbell Squat',4,'8–10',['quads','glutes'],['hamstrings','back']),
  rx('Kettlebell One-Legged Deadlift',3,'10–12',['hamstrings','glutes'],['back'],'Single-leg deadlift'),
  rx('Bodyweight Walking Lunge',3,'12 steps / leg',['quads','glutes'],['calves','hamstrings'],'Hold dumbbells to load it'),
  rt('HIIT cardio: bike / treadmill',15,'hard',ERA_ROUTINE_HIIT)]},
 {id:'cf-7',group:'Climbing & Fitness plan',name:'Day 7 · Climbing (Light Session)',type:'climb',intensity:'easy',focus:'Technique and building endurance on the wall'},
 {id:'box-1',group:'Boxing',name:'Boxing workout 1 · Cardio + strength rounds',type:'boxing',minutes:40,intensity:'hard',focus:'5 min warm-up, 4 × 3-min rounds with 1 min rest, 5 min cooldown.',guide:[
  'Warm-up (5 min): jumping jacks 1 min · arm circles 30 s each way · shadowboxing 2 min · shoulder rolls, hip circles, lunges with a twist',
  'Round 1, cardio (3 min): jab-cross 1 min · high knees 30 s · hook-hook-uppercut 1 min · burpees 30 s. Rest 1 min',
  'Round 2, strength (3 min): jab-cross with 2–5 lb dumbbells 1 min · squat + uppercut 1 min · push-up to plank shoulder taps 1 min. Rest 1 min',
  'Round 3, cardio (3 min): power hooks 1 min · speed punches 30 s · alternating uppercuts with foot shuffle 1 min · jump squats 30 s. Rest 1 min',
  'Round 4, finisher (3 min): jab-cross on bag or with dumbbells 1 min · dumbbell clean and press 1 min · side plank punches 30 s each side',
  'Cooldown (5 min): slow shadowboxing · forward fold · chest and shoulder stretch · cat-cow · deep breathing']},
 {id:'box-2',group:'Boxing',name:'Boxing workout 2 · Power, agility, endurance',type:'boxing',minutes:40,intensity:'hard',focus:'5 min warm-up, 3 rounds with 1 min rest, 5 min cooldown.',guide:[
  'Warm-up (5 min): jump rope 2 min · arm circles and shoulder rolls 30 s each · shadowboxing combos 2 min',
  'Round 1, power: jab-cross power combos 1 min · hook-hook-uppercut 1 min · dumbbell jab-cross 1 min · push-up + shoulder tap 1 min. Rest 1 min',
  'Round 2, agility: side steps or lateral hops 1 min · shadowboxing on the move 1 min · plank punches 1 min · burpee + jump punch 1 min. Rest 1 min',
  'Round 3, strength and endurance: dumbbell jab-cross 1 min · overhead dumbbell press 1 min · squat + uppercut 1 min · dumbbell deadlift to punch 1 min · nonstop shadowboxing 1 min',
  'Cooldown (5 min): slow shadowboxing · shoulder and arm cross stretch · cat-cow · child’s pose · deep breathing']}
];
