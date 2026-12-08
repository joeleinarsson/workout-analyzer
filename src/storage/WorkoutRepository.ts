import type { Workout } from '../domain/types';

export interface WorkoutRepository {
  saveMany(workouts: Workout[]): Promise<{ added: number; updated: number }>;
  listNewestFirst(): Promise<Workout[]>;
  get(id: string): Promise<Workout | undefined>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}
