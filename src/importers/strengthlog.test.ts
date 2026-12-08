import { describe, expect, it } from 'vitest';
import csv from './__fixtures__/strengthlog.csv?raw';
import { importCsv } from './importCsv';

describe('StrengthLog importer', () => {
  const result = importCsv(csv, 'strengthlog.csv');
  const workout = result.workouts[0]!;
  const [curl, chins, backExt, plank] = workout.exercises;

  it('detects the format', () => {
    expect(result.errors).toEqual([]);
    expect(result.importer?.source).toBe('strengthlog');
    expect(result.workouts).toHaveLength(1);
  });

  it('reads epoch timestamps and the workout comment', () => {
    expect(workout.startedAt).toEqual(new Date(1780473600000));
    expect(workout.durationSec).toBe(3600);
    expect(workout.notes).toBe('Bra pass');
  });

  it('reads comma decimals, failure sets and set comments', () => {
    expect(curl!.sets[0]).toMatchObject({ weightKg: 12.5, reps: 10, type: 'normal' });
    expect(curl!.sets[1]).toMatchObject({ type: 'failure', notes: 'Sista tunga' });
  });

  it('reads bodyweight, assisted and timed sets', () => {
    expect(chins!.sets[0]).toMatchObject({ bodyweightKg: 80, assistanceKg: 20, reps: 8 });
    expect(backExt!.sets[0]).toMatchObject({ bodyweightKg: 80, weightKg: 10, type: 'warmup' });
    expect(plank!.sets[0]).toMatchObject({ durationSec: 75 });
  });
});
