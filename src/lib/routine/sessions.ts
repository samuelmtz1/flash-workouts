import type { Routine, Session, SetLog } from '@/lib/routine/model';
import type { Step } from '@/lib/routine/steps';

// Operaciones puras sobre sesiones: el store las guarda en IndexedDB.

export function liveSession(sessions: readonly Session[]): Session | undefined {
  return sessions.filter((s) => !s.finishedAt).sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
}

export function finishedSessions(sessions: readonly Session[]) {
  return sessions.filter((s) => s.finishedAt).sort((a, b) => (a.finishedAt! < b.finishedAt! ? 1 : -1));
}

// Series de la última sesión terminada que incluyó el ejercicio ("La vez pasada").
export function lastSetsFor(sessions: readonly Session[], exerciseKey: string, excludeId?: string): SetLog[] {
  for (const session of finishedSessions(sessions)) {
    if (session.id === excludeId) continue;
    const sets = session.sets.filter((s) => s.exerciseKey === exerciseKey);
    if (sets.length) return sets.sort((a, b) => a.setIndex - b.setIndex);
  }
  return [];
}

export function logSet(
  session: Session,
  step: Step,
  values: { reps?: number; seconds?: number; weightKg?: number },
  now: Date,
): Session {
  const log: SetLog = {
    stepKey: step.key,
    entryId: step.entry.id,
    exerciseKey: step.exerciseKey,
    name: step.entry.name,
    setIndex: step.setIndex,
    doneAt: now.toISOString(),
  };
  if (values.reps !== undefined) log.reps = values.reps;
  if (values.seconds !== undefined) log.seconds = values.seconds;
  if (values.weightKg !== undefined) log.weightKg = values.weightKg;
  return { ...session, sets: [...session.sets.filter((s) => s.stepKey !== step.key), log] };
}

export function undoLastSet(session: Session): Session {
  if (session.sets.length === 0) return session;
  const last = [...session.sets].sort((a, b) => (a.doneAt < b.doneAt ? 1 : -1))[0]!;
  return { ...session, sets: session.sets.filter((s) => s !== last) };
}

// Primera serie pendiente en el orden del día.
export function nextStepIndex(steps: readonly Step[], session: Session) {
  const done = new Set(session.sets.map((s) => s.stepKey));
  const index = steps.findIndex((step) => !done.has(step.key));
  return index === -1 ? steps.length : index;
}

export function sessionMinutes(session: Session) {
  if (!session.finishedAt) return 0;
  return Math.max(1, Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60000));
}

export function sessionVolumeKg(session: Session) {
  return session.sets.reduce((sum, s) => sum + (s.weightKg && s.reps ? s.weightKg * s.reps : 0), 0);
}

export function routineSessions(sessions: readonly Session[], routine: Pick<Routine, 'id'>) {
  return sessions.filter((s) => s.routineId === routine.id);
}
