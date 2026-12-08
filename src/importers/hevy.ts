import type { SetType } from '../domain/types';
import { lbToKg, parseNumber } from '../domain/units';
import { rowError } from './rowError';
import type { CsvRow, FlatSetRow, WorkoutImporter } from './types';

const KM_PER_MILE = 1.609344;

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const setTypes: Record<string, SetType> = {
  warmup: 'warmup',
  dropset: 'drop',
  failure: 'failure',
};

export function parseHevyDate(value: string): Date | undefined {
  const m = /^(\d{1,2}) (\w{3})\w* (\d{4}),? (\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return undefined;
  const [, day, month, year, hour, minute] = m;
  const monthIndex = months.indexOf(month!.toLowerCase());
  if (monthIndex === -1) return undefined;
  return new Date(Number(year), monthIndex, Number(day), Number(hour), Number(minute));
}

function parseRow(row: CsvRow, i: number): FlatSetRow {
  const startedAt = parseHevyDate(row['start_time'] ?? '');
  if (!startedAt) throw rowError(i, `invalid start_time "${row['start_time']}"`);
  const endedAt = parseHevyDate(row['end_time'] ?? '');

  const lbs = parseNumber(row['weight_lbs']);
  const km = parseNumber(row['distance_km']);
  const miles = parseNumber(row['distance_miles']);
  const distanceKm = km ?? (miles !== undefined ? miles * KM_PER_MILE : undefined);

  return {
    workoutName: row['title'] ?? '',
    startedAt,
    endedAt,
    durationSec: endedAt ? (endedAt.getTime() - startedAt.getTime()) / 1000 : undefined,
    workoutNotes: row['description'],
    exerciseName: row['exercise_title'] ?? '',
    exerciseNotes: row['exercise_notes'],
    supersetId: row['superset_id'],
    sourceSetNumber: parseNumber(row['set_index']),
    set: {
      type: setTypes[(row['set_type'] ?? '').trim().toLowerCase()] ?? 'normal',
      weightKg: parseNumber(row['weight_kg']) ?? (lbs !== undefined ? lbToKg(lbs) : undefined),
      reps: parseNumber(row['reps']),
      rpe: parseNumber(row['rpe']),
      distanceM: distanceKm !== undefined ? distanceKm * 1000 : undefined,
      durationSec: parseNumber(row['duration_seconds']),
    },
  };
}

export const hevyImporter: WorkoutImporter = {
  source: 'hevy',
  label: 'Hevy',
  detect: (headers) =>
    ['title', 'start_time', 'exercise_title', 'set_index', 'set_type'].every((h) =>
      headers.includes(h),
    ),
  parseRows: (rows) => rows.map(parseRow),
};
