import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from '@jest/globals';

import { buildRoutine } from '@/lib/routine/build';
import type { Session } from '@/lib/routine/model';
import { parseRoutine } from '@/lib/routine/parse';
import { lastSetsFor, liveSession, logSet, nextStepIndex, sessionVolumeKg, undoLastSet } from '@/lib/routine/sessions';
import { buildSteps } from '@/lib/routine/steps';
import { useTraining } from '@/stores/training';

// jsdom no trae structuredClone, que usa el simulador de IndexedDB. Los
// datos de la app son JSON, así que basta con esta copia.
globalThis.structuredClone ??= <T>(value: T): T => JSON.parse(JSON.stringify(value));

const SOURCE = `# Prueba
Día 1
Etapa x2
• Press banca x 5
• Remo x 8`;

const routine = buildRoutine(parseRoutine(SOURCE), { id: 'r1', name: '', source: SOURCE, now: new Date(2026, 10, 2) });
const day = routine.days[0]!;
const steps = buildSteps(routine, day, { phaseIndex: 0, deload: false, deloadSets: 2 });

function newSession(id: string, startedAt: string): Session {
  return {
    id,
    routineId: routine.id,
    routineName: routine.name,
    dayId: day.id,
    dayName: day.name,
    phaseIndex: 0,
    deload: false,
    startedAt,
    plannedSets: steps.length,
    sets: [],
  };
}

describe('operaciones de sesión', () => {
  it('registra series en orden, avanza y deshace', () => {
    let session = newSession('s1', '2026-11-02T18:00:00Z');
    expect(nextStepIndex(steps, session)).toBe(0);
    session = logSet(session, steps[0]!, { reps: 5, weightKg: 40 }, new Date('2026-11-02T18:01:00Z'));
    session = logSet(session, steps[1]!, { reps: 5, weightKg: 42.5 }, new Date('2026-11-02T18:03:00Z'));
    expect(nextStepIndex(steps, session)).toBe(2);
    expect(sessionVolumeKg(session)).toBe(412.5);
    session = undoLastSet(session);
    expect(session.sets.map((s) => s.weightKg)).toEqual([40]);
  });

  it('volver a marcar una serie la reemplaza', () => {
    let session = newSession('s1', '2026-11-02T18:00:00Z');
    session = logSet(session, steps[0]!, { reps: 5 }, new Date());
    session = logSet(session, steps[0]!, { reps: 4 }, new Date());
    expect(session.sets.map((s) => s.reps)).toEqual([4]);
  });

  it('busca la vez pasada en la última sesión terminada', () => {
    const old = { ...newSession('a', '2026-10-28T18:00:00Z'), finishedAt: '2026-10-28T19:00:00Z' };
    const recent = { ...newSession('b', '2026-10-30T18:00:00Z'), finishedAt: '2026-10-30T19:00:00Z' };
    const live = newSession('c', '2026-11-02T18:00:00Z');
    const sessions = [
      logSet(old, steps[0]!, { reps: 5, weightKg: 35 }, new Date()),
      logSet(recent, steps[0]!, { reps: 5, weightKg: 40 }, new Date()),
      logSet(live, steps[0]!, { reps: 5, weightKg: 45 }, new Date()),
    ];
    expect(lastSetsFor(sessions, steps[0]!.exerciseKey).map((s) => s.weightKg)).toEqual([40]);
    expect(liveSession(sessions)?.id).toBe('c');
  });
});

describe('store de entrenamiento con IndexedDB', () => {
  beforeEach(async () => {
    await useTraining.getState().reset();
    useTraining.setState({ status: 'idle' });
  });

  it('guarda la rutina, la deja activa y la recupera al recargar', async () => {
    await useTraining.getState().saveRoutine(routine);
    await useTraining.getState().saveSession(newSession('s1', '2026-11-02T18:00:00Z'));
    await useTraining.getState().rememberRest('press banca', 105);

    useTraining.setState({ status: 'idle', routines: [], sessions: [], activeRoutineId: undefined, restMemory: {} });
    await useTraining.getState().load();
    const state = useTraining.getState();
    expect(state.status).toBe('ready');
    expect(state.routines.map((r) => r.id)).toEqual(['r1']);
    expect(state.activeRoutineId).toBe('r1');
    expect(state.sessions.map((s) => s.id)).toEqual(['s1']);
    expect(state.restMemory).toEqual({ 'press banca': 105 });
    expect(state.saveError).toBeUndefined();
  });

  it('al borrar la rutina activa pasa a la siguiente', async () => {
    await useTraining.getState().saveRoutine(routine);
    await useTraining.getState().saveRoutine({ ...routine, id: 'r2' });
    await useTraining.getState().deleteRoutine('r1');
    expect(useTraining.getState().activeRoutineId).toBe('r2');
  });
});
