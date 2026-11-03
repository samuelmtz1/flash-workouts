import { describe, expect, it } from '@jest/globals';

import { exercises } from '@/lib/library/exercises';
import { matchExercise } from '@/lib/library/match';
import { buildRoutine } from '@/lib/routine/build';
import { AI_INSTRUCTIONS, DEMO_ROUTINE } from '@/lib/routine/flashFormat';
import { parseRoutine } from '@/lib/routine/parse';
import { normalize } from '@/lib/routine/text';

const EM_DASH = /—/;

describe('biblioteca', () => {
  it('tiene ids únicos y fichas completas con fuentes', () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) {
      expect(e.cues.length).toBeGreaterThanOrEqual(3);
      expect(e.cues.length).toBeLessThanOrEqual(4);
      expect(e.mistakes.length).toBeGreaterThanOrEqual(1);
      expect(e.sources.length).toBeGreaterThanOrEqual(1);
      expect(e.primary.length + (e.otherMuscles?.length ?? 0)).toBeGreaterThan(0);
    }
  });

  it('cada nombre y alias lleva a su propia ficha', () => {
    for (const e of exercises) {
      for (const alias of [e.name, ...e.aliases]) expect([alias, matchExercise(alias)]).toEqual([alias, e.id]);
    }
  });

  it('no usa guiones largos ni emojis', () => {
    const text = JSON.stringify(exercises) + AI_INSTRUCTIONS + DEMO_ROUTINE;
    expect(EM_DASH.test(text)).toBe(false);
    expect(/\p{Extended_Pictographic}/u.test(text)).toBe(false);
  });
});

describe('rutina de ejemplo', () => {
  const parsed = parseRoutine(DEMO_ROUTINE);
  const routine = buildRoutine(parsed, { id: 'demo', name: '', source: DEMO_ROUTINE, now: new Date(2026, 10, 2) });

  it('se lee sin advertencias', () => {
    expect(parsed.warnings).toEqual([]);
    expect(routine.name).toBe('Rutina de ejemplo: cuerpo completo');
  });

  it('todos sus ejercicios tienen ficha', () => {
    const missing = routine.days
      .flatMap((d) => d.blocks.flatMap((b) => b.items.flatMap((i) => i.exercises)))
      .filter((e) => !e.exerciseId)
      .map((e) => normalize(e.name));
    expect(missing).toEqual([]);
  });
});
