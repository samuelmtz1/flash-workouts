import { exercises } from '@/lib/library/exercises';
import type { LibraryExercise } from '@/lib/library/types';
import type { MuscleId } from '@/lib/muscles';
import { normalize } from '@/lib/routine/text';

// "Elevaciones de rodillas/piernas" -> "elevaciones de rodillas piernas".
function key(text: string) {
  return normalize(text).replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
}

const index = exercises.flatMap((exercise) =>
  [exercise.name, ...exercise.aliases].map((alias) => ({ key: key(alias), id: exercise.id })),
);

// La ficha que corresponde a un nombre de la rutina: coincidencia exacta o,
// si no, el alias más largo contenido como palabras completas.
// "Dominadas supinas (chin-ups) para bíceps" -> chin-up.
export function matchExercise(name: string): string | undefined {
  const target = key(name);
  if (!target) return undefined;
  const exact = index.find((entry) => entry.key === target);
  if (exact) return exact.id;
  const padded = ` ${target} `;
  let best: { key: string; id: string } | undefined;
  for (const entry of index) {
    if (padded.includes(` ${entry.key} `) && (!best || entry.key.length > best.key.length)) best = entry;
  }
  return best?.id;
}

// Búsqueda de Explorar: por nombre o alias, y por músculo principal.
export function searchLibrary(query: string, muscle: MuscleId | null): LibraryExercise[] {
  const q = key(query);
  return exercises
    .filter((exercise) => !muscle || exercise.primary.includes(muscle) || exercise.secondary.includes(muscle))
    .filter((exercise) => !q || [exercise.name, ...exercise.aliases].some((alias) => key(alias).includes(q)))
    .sort((a, b) => {
      if (muscle) {
        const pa = a.primary.includes(muscle) ? 0 : 1;
        const pb = b.primary.includes(muscle) ? 0 : 1;
        if (pa !== pb) return pa - pb;
      }
      return a.name.localeCompare(b.name, 'es');
    });
}
