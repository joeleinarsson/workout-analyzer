# Plan: fix the five "high" debt items

Steps 2–5 change stored data, so ship them together and re-import only once. Each step is its own commit on `main`, made only after Joel has checked it.

**Status (2026-12-27):** paused after step 2b. Step 3 is next.

## 1. Close the storage leak (done)
- `src/storage/WorkoutRepository.ts`: add `watchNewestFirst` and `watch(id)`; each takes change and error callbacks and returns an unsubscribe function.
- `src/storage/DexieWorkoutRepository.ts`: implement them with Dexie's `liveQuery`.
- `src/storage/useWorkouts.ts` (new): `useWorkouts()` and `useWorkout(id)` hooks.
- `src/pages/WorkoutListPage.tsx`, `WorkoutDetailPage.tsx`: use the hooks instead of `useLiveQuery`.
- `eslint.config.js`: forbid Dexie imports outside `src/storage/`. `package.json`: remove `dexie-react-hooks`.

## 2. Make exercise splitting reliable (done)
- `src/importers/groupRows.ts`: move splitting into a named, commented function. A warmup after a numbered set starts a new block only if the next numbered set restarts; drop and failure sets stay put.
- `src/importers/groupRows.test.ts`: cover warmup-first second blocks, mid-exercise warmups, and drop/failure sets.
- StrengthLog has no set numbers, so its repeated blocks still merge. Document this rather than guess.

## 2b. Read files with mixed line endings (done)
- Hevy's export mixes `CRLF` and `LF`, so 112 sets in the sample file are joined to the row before and lost.
- `src/importers/importCsv.ts`: normalise line endings before parsing.
- `src/importers/importCsv.test.ts` (new): cover a file with mixed line endings.

## 3. Make ids independent of the browser's timezone
- `src/importers/types.ts`: add `startedAtKey` to `FlatSetRow`: the start time as written in the file.
- `src/importers/strong.ts`, `hevy.ts`, `strengthlog.ts`: fill it in (normalised local time, or epoch for StrengthLog).
- `src/importers/groupRows.ts`: build ids from it. Test that ids match across two timezones.
- Hevy's displayed times still assume the browser's timezone, because the file contains none.

## 4. Give weight one meaning
- `src/domain/types.ts`: `weightKg` is external load only; new `addedWeightKg` is weight added to bodyweight.
- `src/importers/strengthlog.ts`: map `weight` and `extraWeight` separately.
- `src/domain/units.ts`, `units.test.ts`: `volumeKg` counts `weightKg`, or `addedWeightKg` for bodyweight sets. Bodyweight and assistance are left out, so today's totals don't change.
- `src/format.ts`: show `BW + x` from `addedWeightKg`.

## 5. Clear old data, and protect future edits
- `src/storage/DexieWorkoutRepository.ts`: add database version 2, which just clears old workouts, with no data conversion. You then re-import your CSVs.
- `src/storage/DexieWorkoutRepository.test.ts` (new): test the upgrade, re-import and watching. Needs `fake-indexeddb` as a dev dependency.
- `CLAUDE.md`: record the rule that imports may overwrite `Workout`, so user edits go in a separate table keyed by workout id. Build that table with the first edit feature.

## Check
- You run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`, then re-import each app's file twice: the second run should add 0.
- After step 2b, `samples/hevy.csv` should give 14,837 sets and no errors (14,725 and 112 before).

## Decided
- Old workouts are cleared on upgrade and re-imported from CSV; no migration. Workouts you deleted will return.
- Volume counts only the added weight on bodyweight sets, because bodyweight per session isn't reliable. This may change later.
