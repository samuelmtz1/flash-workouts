// Modelo de datos. Biblioteca (lib/library), rutina (plantilla) y sesión
// (ejecución real) son entidades separadas: una rutina nombra ejercicios, una
// sesión registra lo que se hizo con ellos.

// Objetivo de una serie. "8-6-4" es una escalera: un valor por serie.
export type Target =
  | { kind: 'reps'; min: number; max?: number }
  | { kind: 'time'; seconds: number; maxSeconds?: number }
  | { kind: 'ladder'; unit: 'reps' | 'time'; values: number[] };

// Prescripción de un ejercicio en una fase.
export type Rx = {
  sets?: number;
  target?: Target;
  perSide?: boolean;
  restSeconds?: number;
  note?: string;
};

export type ExerciseEntry = {
  id: string;
  label?: string; // "A1", "P2": la etiqueta del coach, solo para mostrar
  name: string; // tal como viene en la rutina
  exerciseId?: string; // ficha de la biblioteca, si se reconoció
  // Una prescripción por fase. Con una sola, vale para todas. null = el
  // ejercicio no se hace en esa fase ("—" en el documento).
  rx: (Rx | null)[];
  // Prescripción de una semana concreta (S1, S2...), sobre todo en cardio e
  // intervalos. Reemplaza los campos que trae sobre la de la fase.
  byWeek?: Record<number, Rx>;
};

// Un ítem con varios ejercicios es una biserie: se alternan por ronda.
export type Item = { id: string; exercises: ExerciseEntry[] };

export type Block = {
  id: string;
  name: string;
  // Un bloque con moduleKey es una referencia a un módulo (M1): sus ejercicios
  // se insertan en ese punto del día.
  moduleKey?: string;
  rounds?: number; // "x3": series de cada ejercicio que no diga las suyas
  // straight: series seguidas por ejercicio. alternate: todos los ítems se
  // alternan por ronda (circuito o superserie).
  mode: 'straight' | 'alternate';
  note?: string;
  items: Item[];
};

export type Day = {
  id: string;
  name: string; // "Día 1", "Lunes"
  title?: string; // "Push strength", "Superior A"
  weekday?: number; // 0 = lunes ... 6 = domingo, solo en calendario semanal
  note?: string;
  blocks: Block[];
};

export type Module = { key: string; name: string; note?: string; items: Item[] };

export type Phase = { name: string; weeks: number; deloadLastWeek: boolean };

export type Schedule = { kind: 'rotation' } | { kind: 'weekly'; startDate: string }; // YYYY-MM-DD, lunes de la semana 1

export type Routine = {
  id: string;
  name: string;
  author?: string;
  note?: string;
  schedule: Schedule;
  phases: Phase[];
  deloadSets: number;
  restSeconds?: number; // descanso por defecto
  weekNotes: Record<number, string>; // "Semana 2: 4 series en principales"
  modules: Module[];
  days: Day[];
  source: string; // texto en formato Flash del que salió
  createdAt: string;
  updatedAt: string;
};

export type Pain = 'green' | 'yellow' | 'red';

export type CheckIn = {
  pain?: Pain;
  sleep?: 1 | 2 | 3 | 4 | 5;
  mood?: 1 | 2 | 3 | 4 | 5;
  note?: string;
};

export type SetLog = {
  stepKey: string; // entrada + número de serie, único dentro de la sesión
  entryId: string;
  exerciseKey: string; // nombre normalizado o id de biblioteca: une sesiones
  name: string;
  setIndex: number;
  reps?: number;
  seconds?: number;
  weightKg?: number;
  doneAt: string;
};

export type Session = {
  id: string;
  routineId: string;
  routineName: string;
  dayId: string;
  dayName: string;
  week?: number; // semana del plan (calendario semanal)
  phaseIndex: number;
  deload: boolean;
  startedAt: string;
  finishedAt?: string;
  plannedSets: number;
  sets: SetLog[];
  checkIn?: CheckIn;
};

export const DEFAULT_REST = 90;
export const DEFAULT_DELOAD_SETS = 2;
