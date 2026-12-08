import { format } from 'date-fns';
import type { SetEntry, WorkoutSource } from './domain/types';

export function formatDateTime(date: Date): string {
  return format(date, 'yyyy-MM-dd HH:mm');
}

export function formatWeight(kg: number | undefined): string {
  if (kg === undefined) return '–';
  return `${Math.round(kg * 100) / 100} kg`;
}

export function formatSetWeight(set: SetEntry): string {
  if (set.assistanceKg) return `BW − ${formatWeight(set.assistanceKg)}`;
  if (set.bodyweightKg !== undefined) return set.weightKg ? `BW + ${formatWeight(set.weightKg)}` : 'BW';
  return formatWeight(set.weightKg);
}

export function formatDuration(sec: number | undefined): string {
  if (sec === undefined) return '–';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const sourceLabels: Record<WorkoutSource, string> = {
  strong: 'Strong',
  hevy: 'Hevy',
  strengthlog: 'StrengthLog',
};
