# Implementation summary

Summary of the technical debt session on 2026-12-27, written by the agent (Claude). The remaining work is in [docs/plans/high-priority-debt.md](docs/plans/high-priority-debt.md).

| Commit    | Change                                                                 |
| --------- | ---------------------------------------------------------------------- |
| `41218e2` | Step 1: pages watch workouts through the repository, not Dexie hooks   |
| `0d2c937` | Step 2: warmups go in the right block when an exercise is repeated     |
| `e2558c1` | Saved the plan                                                         |
| `261235a` | Step 2b: read CSV files with mixed line endings; plan marked as paused |

## What technical debt did the agent identify?

### High priority

| Debt                                                                               | Status            |
| ---------------------------------------------------------------------------------- | ----------------- |
| Pages imported Dexie directly, bypassing `WorkoutRepository`                       | Fixed (step 1)    |
| Splitting repeated exercises could put warmups in the wrong block                  | Fixed (step 2)    |
| Workout ids depend on the browser's timezone, so a re-import can create duplicates | Not done (step 3) |
| `weightKg` means either total load or weight added to bodyweight                   | Not done (step 4) |
| A re-import replaces the whole workout, so future user edits would be lost         | Not done (step 5) |

Found later, during step 2: Hevy's export mixes `CRLF` and `LF` line endings, which made the import lose 112 sets. Fixed in step 2b.

### Medium priority (none fixed)

- Errors are handled inconsistently: one bad date rejects the whole file, while invalid numbers silently disappear.
- Row numbers in error messages can be wrong.
- The list page loads and renders every workout with all its sets.
- The `Workout` type is also the database schema.
- Storage, UI, formatting and error paths have no tests, and there is no CI config.

### Readability, small bugs and docs (none fixed)

- `ImportPage.tsx` does too much. `SetTable.tsx`, `units.ts` and the hash function in `groupRows.ts` have hard-to-read parts.
- Header detection, pound conversion, app labels and Tailwind styles are duplicated.
- `formatDuration` can show `60m` or `1h 60m`.
- Ctrl-clicking a workout in the list opens a new tab and also changes the current page.
- `CLAUDE.md` says `parse(rows)` instead of `parseRows`, and `FEATURES.md` lists deleting workouts as an idea although it exists.

## What did the agent want to do that Joel stopped?

1. **Commit without a review.** When told to start the plan, the agent tried to create a branch, implement step 1 and commit it in one command, and planned to carry on with one commit per step. Joel rejected the command before it ran, and asked for one step at a time with a check before each commit. He later chose to commit on `main`.
2. **Count bodyweight in training volume.** The agent recommended this in the plan. Joel said no, because there is no reliable bodyweight for each session. Only added weight will count, for now.
3. **Continue with step 3.** The agent offered to start on the timezone-independent ids. Joel chose to stop after step 2b.

## What did the agent miss?

- **The lost Hevy sets.** This was the only problem shown to be losing real data, and the first analysis didn't include it. That analysis only read the code. The problem surfaced when the agent compared real imports before and after step 2.
- **The cause of the lost sets.** The agent first blamed misplaced quotes and suggested a fresh export. Joel's question about which lines were affected led to the real cause: mixed line endings.
- **How much step 2 mattered.** The splitting bug was rated high, but it doesn't occur in Joel's current exports. The fix only protects future imports.
- **Checking its own work in step 1.** The agent handed it over without running any checks, since `CLAUDE.md` says Joel runs them. When Joel asked for them, they passed, but the new file had a formatting error. The agent then also ran the checks in later steps without being asked.
- **Tests for the new hooks.** `useWorkouts` and `useWorkout` have no automated tests. Step 5 only plans tests for the repository underneath them.

## Is the project runnable after the implementation?

**Yes.** Checked on commit `261235a`:

| Check               | Result                    |
| ------------------- | ------------------------- |
| `npm run typecheck` | Passed                    |
| `npm run lint`      | Passed                    |
| `npm test`          | 27 of 27 tests passed     |
| `npm run build`     | Succeeded                 |
| Dev server          | Starts and serves the app |

The app was also run in headless Chrome with an empty temporary profile and the made-up Hevy fixture. These all worked:

- The empty list, import page, list and workout page load.
- A CSV file can be imported, and its workouts show up in the list.
- A deleted workout disappears from the list without a reload.
- An unknown workout id shows "Workout not found".

Joel's real exports were only run through the import code, not the browser. All three are read without errors, and the Hevy file now gives 14,837 sets instead of 14,725.

**Before using it:**

- Run `npm install` on any other checkout, because `dexie-react-hooks` was removed.
- Workouts already in the browser lack the 112 Hevy sets until that file is imported again.
- Until step 3 is done, importing the same Hevy file from another timezone creates duplicates.
