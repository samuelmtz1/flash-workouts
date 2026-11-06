import {
  DEFAULT_REST,
  type Block,
  type Day,
  type ExerciseEntry,
  type Item,
  type Routine,
  type Rx,
  type Target,
} from '@/lib/routine/model';
import { normalize } from '@/lib/routine/text';

// Convierte un día en la lista ordenada de series que se hacen en el
// entreno. Series seguidas por ejercicio; una biserie o un bloque en
// circuito se alternan por ronda.

export const INTRA_ROUND_REST = 30;

export type Step = {
  key: string;
  entry: ExerciseEntry;
  exerciseKey: string;
  blockName: string;
  setIndex: number; // desde 0
  setsTotal: number;
  kind: 'reps' | 'time';
  value?: number; // repeticiones o segundos de esta serie
  targetText: string; // "8-12 reps", "30 s"
  perSide: boolean;
  note?: string;
  restAfter: number;
  partner?: string; // en una biserie, con quién se alterna
};

export type StepContext = { phaseIndex: number; deload: boolean; deloadSets: number; week?: number };

export function exerciseKeyOf(entry: Pick<ExerciseEntry, 'exerciseId' | 'name'>) {
  return entry.exerciseId ?? normalize(entry.name);
}

// La prescripción de una fase. Con una sola columna vale para todas; si
// faltan columnas se usa la última; null = no se hace en esta fase.
export function rxFor(entry: ExerciseEntry, phaseIndex: number): Rx | null {
  if (entry.rx.length === 0) return {};
  if (entry.rx.length === 1) return entry.rx[0]!;
  const rx = entry.rx[Math.min(phaseIndex, entry.rx.length - 1)];
  return rx === undefined ? {} : rx;
}

function formatSeconds(seconds: number) {
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} min`;
  if (seconds > 90) return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min`;
  return `${seconds} s`;
}

export function describeTarget(target: Target | undefined, setIndex?: number): string {
  if (!target) return '';
  switch (target.kind) {
    case 'reps':
      return `${target.min}${target.max ? `-${target.max}` : ''} reps`;
    case 'time':
      return target.maxSeconds
        ? `${target.seconds}-${formatSeconds(target.maxSeconds)}`
        : formatSeconds(target.seconds);
    case 'ladder': {
      if (setIndex !== undefined && target.values[setIndex] !== undefined) {
        const v = target.values[setIndex]!;
        return target.unit === 'time' ? formatSeconds(v) : `${v} reps`;
      }
      return `${target.values.join('-')}${target.unit === 'time' ? ' s' : ' reps'}`;
    }
  }
}

// "4 x 8-12 reps por lado"
export function describeRx(rx: Rx | null, fallbackSets?: number): string {
  if (!rx) return 'No se hace en esta fase';
  const sets = rx.sets ?? fallbackSets ?? (rx.target?.kind === 'ladder' ? rx.target.values.length : undefined);
  const target = describeTarget(rx.target);
  const parts = [sets && target ? `${sets} x ${target}` : target || (sets ? `${sets} series` : '')];
  if (rx.perSide) parts.push('por lado');
  return parts.filter(Boolean).join(' ');
}

function stepValue(target: Target | undefined, setIndex: number) {
  if (!target) return undefined;
  if (target.kind === 'reps') return target.max ?? target.min;
  if (target.kind === 'time') return target.seconds;
  return target.values[setIndex] ?? target.values[target.values.length - 1];
}

type Planned = { entry: ExerciseEntry; rx: Rx; sets: number; rest: number; blockId: string };

export function buildSteps(routine: Routine, day: Day, ctx: StepContext): Step[] {
  const steps: Step[] = [];
  const defaultRest = routine.restSeconds ?? DEFAULT_REST;

  const plan = (entry: ExerciseEntry, rounds: number | undefined, isModule: boolean): Planned | null => {
    const base = rxFor(entry, ctx.phaseIndex);
    if (!base) return null;
    const week = ctx.week !== undefined ? entry.byWeek?.[ctx.week] : undefined;
    const rx: Rx = week ? { ...base, ...week, note: week.note ?? base.note } : base;
    let sets = rx.sets ?? rounds ?? (rx.target?.kind === 'ladder' ? rx.target.values.length : 1);
    // La descarga recorta las series, salvo en módulos y en lo que la semana
    // ya especifica (S4: 8x30 s).
    if (ctx.deload && !isModule && week?.sets === undefined) sets = Math.min(sets, ctx.deloadSets);
    // La movilidad de los módulos no necesita el descanso completo.
    const rest = rx.restSeconds ?? (isModule ? INTRA_ROUND_REST : defaultRest);
    return { entry, rx, sets, rest, blockId: '' };
  };

  // Alterna una lista de ejercicios por ronda: A1, B1, A2, B2...
  const alternate = (list: Planned[], blockName: string) => {
    const maxSets = Math.max(0, ...list.map((p) => p.sets));
    for (let round = 0; round < maxSets; round++) {
      const active = list.filter((p) => round < p.sets);
      active.forEach((p, i) => {
        const last = i === active.length - 1;
        const partner =
          list.length > 1
            ? list
                .filter((o) => o !== p)
                .map((o) => o.entry.name)
                .join(', ')
            : undefined;
        steps.push(makeStep(p, round, blockName, last ? p.rest : INTRA_ROUND_REST, partner));
      });
    }
  };

  const straight = (p: Planned, blockName: string) => {
    for (let set = 0; set < p.sets; set++) steps.push(makeStep(p, set, blockName, p.rest));
  };

  const makeStep = (p: Planned, setIndex: number, blockName: string, restAfter: number, partner?: string): Step => {
    const target = p.rx.target;
    return {
      key: `${p.blockId}:${p.entry.id}:${setIndex}`,
      entry: p.entry,
      exerciseKey: exerciseKeyOf(p.entry),
      blockName,
      setIndex,
      setsTotal: p.sets,
      kind: target?.kind === 'time' || (target?.kind === 'ladder' && target.unit === 'time') ? 'time' : 'reps',
      value: stepValue(target, setIndex),
      targetText: describeTarget(target, setIndex),
      perSide: Boolean(p.rx.perSide),
      note: p.rx.note,
      restAfter,
      partner,
    };
  };

  for (const block of expandModules(routine, day)) {
    const planItem = (item: Item) =>
      item.exercises
        .map((e) => plan(e, block.rounds, block.isModule))
        .filter((p): p is Planned => p !== null)
        .map((p) => ({ ...p, blockId: block.id }));
    if (block.mode === 'alternate') {
      alternate(block.items.flatMap(planItem), block.name);
      continue;
    }
    for (const item of block.items) {
      const list = planItem(item);
      if (list.length === 1) straight(list[0]!, block.name);
      else if (list.length > 1) alternate(list, block.name);
    }
  }
  return steps;
}

export type ExpandedBlock = Block & { isModule: boolean };

// Los bloques de un día con cada referencia a módulo reemplazada por sus
// ejercicios ("Módulo M2 · Hombros, codos y muñecas").
export function expandModules(routine: Pick<Routine, 'modules'>, day: Day): ExpandedBlock[] {
  return day.blocks.flatMap((block): ExpandedBlock[] => {
    if (!block.moduleKey) return [{ ...block, isModule: false }];
    const module = routine.modules.find((m) => m.key === block.moduleKey);
    if (!module) return [];
    const name = `Módulo ${module.key}${module.name ? ` · ${module.name}` : ''}`;
    return [{ id: block.id, name, mode: 'straight', note: module.note, items: module.items, isModule: true }];
  });
}

// Ejercicios distintos de un día, en orden (para el resumen y la lista).
export function uniqueExercises(steps: readonly Step[]) {
  const seen = new Map<string, Step>();
  for (const step of steps) {
    const key = step.key.slice(0, step.key.lastIndexOf(':'));
    if (!seen.has(key)) seen.set(key, step);
  }
  return [...seen.values()];
}
