import type { MuscleId } from '@/lib/muscles';

export type Category = 'strength' | 'power' | 'core' | 'mobility' | 'conditioning';

export const categoryLabels: Record<Category, string> = {
  strength: 'Fuerza',
  power: 'Potencia',
  core: 'Core',
  mobility: 'Movilidad',
  conditioning: 'Acondicionamiento',
};

export type Source = { name: string; url?: string };

export type LibraryExercise = {
  id: string;
  name: string; // español
  aliases: string[]; // inglés y variantes con las que aparece en las rutinas
  category: Category;
  primary: MuscleId[];
  secondary: MuscleId[];
  // Músculos que el mapa no dibuja (tibial anterior, serrato, manguito rotador).
  otherMuscles?: string[];
  equipment: string;
  cues: string[];
  mistakes: string[];
  sources: Source[];
};
