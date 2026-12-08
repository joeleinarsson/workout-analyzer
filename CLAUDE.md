# workout-analyzer

Browser-only web app that imports strength-training CSV exports from workout apps (Strong, Hevy, StrengthLog, …), stores them locally and lets you browse sessions and, later, exercise stats.

## Stack
Vite + React 19 + TypeScript, React Router 7, Dexie (IndexedDB), Papa Parse, Tailwind CSS v4, date-fns, Vitest, ESLint + Prettier. Node 24 (`.nvmrc`).

## Commands
`npm run dev`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run format`, `npm run build`.
Joel runs these himself; Claude makes the change and names the relevant command.

## Architecture
- `src/domain/` – app-wide types (`Workout`, `ExerciseEntry`, `SetEntry`) and unit helpers. Weights are always stored in **kg**.
- `src/importers/` – one file per source app implementing `WorkoutImporter` (`detect(headers)`, `parse(rows)`), registered in `registry.ts`. Shared row grouping lives in `groupRows.ts`.
- `src/storage/` – `WorkoutRepository` interface; `DexieWorkoutRepository` is the only implementation today. UI code must go through the repository (via `useRepository()`), never import Dexie directly, so the backend can be swapped later.
- `src/pages/` – route components. `src/components/` – shared UI.
- Workout ids are deterministic (`source + startedAt + name`), so re-importing a file overwrites rather than duplicates.

## Adding a new app format
1. Put a real export in `samples/` and read it to confirm headers, delimiter, date format and units.
2. Add `src/importers/<app>.ts`, register it in `registry.ts`, add the source to `WorkoutSource`.
3. Add a small **made-up** fixture in `src/importers/__fixtures__/` and a `<app>.test.ts`.

## Rules
- `samples/` holds Joel's personal training data: gitignored, never committed, never copied into fixtures.
- Keep `docs/FEATURES.md` up to date: move items to Done when shipped, add new ideas when they come up.

## Decisions
- React Router 7 (not 8) and TypeScript 6 (not 7): typescript-eslint doesn't support TS 7 yet. Upgrade when it does.
- Joel's Strong and Hevy exports overlap on ~980 training days (2019–2026), so importing both currently duplicates most sessions.
