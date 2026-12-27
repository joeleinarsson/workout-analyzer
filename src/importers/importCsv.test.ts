import { describe, expect, it } from 'vitest';
import { importCsv } from './importCsv';

describe('importCsv', () => {
  it('reads every row when a file mixes CRLF and LF line endings', () => {
    const csv =
      'title,start_time,end_time,exercise_title,exercise_notes,set_index,set_type,weight_kg,reps\r\n' +
      'Upper,"3 Jun 2026, 17:30","3 Jun 2026, 18:15",Bench Press,"Slow\r\nPaused",0,normal,80,5\r\n' +
      'Upper,"3 Jun 2026, 17:30","3 Jun 2026, 18:15",Bench Press,,1,normal,80,4\n' +
      'Legs,"1 Jun 2026, 07:05","1 Jun 2026, 08:00",Squat,,0,normal,100,5\r\n' +
      'Legs,"1 Jun 2026, 07:05","1 Jun 2026, 08:00",Squat,,1,normal,100,4\r\n';

    const { errors, workouts } = importCsv(csv, 'hevy.csv');

    expect(errors).toEqual([]);
    expect(workouts.map((w) => w.name)).toEqual(['Upper', 'Legs']);
    const [bench, squat] = workouts.map((w) => w.exercises[0]!);
    expect(bench!.sets.map((s) => s.reps)).toEqual([5, 4]);
    expect(bench!.notes).toBe('Slow\nPaused');
    expect(squat!.sets.map((s) => s.reps)).toEqual([5, 4]);
  });
});
