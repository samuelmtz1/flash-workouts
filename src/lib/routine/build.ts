import { matchExercise } from '@/lib/library/match';
import type { Item, Routine } from '@/lib/routine/model';
import type { ParsedRoutine } from '@/lib/routine/parse';
import { mondayOf, toISODate } from '@/lib/routine/schedule';

function withLibrary(items: Item[]): Item[] {
  return items.map((item) => ({
    ...item,
    exercises: item.exercises.map((entry) => {
      const exerciseId = matchExercise(entry.name);
      return exerciseId ? { ...entry, exerciseId } : entry;
    }),
  }));
}

// Pasa lo que entendió el lector a una rutina guardable: le pone nombre,
// fecha de inicio (el lunes de esa semana) y enlaza cada ejercicio con su ficha.
export function buildRoutine(
  parsed: ParsedRoutine,
  options: { id: string; name: string; startDate?: string; source: string; now: Date; createdAt?: string },
): Routine {
  const now = options.now.toISOString();
  const startIso = options.startDate ?? parsed.startDate ?? toISODate(options.now);
  const [y, m, d] = startIso.split('-').map(Number);
  const start = toISODate(mondayOf(new Date(y!, m! - 1, d!)));
  return {
    id: options.id,
    name: options.name.trim() || parsed.name || 'Mi rutina',
    author: parsed.author,
    note: parsed.note,
    schedule: parsed.scheduleKind === 'weekly' ? { kind: 'weekly', startDate: start } : { kind: 'rotation' },
    phases: parsed.phases,
    deloadSets: parsed.deloadSets,
    restSeconds: parsed.restSeconds,
    weekNotes: parsed.weekNotes,
    modules: parsed.modules.map((module) => ({ ...module, items: withLibrary(module.items) })),
    days: parsed.days.map((day) => ({
      ...day,
      blocks: day.blocks.map((block) => ({ ...block, items: withLibrary(block.items) })),
    })),
    source: options.source,
    createdAt: options.createdAt ?? now,
    updatedAt: now,
  };
}

export function newId() {
  const random = globalThis.crypto?.randomUUID?.();
  return random ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
