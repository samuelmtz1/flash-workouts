import { plural } from '@/lib/format';
import type { Routine } from '@/lib/routine/model';
import { totalWeeks, trainingDays, weekInfo } from '@/lib/routine/schedule';

// Una línea con el estado del calendario: "Semana 2 de 12 · Bloque 1".
export function scheduleSummary(routine: Routine, today: Date) {
  const days = trainingDays(routine).length;
  if (routine.schedule.kind === 'rotation') return `Rotación de ${plural(days, 'día', 'días')}`;
  const info = weekInfo(routine, today);
  const total = totalWeeks(routine);
  const base = `Semanal, ${plural(days, 'día', 'días')} de entrenamiento`;
  if (!info || total === 0) return base;
  if (info.status === 'upcoming') return `${base}. Todavía no empieza`;
  if (info.status === 'finished') return `${base}. Terminado`;
  const phase = routine.phases[info.phaseIndex]?.name;
  return `Semana ${info.week} de ${total}${phase ? ` · ${phase}` : ''}`;
}
