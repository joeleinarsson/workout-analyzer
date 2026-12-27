import Papa from 'papaparse';
import type { Workout } from '../domain/types';
import { groupRows } from './groupRows';
import { detectImporter } from './registry';
import type { CsvRow, WorkoutImporter } from './types';

export interface CsvImportResult {
  importer?: WorkoutImporter;
  headers: string[];
  workouts: Workout[];
  errors: string[];
}

export function importCsv(
  text: string,
  fileName: string,
  importer?: WorkoutImporter,
  importedAt: Date = new Date(),
): CsvImportResult {
  // Hevy exports mix CRLF and LF. Papa Parse expects one line ending per file, and would otherwise
  // join the rows around the odd ones and drop the second row.
  const parsed = Papa.parse<CsvRow>(text.replaceAll('\r\n', '\n'), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });
  const headers = parsed.meta.fields ?? [];
  const errors = parsed.errors.map((e) =>
    e.row === undefined ? e.message : `Row ${e.row + 2}: ${e.message}`,
  );

  const chosen = importer ?? detectImporter(headers);
  if (!chosen) {
    return { headers, workouts: [], errors: [...errors, 'Could not recognise the file format.'] };
  }

  try {
    const rows = chosen.parseRows(parsed.data);
    return {
      importer: chosen,
      headers,
      workouts: groupRows(rows, chosen.source, fileName, importedAt),
      errors,
    };
  } catch (e) {
    return {
      importer: chosen,
      headers,
      workouts: [],
      errors: [...errors, e instanceof Error ? e.message : String(e)],
    };
  }
}
