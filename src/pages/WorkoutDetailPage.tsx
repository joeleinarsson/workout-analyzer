import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router';
import { SetTable } from '../components/SetTable';
import { volumeKg } from '../domain/units';
import { formatDateTime, formatDuration, formatWeight, sourceLabels } from '../format';
import { useRepository } from '../storage/RepositoryContext';

export function WorkoutDetailPage() {
  const { id } = useParams();
  const repository = useRepository();
  const navigate = useNavigate();
  const workout = useLiveQuery(async () => (id ? ((await repository.get(id)) ?? null) : null), [repository, id]);

  if (workout === undefined) return <p>Loading…</p>;
  if (workout === null) {
    return (
      <p>
        Workout not found.{' '}
        <Link to="/" className="text-blue-600 underline">
          Back to sessions
        </Link>
      </p>
    );
  }

  const allSets = workout.exercises.flatMap((e) => e.sets);

  async function handleDelete() {
    if (!workout || !confirm(`Delete "${workout.name}"?`)) return;
    await repository.delete(workout.id);
    navigate('/');
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-blue-600 underline">
          ← All sessions
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{workout.name}</h1>
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          <div>
            <dt className="inline">Started: </dt>
            <dd className="inline">{formatDateTime(workout.startedAt)}</dd>
          </div>
          <div>
            <dt className="inline">Duration: </dt>
            <dd className="inline">{formatDuration(workout.durationSec)}</dd>
          </div>
          <div>
            <dt className="inline">Volume: </dt>
            <dd className="inline">{formatWeight(volumeKg(allSets))}</dd>
          </div>
          <div>
            <dt className="inline">Source: </dt>
            <dd className="inline">
              {sourceLabels[workout.source]} ({workout.sourceFileName})
            </dd>
          </div>
        </dl>
        {workout.notes && <p className="mt-3 whitespace-pre-line">{workout.notes}</p>}
      </div>

      {workout.exercises.map((exercise, i) => (
        <section
          key={i}
          className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
        >
          <h2 className="font-semibold">
            {exercise.name}
            {exercise.supersetId && (
              <span className="ml-2 text-xs font-normal text-neutral-500">
                superset {exercise.supersetId}
              </span>
            )}
          </h2>
          {exercise.notes && (
            <p className="mt-1 text-sm whitespace-pre-line text-neutral-600 dark:text-neutral-400">
              {exercise.notes}
            </p>
          )}
          <div className="mt-2">
            <SetTable sets={exercise.sets} />
          </div>
        </section>
      ))}

      <button
        onClick={handleDelete}
        className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
      >
        Delete workout
      </button>
    </div>
  );
}
