import Dexie, { liveQuery, type EntityTable } from 'dexie';
import type { Workout } from '../domain/types';
import type { WorkoutRepository } from './WorkoutRepository';

class WorkoutDatabase extends Dexie {
  workouts!: EntityTable<Workout, 'id'>;

  constructor() {
    super('workout-analyzer');
    this.version(1).stores({
      workouts: 'id, startedAt, source',
    });
  }
}

export class DexieWorkoutRepository implements WorkoutRepository {
  private readonly db = new WorkoutDatabase();

  async saveMany(workouts: Workout[]) {
    return this.db.transaction('rw', this.db.workouts, async () => {
      const existing = await this.db.workouts.bulkGet(workouts.map((w) => w.id));
      const updated = existing.filter((w) => w !== undefined).length;
      await this.db.workouts.bulkPut(workouts);
      return { added: workouts.length - updated, updated };
    });
  }

  listNewestFirst() {
    return this.db.workouts.orderBy('startedAt').reverse().toArray();
  }

  get(id: string) {
    return this.db.workouts.get(id);
  }

  async delete(id: string) {
    await this.db.workouts.delete(id);
  }

  async clear() {
    await this.db.workouts.clear();
  }

  watchNewestFirst(onChange: (workouts: Workout[]) => void, onError: (error: unknown) => void) {
    const subscription = liveQuery(() => this.listNewestFirst()).subscribe(onChange, onError);
    return () => subscription.unsubscribe();
  }

  watch(
    id: string,
    onChange: (workout: Workout | undefined) => void,
    onError: (error: unknown) => void,
  ) {
    const subscription = liveQuery(() => this.get(id)).subscribe(onChange, onError);
    return () => subscription.unsubscribe();
  }
}
