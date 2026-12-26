import type { Workout } from '../domain/types';

export type Unsubscribe = () => void;

export interface WorkoutRepository {
  saveMany(workouts: Workout[]): Promise<{ added: number; updated: number }>;
  listNewestFirst(): Promise<Workout[]>;
  get(id: string): Promise<Workout | undefined>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;

  /** Calls `onChange` with the current workouts, and again whenever they change. */
  watchNewestFirst(
    onChange: (workouts: Workout[]) => void,
    onError: (error: unknown) => void,
  ): Unsubscribe;

  /** Like `watchNewestFirst`, for one workout. Passes `undefined` if it doesn't exist. */
  watch(
    id: string,
    onChange: (workout: Workout | undefined) => void,
    onError: (error: unknown) => void,
  ): Unsubscribe;
}
