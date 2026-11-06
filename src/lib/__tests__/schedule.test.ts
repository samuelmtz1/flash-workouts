import { describe, expect, it } from '@jest/globals';

import { matchExercise, searchLibrary } from '@/lib/library/match';
import { buildRoutine } from '@/lib/routine/build';
import type { Session } from '@/lib/routine/model';
import { parseRoutine } from '@/lib/routine/parse';
import { doneWeekdays, nextTrainingDate, plannedDay, weekInfo, weeklyGoal } from '@/lib/routine/schedule';
import { buildSteps, describeRx, uniqueExercises } from '@/lib/routine/steps';

const WEEKLY = `# Plan de prueba
Calendario: semanal
Inicio: 2026-10-28
Fase: Bloque 1, 4 semanas, descarga al final
Fase: Bloque 2, 4 semanas, descarga al final

## Módulo M1 · Tobillos
- Rodilla a la pared: 2x10/lado

## Lunes · Superior · Módulo M1
### A · superserie
- A1 Dominadas | 4x3-5 · descanso 2 min | 5x4-7
- A2 Fondos | 3x6-10 | —
### Core
- Plancha | 3x30 s

## Miércoles · Cardio
- Zona 2 | 30-40 min | 40-50 min
  S2: 35 min · trote 1 min, caminata 3
  S4: 3x10 min · suave
Módulo: M1

## Domingo · Descanso
`;

const ROTATION = `# Rotación
Día 1 · Empuje
Etapa I x3
• Press banca x 5
Día 2 · Tirón
Etapa I x3
• Remo x 8
Día 3 · Pierna
Etapa I x3
• Sentadilla x 5`;

const now = new Date(2026, 10, 2);
const weekly = buildRoutine(parseRoutine(WEEKLY), { id: 'w', name: '', source: WEEKLY, now });
const rotation = buildRoutine(parseRoutine(ROTATION), { id: 'r', name: '', source: ROTATION, now });

function session(dayId: string, finishedAt: string): Session {
  return {
    id: finishedAt,
    routineId: 'r',
    routineName: 'Rotación',
    dayId,
    dayName: '',
    phaseIndex: 0,
    deload: false,
    startedAt: finishedAt,
    finishedAt,
    plannedSets: 0,
    sets: [],
  };
}

describe('weekInfo', () => {
  it('lleva la fecha de inicio al lunes de esa semana', () => {
    expect(weekly.schedule).toEqual({ kind: 'weekly', startDate: '2026-10-26' });
  });

  it('calcula semana, fase y descarga', () => {
    expect(weekInfo(weekly, new Date(2026, 10, 2))).toMatchObject({ week: 2, phaseIndex: 0, deload: false });
    expect(weekInfo(weekly, new Date(2026, 10, 22))).toMatchObject({ week: 4, phaseIndex: 0, deload: true });
    expect(weekInfo(weekly, new Date(2026, 10, 23))).toMatchObject({ week: 5, phaseIndex: 1, weekInPhase: 1 });
  });

  it('distingue un plan que no empieza y uno terminado', () => {
    expect(weekInfo(weekly, new Date(2026, 9, 20))?.status).toBe('upcoming');
    expect(weekInfo(weekly, new Date(2026, 11, 21))?.status).toBe('finished');
    expect(weekInfo(rotation, now)).toBeNull();
  });
});

describe('plannedDay', () => {
  it('en semanal da el día de la semana o nada', () => {
    expect(plannedDay(weekly, new Date(2026, 10, 2), [])?.name).toBe('Lunes');
    expect(plannedDay(weekly, new Date(2026, 10, 3), [])).toBeNull();
    expect(nextTrainingDate(weekly, new Date(2026, 10, 2))?.day.name).toBe('Miércoles');
  });

  it('en rotación sigue al último día terminado y vuelve a empezar', () => {
    const [d1, d2, d3] = rotation.days;
    expect(plannedDay(rotation, now, [])?.id).toBe(d1!.id);
    expect(plannedDay(rotation, now, [session(d1!.id, '2026-11-01T10:00:00Z')])?.id).toBe(d2!.id);
    const sessions = [session(d2!.id, '2026-10-30T10:00:00Z'), session(d3!.id, '2026-11-01T10:00:00Z')];
    expect(plannedDay(rotation, now, sessions)?.id).toBe(d1!.id);
  });

  it('la meta semanal cuenta solo días con entrenamiento', () => {
    expect(weeklyGoal(weekly)).toBe(2);
    expect(weeklyGoal(rotation)).toBe(3);
  });

  it('marca los días de esta semana con sesión terminada', () => {
    const done = doneWeekdays(
      [session('x', new Date(2026, 10, 2, 18).toISOString()), session('x', new Date(2026, 10, 1, 18).toISOString())],
      new Date(2026, 10, 4),
    );
    expect([...done]).toEqual([0]);
  });
});

describe('buildSteps', () => {
  const monday = weekly.days[0]!;
  const wednesday = weekly.days[1]!;
  const ctx = { phaseIndex: 0, deload: false, deloadSets: 2 };

  it('pone el módulo primero con descanso corto', () => {
    const steps = buildSteps(weekly, monday, ctx);
    expect(steps.slice(0, 2).map((s) => [s.blockName, s.entry.name, s.restAfter])).toEqual([
      ['Módulo M1 · Tobillos', 'Rodilla a la pared', 30],
      ['Módulo M1 · Tobillos', 'Rodilla a la pared', 30],
    ]);
  });

  it('alterna la superserie y descansa completo al cerrar la ronda', () => {
    const steps = buildSteps(weekly, monday, ctx).filter((s) => s.blockName === 'A · superserie');
    expect(steps.map((s) => `${s.entry.label}-${s.setIndex + 1}-${s.restAfter}`)).toEqual([
      'A1-1-30',
      'A2-1-90',
      'A1-2-30',
      'A2-2-90',
      'A1-3-30',
      'A2-3-90',
      'A1-4-120',
    ]);
  });

  it('en descarga recorta las series y omite lo que no va en la fase', () => {
    const deload = buildSteps(weekly, monday, { ...ctx, deload: true }).filter((s) => s.blockName !== 'Core');
    expect(deload.filter((s) => s.entry.label === 'A1')).toHaveLength(2);
    const phase2 = buildSteps(weekly, monday, { ...ctx, phaseIndex: 1 });
    expect(phase2.some((s) => s.entry.label === 'A2')).toBe(false);
    expect(phase2.filter((s) => s.entry.label === 'A1')[0]!.targetText).toBe('4-7 reps');
  });

  it('usa la prescripción de la semana y el módulo al final', () => {
    const week2 = buildSteps(weekly, wednesday, { ...ctx, week: 2 });
    expect(week2.map((s) => [s.entry.name, s.targetText, s.note])).toEqual([
      ['Zona 2', '35 min', 'trote 1 min, caminata 3'],
      ['Rodilla a la pared', '10 reps', undefined],
      ['Rodilla a la pared', '10 reps', undefined],
    ]);
    const week4 = buildSteps(weekly, wednesday, { ...ctx, week: 4, deload: true, deloadSets: 1 });
    expect(week4.filter((s) => s.entry.name === 'Zona 2')).toHaveLength(3);
  });

  it('cuenta los ejercicios distintos aunque se repitan por ronda', () => {
    expect(uniqueExercises(buildSteps(weekly, monday, ctx)).map((s) => s.entry.name)).toEqual([
      'Rodilla a la pared',
      'Dominadas',
      'Fondos',
      'Plancha',
    ]);
  });

  it('describe la prescripción en una línea', () => {
    expect(describeRx({ sets: 3, target: { kind: 'reps', min: 8, max: 12 }, perSide: true })).toBe(
      '3 x 8-12 reps por lado',
    );
    expect(describeRx({ target: { kind: 'reps', min: 5 } }, 3)).toBe('3 x 5 reps');
    expect(describeRx(null)).toBe('No se hace en esta fase');
  });
});

describe('matchExercise', () => {
  it('encuentra la ficha por nombre, alias o el alias más largo', () => {
    expect(matchExercise('Dominadas')).toBe('pull-up');
    expect(matchExercise('Dominadas supinas (chin-ups) para bíceps')).toBe('chin-up');
    expect(matchExercise('Fondos tipo banco (tríceps) con pies elevados')).toBe('bench-dip');
    expect(matchExercise('Elevaciones de rodillas/piernas colgado')).toBe('hanging-leg-raise');
    expect(matchExercise('Dead Bug')).toBe('dead-bug');
    expect(matchExercise('Single Leg RDL sin peso')).toBe('single-leg-rdl');
  });

  it('no inventa una ficha cuando no hay coincidencia', () => {
    expect(matchExercise('Tríceps cuerda')).toBeUndefined();
    expect(matchExercise('Remo barra')).toBeUndefined();
  });

  it('filtra la biblioteca por músculo y texto', () => {
    const glutes = searchLibrary('', 'glutes');
    expect(glutes[0]!.primary).toContain('glutes');
    expect(searchLibrary('chin', null).map((e) => e.id)).toEqual(['chin-up']);
  });
});
