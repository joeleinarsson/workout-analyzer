import type { SetEntry, WorkoutSource } from '../domain/types';

export type CsvRow = Record<string, string>;

export interface FlatSetRow {
  workoutName: string;
  startedAt: Date;
  endedAt?: Date;
  durationSec?: number;
  workoutNotes?: string;
  exerciseName: string;
  exerciseNotes?: string;
  supersetId?: string;
  sourceSetNumber?: number;
  set: Omit<SetEntry, 'index'>;
}

export interface WorkoutImporter {
  source: WorkoutSource;
  label: string;
  detect(headers: string[]): boolean;
  parseRows(rows: CsvRow[]): FlatSetRow[];
}
