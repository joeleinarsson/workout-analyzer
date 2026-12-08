import type { SetType } from '../domain/types';
import { lbToKg, parseNumber } from '../domain/units';
import { rowError } from './rowError';
import type { CsvRow, FlatSetRow, WorkoutImporter } from './types';

const setTypes: Record<string, SetType> = { W: 'warmup', D: 'drop', F: 'failure' };

function parseStrongDate(date: string, timezone: string): Date {
  const offset = /\(([+-]\d{2}:\d{2})\)/.exec(timezone)?.[1] ?? '';
  return new Date(`${date.trim().replace(' ', 'T')}${offset}`);
}

function parseRow(row: CsvRow, i: number): FlatSetRow {
  const startedAt = parseStrongDate(row['Date'] ?? '', row['Timezone'] ?? '');
  if (Number.isNaN(startedAt.getTime())) throw rowError(i, `invalid date "${row['Date']}"`);

  const setLabel = (row['Set'] ?? '').trim().toUpperCase();
  const lbs = parseNumber(row['Weight (lbs)']);

  return {
    workoutName: row['Workout'] ?? '',
    startedAt,
    durationSec: parseNumber(row['Workout Duration (s)']),
    workoutNotes: row['Workout Notes'],
    exerciseName: row['Exercise'] ?? '',
    exerciseNotes: row['Exercise Notes'],
    supersetId: row['Group'],
    sourceSetNumber: parseNumber(setLabel),
    set: {
      type: setTypes[setLabel] ?? 'normal',
      weightKg: parseNumber(row['Weight (kg)']) ?? (lbs !== undefined ? lbToKg(lbs) : undefined),
      reps: parseNumber(row['Reps']),
      rpe: parseNumber(row['RPE']),
      distanceM: parseNumber(row['Distance (m)']),
      durationSec: parseNumber(row['Duration (s)']),
    },
  };
}

export const strongImporter: WorkoutImporter = {
  source: 'strong',
  label: 'Strong',
  detect: (headers) =>
    ['Date', 'Timezone', 'Workout', 'Exercise', 'Set', 'Reps'].every((h) => headers.includes(h)),
  parseRows: (rows) => rows.map(parseRow),
};
