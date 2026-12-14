"""Build Era's trimmed exercise list from free-exercise-db (public domain),
applying audited muscle corrections. Usage: python3 -I build_db.py SRC OUT REPORT"""
import json,re,sys
src,out,report=sys.argv[1:4]
d=json.load(open(src))
changes=[]
def setm(x,p,s,why):
    p=list(dict.fromkeys(p)); s=[m for m in dict.fromkeys(s) if m not in p]
    if p!=x['primaryMuscles'] or s!=x['secondaryMuscles']:
        changes.append((x['name'],x['primaryMuscles'],x['secondaryMuscles'],p,s,why))
        x['primaryMuscles'],x['secondaryMuscles']=p,s
OVERRIDE={
 'Barbell Deadlift':(['hamstrings','glutes','lower back'],['quadriceps','forearms','lats','middle back','traps'],'Conventional deadlift is a hip-extension lift: glutes, hamstrings and spinal erectors are all prime movers.'),
 'Mountain Climbers':(['abdominals'],['quadriceps','shoulders','chest'],'Trunk stabilisation is the main demand; legs and shoulders assist.'),
 'Dumbbell Floor Press':(['chest','triceps'],['shoulders'],'A floor press is a chest press with a shortened range; chest and triceps share the work.'),
 'Hanging Leg Raise':(['abdominals'],['forearms'],'Hanging from the bar loads grip.'),
 'Kettlebell Thruster':(['shoulders','quadriceps'],['glutes','triceps'],'Thruster drives from a squat, so legs are a prime mover.'),
}
for x in d:
    n=x['name'];P=list(x['primaryMuscles']);S=list(x['secondaryMuscles'])
    if n in OVERRIDE:
        p,s,why=OVERRIDE[n];setm(x,p,s,why);continue
    if x['category']=='stretching':continue
    low=n.lower();why=[]
    jump=re.search(r'jump|hop|skip|bound',low)
    if x['category']=='plyometrics' and jump and P==['hamstrings']:
        P=['quadriceps','glutes'];S=['hamstrings']+S;why.append('jumps are driven by quads and glutes')
    if re.search(r'squat|lunge|step.?up|leg press',low) and 'quadriceps' in P and 'glutes' in S and not jump and 'sissy' not in low:
        P.append('glutes');why.append('glutes are a prime mover in squats, lunges and leg press')
    if re.search(r'deadlift|good morning|swing|hip thrust|glute bridge|pull.through',low) and 'glutes' in S:
        P.append('glutes');why.append('hip hinges and bridges are glute-dominant')
    if re.search(r'squat|deadlift|leg press|hip thrust|glute bridge|swing|good morning',low) and not re.search(r'calf|jump',low) and 'calves' in S:
        S=[m for m in S if m!='calves'];why.append('calves only stabilise here')
    if re.search(r'pull.?up|chin.?up|muscle.up',low) and 'lats' in P and 'forearms' not in P+S:
        S.append('forearms');why.append('hanging from a bar loads grip')
    if why:setm(x,P,S,'; '.join(why).capitalize()+'.')
    else:setm(x,P,S,'Removed duplicate muscle.')
cat={'strength':'s','powerlifting':'s','olympic weightlifting':'o','strongman':'m','plyometrics':'p','cardio':'c','stretching':'x'}
rows=[{'id':x['id'],'n':x['name'],'c':cat[x['category']],'e':x.get('equipment') or 'other','p':x['primaryMuscles'],'s':x['secondaryMuscles']} for x in d]
json.dump({'source':'free-exercise-db (github.com/yuhonas/free-exercise-db), public domain; muscle corrections documented in docs/exercise-data.md','exercises':rows},open(out,'w'),separators=(',',':'))
with open(report,'w') as f:
    for n,op,os_,p,s,why in changes:
        f.write(f"| {n} | {', '.join(op)} / {', '.join(os_) or '—'} | {', '.join(p)} / {', '.join(s) or '—'} | {why} |\n")
print(len(rows),'exercises;',len(changes),'corrected')
