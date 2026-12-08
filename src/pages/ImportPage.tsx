import { useState } from 'react';
import { Link } from 'react-router';
import { importCsv, type CsvImportResult } from '../importers/importCsv';
import { importers } from '../importers/registry';
import { useRepository } from '../storage/RepositoryContext';

interface PendingFile {
  name: string;
  text: string;
  result: CsvImportResult;
}

export function ImportPage() {
  const repository = useRepository();
  const [pending, setPending] = useState<PendingFile | null>(null);
  const [saved, setSaved] = useState<{ added: number; updated: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  async function loadFile(file: File) {
    const text = await file.text();
    setSaved(null);
    setPending({ name: file.name, text, result: importCsv(text, file.name) });
  }

  function overrideFormat(source: string) {
    if (!pending) return;
    const importer = importers.find((i) => i.source === source);
    setPending({ ...pending, result: importCsv(pending.text, pending.name, importer) });
  }

  async function save() {
    if (!pending) return;
    setSaved(await repository.saveMany(pending.result.workouts));
    setPending(null);
  }

  const result = pending?.result;
  const setCount = result?.workouts.reduce(
    (sum, w) => sum + w.exercises.reduce((s, e) => s + e.sets.length, 0),
    0,
  );

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Import</h1>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) void loadFile(file);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center ${
          dragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' : 'border-neutral-300 dark:border-neutral-700'
        }`}
      >
        <span className="font-medium">Drop a CSV export here, or click to choose a file</span>
        <span className="mt-1 text-sm text-neutral-500">
          Supported: {importers.map((i) => i.label).join(', ') || 'none yet'}
        </span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void loadFile(file);
            e.target.value = '';
          }}
        />
      </label>

      {pending && result && (
        <div className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <p className="font-medium">{pending.name}</p>

          <label className="block text-sm">
            Format:{' '}
            <select
              value={result.importer?.source ?? ''}
              onChange={(e) => overrideFormat(e.target.value)}
              className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"
            >
              <option value="" disabled>
                Not recognised – choose
              </option>
              {importers.map((i) => (
                <option key={i.source} value={i.source}>
                  {i.label}
                </option>
              ))}
            </select>
          </label>

          {result.workouts.length > 0 && (
            <p className="text-sm">
              Found {result.workouts.length} workouts with {setCount} sets.
            </p>
          )}

          {result.errors.length > 0 && (
            <ul className="list-disc pl-5 text-sm text-red-700 dark:text-red-400">
              {result.errors.slice(0, 10).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
              {result.errors.length > 10 && <li>…and {result.errors.length - 10} more</li>}
            </ul>
          )}

          {result.errors.length > 0 && result.workouts.length === 0 && (
            <p className="text-sm text-neutral-500">Headers found: {result.headers.join(', ')}</p>
          )}

          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={result.workouts.length === 0}
              className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
            >
              Import {result.workouts.length} workouts
            </button>
            <button
              onClick={() => setPending(null)}
              className="rounded px-3 py-1.5 text-sm hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {saved && (
        <p className="text-sm">
          Imported {saved.added} new workouts
          {saved.updated > 0 && `, updated ${saved.updated} already imported`}.{' '}
          <Link to="/" className="text-blue-600 underline">
            View sessions
          </Link>
        </p>
      )}
    </div>
  );
}
