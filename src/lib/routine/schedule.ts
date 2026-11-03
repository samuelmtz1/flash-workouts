import type { Day, Routine, Session } from '@/lib/routine/model';

// Fechas locales en formato AAAA-MM-DD: el día de entrenamiento es el del
// teléfono, no el de UTC.
export function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromISODate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

// 0 = lunes ... 6 = domingo.
export function weekdayOf(date: Date) {
  return (date.getDay() + 6) % 7;
}

export function mondayOf(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - weekdayOf(monday));
  return monday;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween(from: Date, to: Date) {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / DAY_MS);
}

export function totalWeeks(routine: Pick<Routine, 'phases'>) {
  return routine.phases.reduce((sum, phase) => sum + phase.weeks, 0);
}

export type WeekInfo = {
  week: number; // 1 en adelante; 0 o menos = todavía no empieza
  phaseIndex: number;
  weekInPhase: number;
  deload: boolean;
  status: 'upcoming' | 'active' | 'finished';
};

// Semana del plan y fase que le toca. Sin duración en las fases, el plan no
// termina y siempre está en la primera.
export function weekInfo(routine: Pick<Routine, 'phases' | 'schedule'>, date: Date): WeekInfo | null {
  if (routine.schedule.kind !== 'weekly') return null;
  const start = mondayOf(fromISODate(routine.schedule.startDate));
  const week = Math.floor(daysBetween(start, date) / 7) + 1;
  const total = totalWeeks(routine);
  if (week < 1) return { week, phaseIndex: 0, weekInPhase: 0, deload: false, status: 'upcoming' };
  if (total === 0) return { week, phaseIndex: 0, weekInPhase: week, deload: false, status: 'active' };
  if (week > total) {
    const last = routine.phases.length - 1;
    return { week, phaseIndex: last, weekInPhase: 0, deload: false, status: 'finished' };
  }
  let remaining = week;
  for (const [index, phase] of routine.phases.entries()) {
    if (remaining <= phase.weeks) {
      return {
        week,
        phaseIndex: index,
        weekInPhase: remaining,
        deload: phase.deloadLastWeek && remaining === phase.weeks,
        status: 'active',
      };
    }
    remaining -= phase.weeks;
  }
  return null;
}

// Fase por número de semana, para mostrar la línea de tiempo del plan.
export function phaseOfWeek(routine: Pick<Routine, 'phases'>, week: number) {
  let remaining = week;
  for (const [index, phase] of routine.phases.entries()) {
    if (remaining <= phase.weeks)
      return { phaseIndex: index, deload: phase.deloadLastWeek && remaining === phase.weeks };
    remaining -= phase.weeks;
  }
  return { phaseIndex: Math.max(0, routine.phases.length - 1), deload: false };
}

export function isTrainingDay(day: Day, routine: Pick<Routine, 'modules'>) {
  return day.blocks.some((b) =>
    b.moduleKey ? routine.modules.some((m) => m.key === b.moduleKey && m.items.length > 0) : b.items.length > 0,
  );
}

export function trainingDays(routine: Pick<Routine, 'days' | 'modules'>) {
  return routine.days.filter((day) => isTrainingDay(day, routine));
}

// El día que toca. Semanal: el del día de la semana (null si no hay nada
// definido). Rotación: el siguiente al último que se terminó.
export function plannedDay(routine: Routine, date: Date, sessions: readonly Session[]): Day | null {
  if (routine.schedule.kind === 'weekly') {
    return routine.days.find((day) => day.weekday === weekdayOf(date)) ?? null;
  }
  const days = trainingDays(routine);
  if (days.length === 0) return null;
  const last = sessions
    .filter((s) => s.routineId === routine.id && s.finishedAt)
    .sort((a, b) => (a.finishedAt! < b.finishedAt! ? 1 : -1))[0];
  if (!last) return days[0]!;
  const index = days.findIndex((day) => day.id === last.dayId);
  return days[(index + 1) % days.length]!;
}

// Próximo día con entrenamiento a partir de mañana (calendario semanal).
export function nextTrainingDate(routine: Routine, from: Date): { date: Date; day: Day } | null {
  if (routine.schedule.kind !== 'weekly') return null;
  for (let offset = 1; offset <= 7; offset++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    const day = routine.days.find((d) => d.weekday === weekdayOf(date));
    if (day && isTrainingDay(day, routine)) return { date, day };
  }
  return null;
}

// Días de la semana actual (0 = lunes) con al menos una sesión terminada.
export function doneWeekdays(sessions: readonly Session[], date: Date) {
  const monday = mondayOf(date);
  const done = new Set<number>();
  for (const session of sessions) {
    if (!session.finishedAt) continue;
    const finished = new Date(session.finishedAt);
    const offset = daysBetween(monday, finished);
    if (offset >= 0 && offset < 7) done.add(offset);
  }
  return done;
}

// Meta semanal: los días con entrenamiento de la rutina (en una rotación,
// su número de días, con tope de 7).
export function weeklyGoal(routine: Routine) {
  return Math.min(7, trainingDays(routine).length);
}
