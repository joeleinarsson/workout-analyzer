import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { DexieWorkoutRepository } from './storage/DexieWorkoutRepository';
import { RepositoryProvider } from './storage/RepositoryProvider';
import './index.css';

const repository = new DexieWorkoutRepository();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RepositoryProvider repository={repository}>
      <App />
    </RepositoryProvider>
  </StrictMode>,
);
