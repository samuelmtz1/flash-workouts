// Grupos musculares del mapa y sus trazos (viewBox 240 x 432). Los trazos
// parten del atlas del kit FLASH V3; trapecio, antebrazos, oblicuos,
// aductores y zona lumbar son nuevos. Es una ilustración simplificada, no un
// diagrama anatómico.

export type MuscleId =
  | 'traps'
  | 'shoulders'
  | 'chest'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'lats'
  | 'lowerBack'
  | 'glutes'
  | 'quads'
  | 'adductors'
  | 'hamstrings'
  | 'calves';

export type MapSide = 'front' | 'back';

export const muscleLabels: Record<MuscleId, string> = {
  traps: 'Trapecio',
  shoulders: 'Hombros',
  chest: 'Pecho',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebrazos',
  abs: 'Abdomen',
  obliques: 'Oblicuos',
  lats: 'Dorsales',
  lowerBack: 'Zona lumbar',
  glutes: 'Glúteos',
  quads: 'Cuádriceps',
  adductors: 'Aductores',
  hamstrings: 'Isquiotibiales',
  calves: 'Pantorrillas',
};

// Refleja un trazo del lado izquierdo al derecho (x -> 240 - x).
function mirror(d: string) {
  let isX = true;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => {
    const out = isX ? String(240 - Number(n)) : n;
    isX = !isX;
    return out;
  });
}

function pair(d: string) {
  return [d, mirror(d)];
}

export type MuscleRegion = { id: MuscleId; paths: string[] };

export const regions: Record<MapSide, MuscleRegion[]> = {
  front: [
    { id: 'traps', paths: pair('M103 72 Q96 80 86 84 L99 92 Q106 82 108 74Z') },
    { id: 'shoulders', paths: pair('M83 83 Q60 83 54 111 L78 132 91 109Z') },
    { id: 'chest', paths: pair('M94 100 Q113 89 119 109 L117 146 Q91 150 83 124Z') },
    { id: 'biceps', paths: pair('M55 120 Q41 141 44 169 L57 175 Q69 143 77 130Z') },
    { id: 'forearms', paths: pair('M44 175 L56 179 Q54 196 47 211 L36 211 Q33 194 44 175Z') },
    { id: 'abs', paths: pair('M98 150 L119 151 L119 216 L97 211Z') },
    { id: 'obliques', paths: pair('M86 150 L95 152 L95 209 Q87 204 83 188 Q81 168 86 150Z') },
    { id: 'quads', paths: pair('M93 236 Q83 250 88 298 L98 341 L116 333 Q109 296 106 252Z') },
    { id: 'adductors', paths: pair('M106 250 Q114 244 119 246 L119 290 Q117 310 116 330 Q109 296 106 250Z') },
    { id: 'calves', paths: pair('M96 354 Q84 378 96 404 L109 402 113 348Z') },
  ],
  back: [
    { id: 'traps', paths: pair('M106 66 Q113 70 119 70 L119 130 Q108 94 90 86Z') },
    { id: 'shoulders', paths: pair('M83 83 Q60 83 54 111 L78 133 94 108Z') },
    { id: 'lats', paths: pair('M94 105 Q116 116 119 134 L115 200 Q91 192 83 131Z') },
    { id: 'triceps', paths: pair('M55 120 Q41 141 44 170 L57 175 Q69 143 77 130Z') },
    { id: 'forearms', paths: pair('M44 175 L56 179 Q54 196 47 211 L36 211 Q33 194 44 175Z') },
    { id: 'lowerBack', paths: pair('M104 200 L119 204 L119 234 Q110 226 98 226Z') },
    { id: 'glutes', paths: pair('M94 229 Q112 228 119 239 L117 277 Q90 284 85 261Z') },
    { id: 'hamstrings', paths: pair('M93 280 Q85 309 98 343 L117 333 119 282Z') },
    { id: 'calves', paths: pair('M96 354 Q83 380 96 404 L109 401 113 348Z') },
  ],
};

// Silueta y cabeza, compartidas por las dos vistas.
export const bodyPath =
  'M104 48 Q97 41 99 27 Q99 10 120 10 Q141 10 141 27 Q143 41 136 48 L137 70 Q152 80 172 83 Q192 91 199 115 L214 194 206 217 193 216 178 149 168 128 155 220 151 277 149 345 141 407 130 419 125 413 124 345 120 290 116 345 111 413 99 419 91 407 89 345 85 277 80 220 71 128 62 149 47 216 34 217 26 194 41 115 Q48 91 68 83 Q88 80 103 70 Z';

export function musclesOn(side: MapSide): MuscleId[] {
  return regions[side].map((region) => region.id);
}

// La vista que mejor muestra el ejercicio: la que contiene más músculos
// primarios. Si empatan, la frontal.
export function bestSide(primary: readonly MuscleId[]): MapSide {
  const front = new Set(musclesOn('front'));
  const back = new Set(musclesOn('back'));
  const inFront = primary.filter((id) => front.has(id)).length;
  const inBack = primary.filter((id) => back.has(id)).length;
  return inBack > inFront ? 'back' : 'front';
}

function list(ids: readonly MuscleId[]) {
  return ids.map((id) => muscleLabels[id].toLowerCase()).join(', ');
}

// Texto alternativo del mapa para lectores de pantalla.
export function describeMap(side: MapSide, primary: readonly MuscleId[], secondary: readonly MuscleId[] = []) {
  const parts = [`Mapa muscular, vista ${side === 'front' ? 'frontal' : 'posterior'}`];
  if (primary.length) parts.push(`Principal: ${list(primary)}`);
  if (secondary.length) parts.push(`Secundario: ${list(secondary)}`);
  return parts.join('. ') + '.';
}
