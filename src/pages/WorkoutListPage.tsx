import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router';
import { volumeKg } from '../domain/units';
import { formatDateTime, formatDuration, formatWeight, sourceLabels } from '../format';
import { useRepository } from '../storage/RepositoryContext';

export function WorkoutListPage() {
  const repository = useRepository();
  const navigate = useNavigate();
  const workouts = useLiveQuery(() => repository.listNewestFirst(), [repository]);

  if (workouts === undefined) return <p>Loading…</p>;

  if (workouts.length === 0) {
    return (
      <div className="space-y-2">
        <h1 className="text-xl font-semibold">Sessions</h1>
        <p>
          No workouts yet.{' '}
          <Link to="/import" className="text-blue-600 underline">
            Import a CSV file
          </Link>{' '}
          to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Sessions ({workouts.length})</h1>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-neutral-300 text-neutral-500 dark:border-neutral-700">
          <tr>
            <th className="py-2 pr-4">Date</th>
            <th className="py-2 pr-4">Workout</th>
            <th className="py-2 pr-4">Source</th>
            <th className="py-2 pr-4">Duration</th>
            <th className="py-2 pr-4 text-right">Exercises</th>
            <th className="py-2 pr-4 text-right">Sets</th>
            <th className="py-2 text-right">Volume</th>
          </tr>
        </thead>
        <tbody>
          {workouts.map((w) => {
            const sets = w.exercises.flatMap((e) => e.sets);
            return (
              <tr
                key={w.id}
                onClick={() => navigate(`/workouts/${encodeURIComponent(w.id)}`)}
                className="cursor-pointer border-b border-neutral-200 hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-900"
              >
                <td className="py-2 pr-4 whitespace-nowrap">{formatDateTime(w.startedAt)}</td>
                <td className="py-2 pr-4">
                  <Link to={`/workouts/${encodeURIComponent(w.id)}`} className="font-medium">
                    {w.name}
                  </Link>
                </td>
                <td className="py-2 pr-4">{sourceLabels[w.source]}</td>
                <td className="py-2 pr-4">{formatDuration(w.durationSec)}</td>
                <td className="py-2 pr-4 text-right">{w.exercises.length}</td>
                <td className="py-2 pr-4 text-right">{sets.length}</td>
                <td className="py-2 text-right whitespace-nowrap">{formatWeight(volumeKg(sets))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
