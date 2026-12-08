import type { SetEntry, SetType } from '../domain/types';
import { formatSetWeight } from '../format';

const typeLabels: Record<SetType, string> = {
  normal: '',
  warmup: 'W',
  drop: 'D',
  failure: 'F',
};

export function SetTable({ sets }: { sets: SetEntry[] }) {
  const hasRpe = sets.some((s) => s.rpe !== undefined);
  const hasDistance = sets.some((s) => s.distanceM !== undefined);
  const hasDuration = sets.some((s) => s.durationSec !== undefined);
  const hasNotes = sets.some((s) => s.notes);

  let workingSetNumber = 0;

  return (
    <table className="w-full text-left text-sm">
      <thead className="text-neutral-500">
        <tr>
          <th className="py-1 pr-4">Set</th>
          <th className="py-1 pr-4 text-right">Weight</th>
          <th className="py-1 pr-4 text-right">Reps</th>
          {hasRpe && <th className="py-1 pr-4 text-right">RPE</th>}
          {hasDistance && <th className="py-1 pr-4 text-right">Distance</th>}
          {hasDuration && <th className="py-1 pr-4 text-right">Time</th>}
          {hasNotes && <th className="py-1">Notes</th>}
        </tr>
      </thead>
      <tbody>
        {sets.map((s, i) => {
          const label = s.type === 'warmup' ? 'W' : `${++workingSetNumber}${typeLabels[s.type]}`;
          return (
            <tr key={i}className={s.type === 'warmup' ? 'text-neutral-500' : ''}>
              <td className="py-1 pr-4">{label}</td>
              <td className="py-1 pr-4 text-right">{formatSetWeight(s)}</td>
              <td className="py-1 pr-4 text-right">{s.reps ?? '–'}</td>
              {hasRpe && <td className="py-1 pr-4 text-right">{s.rpe ?? ''}</td>}
              {hasDistance && (
                <td className="py-1 pr-4 text-right">
                  {s.distanceM !== undefined ? `${s.distanceM} m` : ''}
                </td>
              )}
              {hasDuration && (
                <td className="py-1 pr-4 text-right">
                  {s.durationSec !== undefined ? `${s.durationSec} s` : ''}
                </td>
              )}
              {hasNotes && <td className="py-1">{s.notes}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
