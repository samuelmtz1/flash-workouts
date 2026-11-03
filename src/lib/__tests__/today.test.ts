import { describe, expect, it } from '@jest/globals';

import { buildRoutine } from '@/lib/routine/build';
import { DEMO_ROUTINE } from '@/lib/routine/flashFormat';
import { parseRoutine } from '@/lib/routine/parse';
import { todayPlan } from '@/lib/routine/today';

describe('todayPlan en rotación', () => {
  const routine = buildRoutine(parseRoutine(DEMO_ROUTINE), {
    id: 'demo',
    name: '',
    source: DEMO_ROUTINE,
    now: new Date(2026, 10, 2),
  });

  it('empieza por el día 1 y deja elegir otro', () => {
    const plan = todayPlan(routine, new Date(2026, 10, 2), []);
    expect(plan.kind === 'train' && plan.day.name).toBe('Día 1');
    const other = todayPlan(routine, new Date(2026, 10, 2), [], routine.days[2]!.id);
    expect(other.kind === 'train' && other.day.name).toBe('Día 3');
  });
});

describe('todayPlan en calendario semanal', () => {
  const source = `# Semanal
Inicio: 2026-11-09
Fase: Base, 2 semanas
## Lunes · Fuerza
- Sentadilla 3x5
## Domingo · Descanso`;
  const routine = buildRoutine(parseRoutine(source), { id: 's', name: '', source, now: new Date(2026, 10, 2) });

  it('antes del inicio avisa cuándo empieza', () => {
    expect(todayPlan(routine, new Date(2026, 10, 2), [])).toEqual({ kind: 'upcoming', startDate: '2026-11-09' });
  });

  it('distingue día de entrenamiento, descanso y plan terminado', () => {
    expect(todayPlan(routine, new Date(2026, 10, 9), []).kind).toBe('train');
    const rest = todayPlan(routine, new Date(2026, 10, 15), []);
    expect(rest.kind === 'rest' && rest.next?.day.name).toBe('Lunes');
    expect(todayPlan(routine, new Date(2026, 10, 23), []).kind).toBe('finished');
  });
});
