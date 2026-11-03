// Textos del formato Flash: las instrucciones que el usuario copia para su
// IA (plan B cuando el lector no entiende un documento) y la rutina de
// ejemplo. La especificación completa está en docs/IMPORT-FORMAT.md.

export const AI_INSTRUCTIONS = `Convierte la rutina de gimnasio que pego al final al "formato Flash". Responde solo con el texto convertido, sin explicaciones ni formato Markdown extra. No inventes ejercicios, series ni datos: si algo no está claro, déjalo como viene.

Formato Flash:

# Nombre de la rutina
Autor: nombre del coach (opcional)
Calendario: semanal   (o: rotación, si los días van Día 1, Día 2... sin fecha)
Inicio: AAAA-MM-DD   (solo semanal: el lunes de la semana 1)
Descanso: 90 s   (descanso por defecto entre series)
Fase: Bloque 1, 4 semanas, descarga al final   (una línea por fase, si la rutina cambia por bloques)
Descarga: 2 series   (series en semanas de descarga)
Semana 1: nota general de esa semana (opcional)

## Módulo M1 · Nombre   (bloque reutilizable, opcional)
- Ejercicio: 2x10

## Lunes · Título del día · Módulo M1   (en rotación: ## Día 1 · Título)
Nota: texto del coach para ese día
### Nombre del bloque x3   (x3 = 3 series para los ejercicios que no digan las suyas)
- Press banca x 5
- Remo x 8-10
### A · superserie   (superserie o circuito: los ejercicios se alternan por ronda)
- A1 Dominadas | 4x3-5 · bajada 3 s · descanso 2 min | 5x4-7 | 5x5-8
- A2 Fondos | 3x6-10 | 4x8-12 | -
- Sentadilla búlgara: 3x8-12/pierna
- Plancha: 3x30 s
- Biserie en una línea: Ejercicio A - Ejercicio B x 10 - 20s
- Zona 2 en cuesta | 30 min | 40 min
  S2: 35 min · trote 1 min, caminata 3   (prescripción de una semana concreta)
Módulo: M3   (inserta un módulo en ese punto)

## Domingo · Descanso

Reglas:
- Cada ejercicio en su línea, empezando con "- ".
- Prescripción: "4x8-12" (series x repeticiones), "x 10" si las series vienen del bloque, "3x30 s" para tiempo, "/pierna" o "/lado" si es por lado, "8-6-4" si cambia en cada serie.
- Si la rutina tiene fases, separa la prescripción de cada fase con " | " en el mismo orden que las líneas "Fase:". Usa "-" si el ejercicio no va en esa fase.
- Detalles como tempo, RIR o descanso van después de " · ".
- Usa sentence case (solo la primera letra en mayúscula) y no uses emojis.

Mi rutina:
`;

export const DEMO_ROUTINE = `# Rutina de ejemplo: cuerpo completo
Autor: Flash Workouts
Calendario: rotación
Descanso: 90 s
Nota: Rutina de ejemplo para probar la app, con peso corporal. Pensada para empezar: 2 o 3 sesiones por semana con un día libre entre ellas. Si algo duele, detente.

## Día 1 · Empuje y pierna
### Calentamiento
- Gato-camello: 1x10
- Rodilla a la pared: 1x10/lado
### Principal x3
- Flexiones x 8-12
- Sentadilla búlgara x 8-10/pierna
- Fondos en banco x 8-12
- Plancha x 30 s

## Día 2 · Tirón y cadera
### Calentamiento
- Colgado activo: 2x20 s
- Bird dog: 1x8/lado
### Principal x3
- Remo invertido x 8-12
- Hip thrust x 10-15
- Peso muerto rumano a una pierna x 8/pierna
- Bicho muerto x 8/lado

## Día 3 · Cuerpo completo
### Principal · circuito x3
- Step-up x 10/pierna
- Flexiones diamante x 6-10
- Elevación de talón x 12-15
- Plancha lateral x 20 s/lado
`;
