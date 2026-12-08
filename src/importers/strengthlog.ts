import type { SetType } from '../domain/types';
import { parseDurationSec, parseNumber } from '../domain/units';
import { rowError } from './rowError';
import type { CsvRow, FlatSetRow, WorkoutImporter } from './types';

function parseEpochMs(value: string | undefined): Date | undefined {
  const ms = parseNumber(value);
  return ms === undefined ? undefined : new Date(ms);
}

function isTrue(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === 'true';
}

function setType(row: CsvRow): SetType {
  if (isTrue(row['warmup'])) return 'warmup';
  if (isTrue(row['fail'])) return 'failure';
  return 'normal';
}

function parseRow(row: CsvRow, i: number): FlatSetRow {
  const startedAt = parseEpochMs(row['start']);
  if (!startedAt) throw rowError(i, `invalid start "${row['start']}"`);
  const endedAt = parseEpochMs(row['end']);

  return {
    workoutName: row['workout'] ?? '',
    startedAt,
    endedAt,
    durationSec: endedAt ? (endedAt.getTime() - startedAt.getTime()) / 1000 : undefined,
    workoutNotes: row['workoutComment'],
    exerciseName: row['exercise'] ?? '',
    supersetId: row['specialset'],
    set: {
      type: setType(row),
      weightKg: parseNumber(row['weight']) ?? parseNumber(row['extraWeight']),
      bodyweightKg: parseNumber(row['bodyweight']),
      assistanceKg: parseNumber(row['assistingWeight']),
      reps: parseNumber(row['reps']),
      durationSec: parseDurationSec(row['time']),
      notes: row['setComment'] || undefined,
    },
  };
}

export const strengthLogImporter: WorkoutImporter = {
  source: 'strengthlog',
  label: 'StrengthLog',
  detect: (headers) =>
    ['workout', 'start', 'end', 'exercise', 'weight', 'reps', 'warmup'].every((h) =>
      headers.includes(h),
    ),
  parseRows: (rows) => rows.map(parseRow),
};
