import { describe, expect, it } from 'vitest';
import csv from './__fixtures__/strong.csv?raw';
import { importCsv } from './importCsv';

describe('Strong importer', () => {
  const result = importCsv(csv, 'strong.csv');
  const [push, legs] = result.workouts;

  it('detects the format', () => {
    expect(result.errors).toEqual([]);
    expect(result.importer?.source).toBe('strong');
  });

  it('applies the timezone offset to the start time', () => {
    expect(push!.startedAt.toISOString()).toBe('2026-06-02T16:00:00.000Z');
    expect(legs!.startedAt.toISOString()).toBe('2026-01-10T08:15:30.000Z');
  });

  it('reads workout fields', () => {
    expect(push).toMatchObject({ name: 'Push', durationSec: 3600, notes: 'Felt strong' });
  });

  it('splits an exercise into a new block when the set number restarts', () => {
    expect(push!.exercises.map((e) => e.name)).toEqual([
      'Bench Press (Barbell)',
      'Bench Press (Barbell)',
      'Lateral Raise (Dumbbell)',
      'Triceps Pushdown (Cable)',
    ]);
    expect(push!.exercises[0]!.sets.map((s) => s.type)).toEqual(['warmup', 'normal', 'normal']);
    expect(push!.exercises[0]!.notes).toBe('Pause reps');
    expect(push!.exercises[1]!.notes).toBe('Back-off');
  });

  it('reads set values and supersets', () => {
    expect(push!.exercises[0]!.sets[1]).toMatchObject({ weightKg: 80, reps: 5, rpe: 8 });
    expect(push!.exercises[2]!.supersetId).toBe('A');
    expect(legs!.exercises[0]!.sets[0]!.weightKg).toBe(102.5);
  });
});
