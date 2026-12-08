import { hevyImporter } from './hevy';
import { strengthLogImporter } from './strengthlog';
import { strongImporter } from './strong';
import type { WorkoutImporter } from './types';

export const importers: WorkoutImporter[] = [strongImporter, hevyImporter, strengthLogImporter];

export function detectImporter(headers: string[]): WorkoutImporter | undefined {
  return importers.find((importer) => importer.detect(headers));
}
