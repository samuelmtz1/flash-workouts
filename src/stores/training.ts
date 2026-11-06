import { create } from 'zustand';

import * as db from '@/lib/db';
import type { Routine, Session } from '@/lib/routine/model';

// Rutinas y sesiones en memoria, guardadas en IndexedDB. Son pocas (unas
// rutinas y cientos de sesiones), así que se cargan completas al abrir.
// Cada cambio se aplica primero en pantalla y después se guarda; si el
// guardado falla, `saveError` lo avisa.

type Status = 'idle' | 'loading' | 'ready' | 'error';

type TrainingState = {
  status: Status;
  routines: Routine[];
  sessions: Session[];
  activeRoutineId?: string;
  restMemory: Record<string, number>;
  saveError?: string;
  load: () => Promise<void>;
  saveRoutine: (routine: Routine) => Promise<void>;
  deleteRoutine: (id: string) => Promise<void>;
  setActiveRoutine: (id: string | undefined) => Promise<void>;
  saveSession: (session: Session) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  rememberRest: (exerciseKey: string, seconds: number) => Promise<void>;
  reset: () => Promise<void>;
};

const SAVE_ERROR = 'No se pudo guardar en este dispositivo. Revisa que el navegador permita guardar datos.';

export const useTraining = create<TrainingState>()((set, get) => {
  const persist = async (work: () => Promise<void>) => {
    try {
      await work();
      if (get().saveError) set({ saveError: undefined });
    } catch {
      set({ saveError: SAVE_ERROR });
    }
  };

  return {
    status: 'idle',
    routines: [],
    sessions: [],
    restMemory: {},

    load: async () => {
      if (get().status === 'loading' || get().status === 'ready') return;
      set({ status: 'loading' });
      try {
        const [routines, sessions, activeRoutineId, restMemory] = await Promise.all([
          db.getAll<Routine>('routines'),
          db.getAll<Session>('sessions'),
          db.getMeta<string>('activeRoutineId'),
          db.getMeta<Record<string, number>>('restMemory'),
        ]);
        routines.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
        set({ status: 'ready', routines, sessions, activeRoutineId, restMemory: restMemory ?? {} });
      } catch {
        set({ status: 'error' });
      }
    },

    saveRoutine: async (routine) => {
      const exists = get().routines.some((r) => r.id === routine.id);
      set((state) => ({
        routines: exists
          ? state.routines.map((r) => (r.id === routine.id ? routine : r))
          : [...state.routines, routine],
        // La primera rutina queda activa sin preguntar.
        activeRoutineId: state.activeRoutineId ?? routine.id,
      }));
      await persist(async () => {
        await db.put('routines', routine);
        await db.setMeta('activeRoutineId', get().activeRoutineId);
      });
    },

    deleteRoutine: async (id) => {
      set((state) => {
        const routines = state.routines.filter((r) => r.id !== id);
        const activeRoutineId = state.activeRoutineId === id ? routines[0]?.id : state.activeRoutineId;
        return { routines, activeRoutineId };
      });
      await persist(async () => {
        await db.remove('routines', id);
        await db.setMeta('activeRoutineId', get().activeRoutineId);
      });
    },

    setActiveRoutine: async (id) => {
      set({ activeRoutineId: id });
      await persist(() => db.setMeta('activeRoutineId', id));
    },

    saveSession: async (session) => {
      set((state) => {
        const exists = state.sessions.some((s) => s.id === session.id);
        return {
          sessions: exists
            ? state.sessions.map((s) => (s.id === session.id ? session : s))
            : [...state.sessions, session],
        };
      });
      await persist(() => db.put('sessions', session));
    },

    deleteSession: async (id) => {
      set((state) => ({ sessions: state.sessions.filter((s) => s.id !== id) }));
      await persist(() => db.remove('sessions', id));
    },

    rememberRest: async (exerciseKey, seconds) => {
      const restMemory = { ...get().restMemory, [exerciseKey]: seconds };
      set({ restMemory });
      await persist(() => db.setMeta('restMemory', restMemory));
    },

    reset: async () => {
      set({ routines: [], sessions: [], activeRoutineId: undefined, restMemory: {} });
      await persist(() => db.clearAll());
    },
  };
});

export function useActiveRoutine() {
  return useTraining((state) => state.routines.find((r) => r.id === state.activeRoutineId) ?? state.routines[0]);
}
