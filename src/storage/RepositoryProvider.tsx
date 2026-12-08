import type { ReactNode } from 'react';
import { RepositoryContext } from './RepositoryContext';
import type { WorkoutRepository } from './WorkoutRepository';

export function RepositoryProvider({
  repository,
  children,
}: {
  repository: WorkoutRepository;
  children: ReactNode;
}) {
  return <RepositoryContext value={repository}>{children}</RepositoryContext>;
}
