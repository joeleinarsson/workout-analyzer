# Features

## Done
- [x] Import Strong CSV (current export format with Timezone/Group columns)
- [x] Import Hevy CSV
- [x] Import StrengthLog CSV (incl. bodyweight, assisted and timed sets)
- [x] List all training sessions
- [x] Session detail view (exercises, sets, weight, reps, RPE, notes)
- [x] Re-importing the same file doesn't create duplicates (deterministic ids)

## Next
- [ ] Reset data: delete all imported workouts (with a confirmation step)
- [ ] Duplicate / overlapping workouts on import: detect workouts from different apps that cover the same session, and let the user merge, keep one, or keep both
- [ ] Exercise view: current best for 1RM–12RM (actual and estimated)
- [ ] Rep-range history: pick a rep count in the exercise view and see when each new max weight was reached

## Ideas
- [ ] Export to each supported app's CSV format
- [ ] Exercise name mapping across apps ("Bench Press (Barbell)" = "Bench Press" = "Bänkpress"); StrengthLog exports Swedish names
- [ ] Import StrengthLog's per-workout `form` rating and per-set `max` flag (currently ignored)
- [ ] Support the older Strong export format (`Workout Name`, `Exercise Name`, `Set Order`, …)
- [ ] Backup / restore the whole database as JSON
- [ ] Charts: volume, estimated 1RM and frequency over time
- [ ] kg / lb display toggle
- [ ] Filter and search the session list (by date range, exercise, source app)
- [ ] Delete individual workouts / undo an import batch
- [ ] Installable PWA that works fully offline
- [ ] Optional backend storage (sync across devices)
