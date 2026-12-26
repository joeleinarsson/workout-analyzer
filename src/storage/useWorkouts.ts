import { useCallback, useEffect, useState } from 'react';
import type { Workout } from '../domain/types';
import { useRepository } from './RepositoryContext';
import type { Unsubscribe } from './WorkoutRepository';

type Subscribe<T> = (
  onChange: (value: T) => void,
  onError: (error: unknown) => void,
) => Unsubscribe;

type Latest<T> = { subscribe: Subscribe<T> } & (
  { status: 'loaded'; value: T } | { status: 'failed'; error: unknown }
);

/** All workouts, newest first. `undefined` while loading. */
export function useWorkouts(): Workout[] | undefined {
  const repository = useRepository();
  const subscribe = useCallback<Subscribe<Workout[]>>(
    (onChange, onError) => repository.watchNewestFirst(onChange, onError),
    [repository],
  );
  return useSubscription(subscribe);
}

/** One workout. `undefined` while loading, `null` if it doesn't exist. */
export function useWorkout(id: string): Workout | null | undefined {
  const repository = useRepository();
  const subscribe = useCallback<Subscribe<Workout | null>>(
    (onChange, onError) => repository.watch(id, (w) => onChange(w ?? null), onError),
    [repository, id],
  );
  return useSubscription(subscribe);
}

/** `subscribe` must be memoised. Errors are thrown during render, for the error boundary. */
function useSubscription<T>(subscribe: Subscribe<T>): T | undefined {
  const [latest, setLatest] = useState<Latest<T>>();

  useEffect(
    () =>
      subscribe(
        (value) => setLatest({ subscribe, status: 'loaded', value }),
        (error) => setLatest({ subscribe, status: 'failed', error }),
      ),
    [subscribe],
  );

  // A result from a previous subscription (e.g. another workout id) counts as still loading.
  if (latest?.subscribe !== subscribe) return undefined;
  if (latest.status === 'failed') throw latest.error;
  return latest.value;
}
