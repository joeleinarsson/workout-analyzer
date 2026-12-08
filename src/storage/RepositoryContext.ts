import { createContext, useContext } from 'react';
import type { WorkoutRepository } from './WorkoutRepository';

export const RepositoryContext = createContext<WorkoutRepository | null>(null);

export function useRepository(): WorkoutRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) throw new Error('useRepository must be used inside RepositoryProvider');
  return repository;
}
