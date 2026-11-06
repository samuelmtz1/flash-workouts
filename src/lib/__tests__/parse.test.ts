import { describe, expect, it } from '@jest/globals';

import { parseRoutine, parseTarget } from '@/lib/routine/parse';

// Imita un PDF de rotación por etapas copiado como texto: pies de página
// repetidos, encabezados en mayúsculas y biseries. Datos anonimizados.
const STAGES = `Rutina hecha por un coach de ejemplo
Bienvenido al equipo
Lema del equipo
Texto de bienvenida que no es parte de la rutina.
SISTEMA DE PRUEBA
NOMBRE APELLIDO
DÍA 1
PUSH STRENGTH
ETAPA I FOUNDATION x3
Biserie A
• Tibialis Raise - Single Leg Balance x 10 – 12s
Biserie B
• Pallof Press - Dead Bug x 10
ETAPA II PERFORMANCE x 3
• Press Banca x 5
• Power Clean x 8-6-4
Rutina hecha por un coach de ejemplo
Bienvenido al equipo
Lema del equipo
DÍA 2
PULL PERFORMANCE
Este será el día más importante
ETAPA I x 3
Biserie A
• Balance sobre BOSU - Bird Dog x 20s - 10
ETAPA II x 3
• Dominadas x 3
• Trap 3 Raise x 10
Rutina hecha por un coach de ejemplo
Bienvenido al equipo
Lema del equipo
`;

const WEEKLY = `# Plan de prueba
Autor: Coach de ejemplo
Calendario: semanal
Inicio: 2026-10-26
Descanso: 90 s
Fase: Bloque 1 · Base, 4 semanas, descarga al final
Fase: Bloque 2, 4 semanas, descarga al final
Descarga: 2 series
Semana 1: 3 series · RIR 3

## Módulo M1 · Tobillos y rodillas
1. Rodilla a la pared: 2x10/lado · pausa de 2 s
2. Sentadilla isométrica en pared: 3x30-45 s

## Lunes · Superior A · Módulo M1
### A · superserie
- A1 Dominadas pronas | 4x3-5 · bajada 3 s · descanso 2 min | 5x4-7
- A2 Fondos | 3x6-10 | —
### Accesorios
- Salto largo | — | 3x3 · aterrizaje controlado 2 s

## Miércoles · Cardio Zona 2
- Zona 2 en cuesta: 30 min
  S1: 30 min caminata rápida
  S2: 35 min trote 1 min / caminata 3

## Domingo · Descanso
`;

describe('parseTarget', () => {
  it('lee rangos por lado y deja el resto como nota', () => {
    expect(parseTarget('8-12/pierna')).toEqual({ target: { kind: 'reps', min: 8, max: 12 }, perSide: true, rest: '' });
    expect(parseTarget('6 s al 80 %')).toEqual({
      target: { kind: 'time', seconds: 6 },
      perSide: false,
      rest: 'al 80 %',
    });
  });

  it('lee minutos, mm:ss y escaleras', () => {
    expect(parseTarget('30 min').target).toEqual({ kind: 'time', seconds: 1800 });
    expect(parseTarget('1:30').target).toEqual({ kind: 'time', seconds: 90 });
    expect(parseTarget('8-6-4').target).toEqual({ kind: 'ladder', unit: 'reps', values: [8, 6, 4] });
  });

  it('no confunde una palabra que empieza con s con segundos', () => {
    expect(parseTarget('10 sentadillas').target).toEqual({ kind: 'reps', min: 10 });
  });
});

describe('parseRoutine: texto de PDF por etapas', () => {
  const routine = parseRoutine(STAGES);

  it('detecta una rotación de dos días con título y nota', () => {
    expect(routine.scheduleKind).toBe('rotation');
    expect(routine.days.map((d) => [d.name, d.title])).toEqual([
      ['Día 1', 'Push strength'],
      ['Día 2', 'Pull performance'],
    ]);
    expect(routine.days[1]!.note).toBe('Este será el día más importante');
  });

  it('lee las etapas con sus rondas', () => {
    const blocks = routine.days[0]!.blocks;
    expect(blocks.map((b) => [b.name, b.rounds, b.mode])).toEqual([
      ['Etapa I foundation', 3, 'straight'],
      ['Etapa II performance', 3, 'straight'],
    ]);
  });

  it('separa la biserie y da un objetivo a cada ejercicio', () => {
    const [a, b] = routine.days[0]!.blocks[0]!.items[0]!.exercises;
    expect([a!.name, a!.label, a!.rx[0]!.target]).toEqual(['Tibialis Raise', 'A1', { kind: 'reps', min: 10 }]);
    expect([b!.name, b!.label, b!.rx[0]!.target]).toEqual(['Single Leg Balance', 'A2', { kind: 'time', seconds: 12 }]);
    const [balance, birdDog] = routine.days[1]!.blocks[0]!.items[0]!.exercises;
    expect(balance!.rx[0]!.target).toEqual({ kind: 'time', seconds: 20 });
    expect(birdDog!.rx[0]!.target).toEqual({ kind: 'reps', min: 10 });
  });

  it('aplica el mismo objetivo a la biserie cuando solo hay uno', () => {
    const pair = routine.days[0]!.blocks[0]!.items[1]!.exercises;
    expect(pair.map((e) => e.rx[0]!.target)).toEqual([
      { kind: 'reps', min: 10 },
      { kind: 'reps', min: 10 },
    ]);
  });

  it('conserva números dentro del nombre y lee escaleras', () => {
    const names = routine.days[1]!.blocks[1]!.items.map((i) => i.exercises[0]!.name);
    expect(names).toEqual(['Dominadas', 'Trap 3 Raise']);
    expect(routine.days[0]!.blocks[1]!.items[1]!.exercises[0]!.rx[0]!.target).toEqual({
      kind: 'ladder',
      unit: 'reps',
      values: [8, 6, 4],
    });
  });

  it('ignora pies de página y texto fuera de los días sin marcarlos', () => {
    expect(routine.warnings.map((w) => w.message)).toEqual(['La rutina no tiene nombre; escríbelo arriba.']);
    expect(routine.ignoredLines).toBeGreaterThan(0);
  });
});

describe('parseRoutine: formato Flash semanal con fases', () => {
  const routine = parseRoutine(WEEKLY);

  it('lee los metadatos', () => {
    expect(routine.name).toBe('Plan de prueba');
    expect(routine.author).toBe('Coach de ejemplo');
    expect(routine.scheduleKind).toBe('weekly');
    expect(routine.startDate).toBe('2026-10-26');
    expect(routine.restSeconds).toBe(90);
    expect(routine.deloadSets).toBe(2);
    expect(routine.phases).toEqual([
      { name: 'Bloque 1 · Base', weeks: 4, deloadLastWeek: true },
      { name: 'Bloque 2', weeks: 4, deloadLastWeek: true },
    ]);
    expect(routine.weekNotes).toEqual({ 1: '3 series · RIR 3' });
  });

  it('lee los módulos reutilizables', () => {
    const [m1] = routine.modules;
    expect(m1!.key).toBe('M1');
    expect(m1!.name).toBe('Tobillos y rodillas');
    expect(m1!.items[0]!.exercises[0]!.rx[0]).toEqual({
      sets: 2,
      target: { kind: 'reps', min: 10 },
      perSide: true,
      note: 'pausa de 2 s',
    });
    expect(m1!.items[1]!.exercises[0]!.rx[0]!.target).toEqual({ kind: 'time', seconds: 30, maxSeconds: 45 });
  });

  it('lee el día con su módulo, la superserie y una prescripción por fase', () => {
    const monday = routine.days[0]!;
    expect([monday.name, monday.title, monday.weekday, monday.blocks[0]!.moduleKey]).toEqual([
      'Lunes',
      'Superior A',
      0,
      'M1',
    ]);
    const superset = monday.blocks[1]!;
    expect(superset.mode).toBe('alternate');
    const pullUp = superset.items[0]!.exercises[0]!;
    expect(pullUp.label).toBe('A1');
    expect(pullUp.rx).toEqual([
      { sets: 4, target: { kind: 'reps', min: 3, max: 5 }, restSeconds: 120, note: 'bajada 3 s' },
      { sets: 5, target: { kind: 'reps', min: 4, max: 7 } },
    ]);
    expect(superset.items[1]!.exercises[0]!.rx[1]).toBeNull();
    expect(monday.blocks[2]!.items[0]!.exercises[0]!.rx[0]).toBeNull();
  });

  it('guarda el detalle por semana del cardio y el día de descanso', () => {
    const wednesday = routine.days[1]!;
    const cardio = wednesday.blocks[0]!.items[0]!.exercises[0]!;
    expect(cardio.rx[0]!.target).toEqual({ kind: 'time', seconds: 1800 });
    expect(cardio.byWeek).toEqual({
      1: { target: { kind: 'time', seconds: 1800 }, note: 'caminata rápida' },
      2: { target: { kind: 'time', seconds: 2100 }, note: 'trote 1 min / caminata 3' },
    });
    const sunday = routine.days[2]!;
    expect([sunday.weekday, sunday.title, sunday.blocks]).toEqual([6, 'Descanso', []]);
  });

  it('no deja advertencias', () => {
    expect(routine.warnings).toEqual([]);
  });
});

describe('parseRoutine: lo dudoso se marca', () => {
  it('marca objetivos que no cuadran con la biserie, líneas raras y fechas malas', () => {
    const routine = parseRoutine(`# Prueba
Inicio: 31/02/2026
Día 1
- Sentadilla - Zancada - Puente x 10 - 12
- Hip thrust x 8
Un texto suelto después de los ejercicios
- Dominadas`);
    expect(routine.warnings.map((w) => [w.line, w.message])).toEqual([
      [2, 'La fecha de inicio debe ser AAAA-MM-DD.'],
      [4, 'Hay 3 ejercicios y 2 objetivos; se aplicó el mismo a todos.'],
      [4, 'No dice cuántas series; se hará 1.'],
      [5, 'No dice cuántas series; se hará 1.'],
      [6, 'Línea sin reconocer; no se incluyó.'],
      [7, 'No se encontraron repeticiones ni tiempo.'],
    ]);
  });

  it('avisa si no hay días', () => {
    expect(parseRoutine('hola').warnings.map((w) => w.message)).toContain(
      'No se encontraron días. Cada día debe empezar con "Día 1" o con un día de la semana.',
    );
  });
});
