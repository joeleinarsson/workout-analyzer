import { describe, expect, it } from 'vitest';
import { groupRows } from './groupRows';
import type { FlatSetRow } from './types';

const start = new Date('2026-01-05T07:30:00Z');

function row(exerciseName: string, weightKg: number, reps: number, workoutName = 'Push'): FlatSetRow {
  return { workoutName, startedAt: start, exerciseName, set: { type: 'normal', weightKg, reps } };
}

describe('groupRows', () => {
  it('groups consecutive rows into workouts and exercises', () => {
    const workouts = groupRows(
      [row('Bench Press', 80, 5), row('Bench Press', 80, 5), row('Dips', 0, 10)],
      'strong',
      'export.csv',
      new Date(),
    );

    expect(workouts).toHaveLength(1);
    expect(workouts[0]!.exercises.map((e) => e.name)).toEqual(['Bench Press', 'Dips']);
    expect(workouts[0]!.exercises[0]!.sets.map((s) => s.index)).toEqual([0, 1]);
  });

  it('gives the same id to the same workout across imports', () => {
    const a = groupRows([row('Squat', 100, 5)], 'hevy', 'a.csv', new Date());
    const b = groupRows([row('Squat', 100, 5)], 'hevy', 'b.csv', new Date());
    expect(a[0]!.id).toBe(b[0]!.id);
  });

  it('separates workouts with the same start but different names', () => {
    const workouts = groupRows(
      [row('Squat', 100, 5, 'Legs'), row('Bench Press', 80, 5, 'Push')],
      'strong',
      'export.csv',
      new Date(),
    );
    expect(workouts).toHaveLength(2);
  });
});
