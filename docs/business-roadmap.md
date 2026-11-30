# Business roadmap

Planning targets for December 2026 and January 2027. Dates are adjustable, including marketplace review time.

## Priorities
1. Finish existing commitments.
2. Ship Arete DiaQuest before January: freeze scope, test, document, demo, submit/publish.
3. Rebuild Snowshino YouTube using Ravenskeep as flagship content.
4. Batch record and publish the UE5 with AI Udemy course in January.
5. Maintain Ravenskeep development, emphasizing playable, visually compelling milestones.

## December
- [ ] Nov 30–Dec 6: close existing commitments; audit Arete launch requirements; publish comeback video.
- [ ] Dec 7–13: Arete testing and documentation; record showcase; Ravenskeep devlog.
- [ ] Dec 14–20: submit/publish Arete; promote; start course recording.
- [ ] Dec 21–31: batch record course; publish Ravenskeep content; address launch feedback.

## Weekly allocation (planning assumption)
Arete 8h; Ravenskeep 5h; YouTube 4h; Udemy 3h. Redistribute Arete time after shipping. Scale to available capacity.

## February 1 targets
- [ ] Arete released
- [ ] Udemy published
- [ ] Eight long-form videos and 24 shorts
- [ ] Consistent Ravenskeep progress
- [ ] Track product revenue

## Content pipeline
One weekly story-driven devlog and three shorts from the same capture session. Show result, problem, process, payoff. Ideas: abyss village reveal, directional combat, weather and farming, atmospheric exploration. Track idea, hook, project, format, footage, script, status, publish date, URL, views and watch time. Only make claims demonstrated by the current build.

## Era mobile navigation (revised)
Persistent bottom navigation, exactly five destinations in this order, using consistent outline icons and short labels:
1. Physical (dumbbell): gym plans, workouts, climbing, physical goals, progress and personal records. Preserve existing functionality.
2. Nutrition (utensils): meal plans, recipes, macros, groceries and food tracking. Preserve existing functionality.
3. Boards (kanban): general-purpose Trello-style personal workspace for notes, ideas and tasks. WIP; start with editable boards, columns and cards, descriptions and checklists. Do not overbuild until requirements are settled.
4. Videos (play/video): Snowshino YouTube channel overall, not just Ravenskeep. Dashboard, content calendar, idea bank, long-form and short-form filters, scripts/hooks, capture checklist, thumbnails, publishing status and manual analytics. Pipeline: Idea, Ready, Recorded, Editing, Scheduled, Published.
5. Studio (building): Arete Studios company dashboard, roadmap, projects, product releases, milestones, revenue and goals. Include the roadmap above; projects include Ravenskeep, Arete DiaQuest and Udemy. Cross-link video plans rather than duplicate them.

Use existing design system and navigation architecture. Keep each tab's state when switching where practical. Respect mobile safe areas, accessible labels and touch targets; do not add extra primary tabs. Default to Physical unless existing app preferences dictate otherwise. Boards is a provisional label and scope. Studio overview shows top three actions, deadlines and weekly progress. Roadmap supports editable milestones, deadlines, checklists and status. Revenue supports manual entries by product, date, amount and currency. Store actual personal/business data locally or in authenticated private storage; never commit private records to this public repository. Use existing persistence and test navigation, edits, persistence, and regression behavior. This document is a specification, not a deployed feature.
