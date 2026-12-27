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

  describe('splitting repeated blocks of the same exercise', () => {
    /** Set labels per block, for one exercise whose rows have Strong-style labels. */
    function blocks(...labels: (number | 'W' | 'D' | 'F')[]) {
      const types = { W: 'warmup', D: 'drop', F: 'failure' } as const;
      const rows = labels.map((label): FlatSetRow => {
        const numbered = typeof label === 'number';
        return {
          workoutName: 'Push',
          startedAt: start,
          exerciseName: 'Bench Press',
          sourceSetNumber: numbered ? label : undefined,
          set: { type: numbered ? 'normal' : types[label], notes: String(label) },
        };
      });
      const [workout] = groupRows(rows, 'strong', 'export.csv', new Date());
      return workout!.exercises.map((e) => e.sets.map((s) => s.notes).join(' '));
    }

    it('starts a new block when the set number restarts', () => {
      expect(blocks(1, 2, 1, 2)).toEqual(['1 2', '1 2']);
    });

    it('puts warmups before a restart in the new block', () => {
      expect(blocks('W', 1, 2, 'W', 'W', 1, 2)).toEqual(['W 1 2', 'W W 1 2']);
    });

    it('keeps warmups in the block when the numbering continues or ends', () => {
      expect(blocks(1, 'W', 2)).toEqual(['1 W 2']);
      expect(blocks(1, 2, 'W')).toEqual(['1 2 W']);
    });

    it('keeps drop and failure sets with the sets they follow', () => {
      expect(blocks(1, 'D', 2, 'F', 'W', 1, 'D')).toEqual(['1 D 2 F', 'W 1 D']);
    });

    it('does not look past the next exercise', () => {
      const bench = (n?: number): FlatSetRow => ({
        ...row('Bench Press', 80, 5),
        sourceSetNumber: n,
        set: { type: n === undefined ? 'warmup' : 'normal' },
      });
      const rows = [bench(1), bench(), { ...row('Dips', 0, 10), sourceSetNumber: 1 }];
      const [workout] = groupRows(rows, 'strong', 'export.csv', new Date());
      expect(workout!.exercises.map((e) => e.sets.length)).toEqual([2, 1]);
    });
  });
});
