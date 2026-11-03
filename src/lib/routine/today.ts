import type { Day, Routine, Session } from '@/lib/routine/model';
import { isTrainingDay, nextTrainingDate, plannedDay, weekInfo, type WeekInfo } from '@/lib/routine/schedule';
import { buildSteps, type Step, type StepContext } from '@/lib/routine/steps';

export type TodayPlan =
  | { kind: 'upcoming'; startDate: string }
  | { kind: 'finished' }
  | { kind: 'rest'; day: Day | null; next: { date: Date; day: Day } | null; info: WeekInfo | null }
  | { kind: 'train'; day: Day; info: WeekInfo | null; ctx: StepContext; steps: Step[] };

// Semana, fase y descarga para una fecha. En una rotación no hay semanas.
export function contextFor(routine: Routine, date: Date): StepContext {
  const info = weekInfo(routine, date);
  if (!info || info.status !== 'active') {
    return { phaseIndex: info?.phaseIndex ?? 0, deload: false, deloadSets: routine.deloadSets };
  }
  return { phaseIndex: info.phaseIndex, deload: info.deload, deloadSets: routine.deloadSets, week: info.week };
}

export function todayPlan(routine: Routine, date: Date, sessions: readonly Session[], dayId?: string): TodayPlan {
  const info = weekInfo(routine, date);
  if (info?.status === 'upcoming' && routine.schedule.kind === 'weekly' && !dayId) {
    return { kind: 'upcoming', startDate: routine.schedule.startDate };
  }
  if (info?.status === 'finished' && !dayId) return { kind: 'finished' };
  const chosen = dayId ? routine.days.find((d) => d.id === dayId) : undefined;
  const day = chosen ?? plannedDay(routine, date, sessions);
  if (!day || !isTrainingDay(day, routine)) {
    return { kind: 'rest', day, next: nextTrainingDate(routine, date), info };
  }
  const ctx = contextFor(routine, date);
  return { kind: 'train', day, info, ctx, steps: buildSteps(routine, day, ctx) };
}
