import type { ExerciseEntry, Workout, WorkoutSource } from '../domain/types';
import type { FlatSetRow } from './types';

export function workoutId(source: WorkoutSource, startedAt: Date, name: string): string {
  return `${source}-${startedAt.toISOString()}-${cyrb53(name).toString(36)}`;
}

export function groupRows(
  rows: FlatSetRow[],
  source: WorkoutSource,
  sourceFileName: string,
  importedAt: Date,
): Workout[] {
  const rowsByWorkout = new Map<string, FlatSetRow[]>();
  for (const row of rows) {
    const id = workoutId(source, row.startedAt, row.workoutName);
    const workoutRows = rowsByWorkout.get(id);
    if (workoutRows) workoutRows.push(row);
    else rowsByWorkout.set(id, [row]);
  }

  return [...rowsByWorkout]
    .map(([id, workoutRows]): Workout => {
      const first = workoutRows[0]!;
      return {
        id,
        source,
        sourceFileName,
        importedAt,
        startedAt: first.startedAt,
        endedAt: first.endedAt,
        durationSec: first.durationSec,
        name: first.workoutName,
        notes: workoutRows.find((r) => r.workoutNotes)?.workoutNotes,
        exercises: splitIntoExercises(workoutRows),
      };
    })
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
}

/**
 * Splits one workout's rows into exercise blocks. A new block starts when the exercise name
 * changes, or when the set numbers restart because the same exercise was added twice in a row.
 *
 * Sources without set numbers (StrengthLog) give no sign of a restart, so consecutive blocks of
 * the same exercise are merged into one.
 */
function splitIntoExercises(rows: FlatSetRow[]): ExerciseEntry[] {
  const exercises: ExerciseEntry[] = [];
  let current: ExerciseEntry | undefined;
  let lastSetNumber: number | undefined;

  rows.forEach((row, i) => {
    if (current?.name !== row.exerciseName || setNumbersRestart(rows, i, lastSetNumber)) {
      current = {
        name: row.exerciseName,
        notes: undefined,
        supersetId: row.supersetId || undefined,
        sets: [],
      };
      exercises.push(current);
      lastSetNumber = undefined;
    }

    current.notes ||= row.exerciseNotes || undefined;
    current.sets.push({ ...row.set, index: current.sets.length });
    lastSetNumber = row.sourceSetNumber ?? lastSetNumber;
  });

  return exercises;
}

/**
 * Whether the set numbers start over at row `i`. Strong labels warmups "W" instead of numbering
 * them, so an unnumbered warmup is judged by the next numbered set of the same exercise. Other
 * unnumbered sets (drop, failure) always belong to the block they follow.
 */
function setNumbersRestart(
  rows: FlatSetRow[],
  i: number,
  lastSetNumber: number | undefined,
): boolean {
  if (lastSetNumber === undefined) return false;

  const row = rows[i]!;
  if (row.sourceSetNumber !== undefined) return row.sourceSetNumber <= lastSetNumber;
  if (row.set.type !== 'warmup') return false;

  for (const next of rows.slice(i + 1)) {
    if (next.exerciseName !== row.exerciseName) return false;
    if (next.sourceSetNumber !== undefined) return next.sourceSetNumber <= lastSetNumber;
  }
  return false;
}

function cyrb53(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
