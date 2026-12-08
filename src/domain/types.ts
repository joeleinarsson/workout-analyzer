export type WorkoutSource = 'strong' | 'hevy' | 'strengthlog';

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

export interface SetEntry {
  index: number;
  type: SetType;
  weightKg?: number;
  bodyweightKg?: number;
  assistanceKg?: number;
  reps?: number;
  rpe?: number;
  distanceM?: number;
  durationSec?: number;
  notes?: string;
}

export interface ExerciseEntry {
  name: string;
  notes?: string;
  supersetId?: string;
  sets: SetEntry[];
}

export interface Workout {
  id: string;
  source: WorkoutSource;
  sourceFileName: string;
  importedAt: Date;
  startedAt: Date;
  endedAt?: Date;
  durationSec?: number;
  name: string;
  notes?: string;
  exercises: ExerciseEntry[];
}
