import { describe, expect, it } from 'vitest';
import csv from './__fixtures__/hevy.csv?raw';
import { parseHevyDate } from './hevy';
import { importCsv } from './importCsv';

describe('Hevy importer', () => {
  const result = importCsv(csv, 'hevy.csv');
  const [upper, legs] = result.workouts;

  it('detects the format', () => {
    expect(result.errors).toEqual([]);
    expect(result.importer?.source).toBe('hevy');
    expect(result.workouts).toHaveLength(2);
  });

  it('parses local dates', () => {
    expect(parseHevyDate('3 Jun 2026, 17:30')).toEqual(new Date(2026, 5, 3, 17, 30));
    expect(parseHevyDate('not a date')).toBeUndefined();
  });

  it('reads workout fields', () => {
    expect(upper).toMatchObject({ name: 'Upper', durationSec: 2700, notes: 'Good session' });
    expect(legs!.notes).toBeUndefined();
  });

  it('reads sets', () => {
    const bench = upper!.exercises[0]!;
    expect(bench.notes).toBe('Slow eccentric');
    expect(bench.sets.map((s) => s.type)).toEqual(['warmup', 'normal', 'drop']);
    expect(bench.sets[1]).toMatchObject({ weightKg: 82.5, reps: 5, rpe: 8.5 });
  });

  it('reads cardio distance and duration', () => {
    expect(upper!.exercises[1]!.sets[0]).toMatchObject({ distanceM: 2500, durationSec: 900 });
  });
});
