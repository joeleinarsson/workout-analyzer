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
  const workouts = new Map<string, Workout>();
  const lastSetNumber = new Map<ExerciseEntry, number>();

  for (const row of rows) {
    const id = workoutId(source, row.startedAt, row.workoutName);
    let workout = workouts.get(id);
    if (!workout) {
      workout = {
        id,
        source,
        sourceFileName,
        importedAt,
        startedAt: row.startedAt,
        endedAt: row.endedAt,
        durationSec: row.durationSec,
        name: row.workoutName,
        notes: row.workoutNotes || undefined,
        exercises: [],
      };
      workouts.set(id, workout);
    }

    let exercise: ExerciseEntry | undefined = workout.exercises.at(-1);
    const previousSetNumber = exercise && lastSetNumber.get(exercise);
    const setNumberRestarted =
      row.sourceSetNumber !== undefined &&
      previousSetNumber !== undefined &&
      row.sourceSetNumber <= previousSetNumber;
    if (!exercise || exercise.name !== row.exerciseName || setNumberRestarted) {
      exercise = {
        name: row.exerciseName,
        notes: row.exerciseNotes || undefined,
        supersetId: row.supersetId || undefined,
        sets: [],
      };
      workout.exercises.push(exercise);
    }

    workout.notes ||= row.workoutNotes || undefined;
    exercise.notes ||= row.exerciseNotes || undefined;
    exercise.sets.push({ ...row.set, index: exercise.sets.length });
    if (row.sourceSetNumber !== undefined) lastSetNumber.set(exercise, row.sourceSetNumber);
  }

  return [...workouts.values()].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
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
