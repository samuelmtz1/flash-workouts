import {
  DEFAULT_DELOAD_SETS,
  type Block,
  type Day,
  type ExerciseEntry,
  type Item,
  type Module,
  type Phase,
  type Rx,
  type Target,
} from '@/lib/routine/model';
import { normalize, plainDashes, sentenceCase, weekdayIndex } from '@/lib/routine/text';

// Lector local por reglas. Entiende el formato Flash (docs/IMPORT-FORMAT.md)
// y, con heurísticas, texto copiado de un PDF: encabezados en mayúsculas,
// "Biserie A", viñetas y pies de página repetidos. Lo que no entiende lo
// marca como advertencia para el editor de revisión, nunca lo inventa.

export type ParseWarning = { line: number; text: string; message: string };

export type ParsedRoutine = {
  name: string;
  author?: string;
  note?: string;
  scheduleKind: 'rotation' | 'weekly';
  startDate?: string;
  phases: Phase[];
  deloadSets: number;
  restSeconds?: number;
  weekNotes: Record<number, string>;
  modules: Module[];
  days: Day[];
  warnings: ParseWarning[];
  ignoredLines: number;
};

const DAY_HEADER = /^(d[ií]a\s+\d+|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?![\p{L}\d])(.*)$/iu;
const MODULE_HEADER = /^m[oó]dulo\s+([a-z]?\d+)\s*(.*)$/i;
const BLOCK_HEADER =
  /^(etapa|circuito|calentamiento|cardio|core|fuerza|principal|accesorios|finisher|superserie|biserie|triserie|parte|ronda|bloque|activaci[oó]n|movilidad|enfriamiento|intervalos)(?![\p{L}])/iu;
const SERIES_LABEL = /^(bi|tri|super)\s?serie\s+([a-z0-9]{1,2})$/i;
const BULLET = /^(?:[-*]\s+|[•·]\s*|\d{1,2}[.)]\s+)(.+)$/;
const LABELED_ITEM = /^[A-Z]\d{1,2}\s+\S/;
const KEYS = new Set(['autor', 'coach', 'calendario', 'inicio', 'descanso', 'fase', 'descarga', 'nota', 'modulo']);
const SEPARATORS = /^[\s·:|-]+|[\s·:|-]+$/g;

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function parseSeconds(text: string): number | undefined {
  const clock = text.match(/(\d+):(\d{2})/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*(segundos|seg|s|minutos|min)(?![\p{L}])/iu);
  if (!m) return undefined;
  const value = Number(m[1]!.replace(',', '.'));
  return Math.round(/^m/i.test(m[2]!) ? value * 60 : value);
}

export function parseDate(text: string): string | undefined {
  const iso = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  const local = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : local ? [local[3], local[2], local[1]] : [];
  if (!y || !m || !d) return undefined;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (date.getUTCMonth() !== Number(m) - 1) return undefined;
  return date.toISOString().slice(0, 10);
}

// "8-12/pierna", "20 s", "8-6-4", "1:30". Devuelve lo que sobra como nota.
export function parseTarget(text: string): { target?: Target; perSide: boolean; rest: string } {
  const t = text.trim();
  const perSide = /\/\s*(lado|pierna|brazo)|por (lado|pierna|brazo)|c\/u|cada lado/i.test(t);
  const clock = t.match(/^(\d+):(\d{2})(?!\d)/);
  if (clock) {
    const seconds = Number(clock[1]) * 60 + Number(clock[2]);
    return { target: { kind: 'time', seconds }, perSide, rest: t.slice(clock[0].length).trim() };
  }
  const m = t.match(/^(\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)*)\s*(segundos|seg|s|minutos|min)?(?![\p{L}])/iu);
  if (!m) return { perSide, rest: t };
  const nums = m[1]!.split(/\s*-\s*/).map((n) => Number(n.replace(',', '.')));
  const unit = m[2]?.toLowerCase();
  const factor = unit ? (unit.startsWith('m') ? 60 : 1) : 0;
  const rest = t
    .slice(m[0].length)
    .replace(/^\s*\/\s*(lado|pierna|brazo)\b/i, '')
    .replace(/^[\s:,.]+/, '')
    .trim();
  let target: Target;
  if (factor) {
    const secs = nums.map((n) => Math.round(n * factor));
    target =
      secs.length >= 3
        ? { kind: 'ladder', unit: 'time', values: secs }
        : { kind: 'time', seconds: secs[0]!, ...(secs[1] !== undefined ? { maxSeconds: secs[1] } : {}) };
  } else {
    target =
      nums.length >= 3
        ? { kind: 'ladder', unit: 'reps', values: nums }
        : { kind: 'reps', min: nums[0]!, ...(nums[1] !== undefined ? { max: nums[1] } : {}) };
  }
  return { target, perSide, rest };
}

// Una columna de prescripción ("4x3-5 · bajada 3 s · descanso 2 min") para
// `count` ejercicios. En una biserie, "x 10 - 12s" da un objetivo a cada uno.
function parseRxColumn(text: string, count: number): { rx: (Rx | null)[]; doubt?: string } {
  const s = text.trim();
  if (s === '') return { rx: Array.from({ length: count }, () => ({})) };
  if (/^-+$/.test(s)) return { rx: Array.from({ length: count }, () => null) };

  const segments = s.split(/\s*[·;]\s*/).filter(Boolean);
  const core = segments[0] ?? '';
  let restSeconds: number | undefined;
  const notes: string[] = [];
  for (const segment of segments.slice(1)) {
    const rest = segment.match(/^descanso\s*(?:de\s*|≥\s*|>=\s*)?(.+)$/i);
    const seconds = rest ? parseSeconds(rest[1]!) : undefined;
    if (seconds !== undefined && restSeconds === undefined) restSeconds = seconds;
    else notes.push(segment);
  }

  const m = core.match(/^(?:(\d+)\s*x\s*|x\s*)?(.*)$/i)!;
  const sets = m[1] ? Number(m[1]) : undefined;
  const targetText = m[2] ?? '';

  let parts = [targetText];
  let doubt: string | undefined;
  if (count > 1) {
    const pieces = targetText.split(/\s*-\s*/);
    if (pieces.length === count) parts = pieces;
    else if (pieces.length > 1)
      doubt = `Hay ${count} ejercicios y ${pieces.length} objetivos; se aplicó el mismo a todos.`;
  }

  const rx = Array.from({ length: count }, (_, index) => {
    const piece = parts.length === count ? parts[index]! : parts[0]!;
    const { target, perSide, rest } = parseTarget(piece);
    const note = [rest, ...notes].filter(Boolean).join(' · ');
    const out: Rx = {};
    if (sets !== undefined) out.sets = sets;
    if (target) out.target = target;
    if (perSide) out.perSide = true;
    if (restSeconds !== undefined) out.restSeconds = restSeconds;
    if (note) out.note = note;
    return out;
  });
  return { rx, doubt };
}

// Separa el nombre de la prescripción: "Remo barra x 8", "Fondos 3x6-10",
// "Gato-camello: 1x10". La búsqueda es perezosa: corta en la primera
// prescripción, así "Trap 3 raise x 10" conserva su nombre.
function splitNameAndRx(text: string): { name: string; rx: string } {
  const colon = text.match(/^(.+?):\s*((?:\d|x\s*\d).*)$/i);
  if (colon) return { name: colon[1]!.trim(), rx: colon[2]!.trim() };
  const m = text.match(/^(.+?)\s+((?:\d+\s*x\s*|x\s*)\d.*)$/i);
  if (m) return { name: m[1]!.trim(), rx: m[2]!.trim() };
  return { name: text.trim(), rx: '' };
}

export function parseRoutine(input: string): ParsedRoutine {
  const out: ParsedRoutine = {
    name: '',
    scheduleKind: 'rotation',
    phases: [],
    deloadSets: DEFAULT_DELOAD_SETS,
    weekNotes: {},
    modules: [],
    days: [],
    warnings: [],
    ignoredLines: 0,
  };
  let explicitSchedule: 'rotation' | 'weekly' | undefined;
  let counter = 0;
  const nextId = (prefix: string) => `${prefix}${++counter}`;

  const rawLines = input.replace(/\r\n?/g, '\n').split('\n');
  const lines = rawLines.map((line) => plainDashes(line).replace(/\s+$/, ''));

  // Líneas que se repiten en cada página (encabezados y pies del PDF).
  const frequency = new Map<string, number>();
  for (const line of lines) {
    const key = normalize(line);
    if (key) frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }
  const repeated = (line: string) => (frequency.get(normalize(line)) ?? 0) >= 3;

  let day: Day | null = null;
  let module: Module | null = null;
  let block: Block | null = null;
  let lastEntry: ExerciseEntry | null = null;
  let pendingLabel: string | undefined;
  let dayTitleOpen = false;

  const warn = (index: number, message: string) =>
    out.warnings.push({ line: index + 1, text: rawLines[index]!.trim(), message });

  const addModuleRef = (key: string) => {
    (day as Day).blocks.push({ id: nextId('b'), name: '', mode: 'straight', moduleKey: key, items: [] });
    block = null;
  };

  const startDay = (name: string, title?: string, weekday?: number, modules: string[] = []) => {
    day = { id: nextId('d'), name, title, weekday, blocks: [] };
    out.days.push(day);
    module = null;
    block = null;
    for (const key of modules) addModuleRef(key);
    lastEntry = null;
    pendingLabel = undefined;
    dayTitleOpen = !title;
  };

  const currentBlock = (): Block => {
    if (!day) startDay('Día 1');
    if (!block) {
      block = { id: nextId('b'), name: '', mode: 'straight', items: [] };
      day!.blocks.push(block);
    }
    return block;
  };

  const handleDayHeader = (text: string) => {
    const m = text.match(DAY_HEADER);
    const rawName = m ? m[1]! : text;
    let title = m ? m[2]! : '';
    const modules: string[] = [];
    title = title.replace(/m[oó]dulo\s+([a-z]?\d+)/gi, (_, key: string) => {
      modules.push(key.toUpperCase());
      return '';
    });
    title = title.replace(SEPARATORS, '').replace(/\s*·\s*·\s*/g, ' · ');
    const name = capitalize(sentenceCase(rawName.trim()));
    startDay(name, title ? sentenceCase(title) : undefined, m ? weekdayIndex(m[1]!) : undefined, modules);
  };

  const handleModuleHeader = (text: string) => {
    const m = text.match(MODULE_HEADER);
    const key = (m ? m[1]! : text).toUpperCase();
    const name = m ? m[2]!.replace(SEPARATORS, '') : '';
    module = { key, name: sentenceCase(name), items: [] };
    out.modules.push(module);
    day = null;
    block = null;
    lastEntry = null;
  };

  const handleBlockHeader = (text: string) => {
    if (!day) startDay('Día 1');
    let name = text;
    let rounds: number | undefined;
    const x = name.match(/\s*x\s*(\d+)\s*$/i) ?? name.match(/\s*(\d+)\s*(?:rondas|vueltas)\b.*$/i);
    if (x) {
      rounds = Number(x[1]);
      name = name.slice(0, x.index);
    }
    const mode = /circuito|superserie|biserie|triserie/i.test(name) ? 'alternate' : 'straight';
    block = { id: nextId('b'), name: sentenceCase(name.replace(SEPARATORS, '')), mode, items: [] };
    if (rounds) block.rounds = rounds;
    day!.blocks.push(block);
    lastEntry = null;
    dayTitleOpen = false;
  };

  const handleItem = (index: number, body: string) => {
    let text = body.trim();
    let label = pendingLabel;
    pendingLabel = undefined;
    const labeled = text.match(/^([A-Z]\d{1,2})\s+(.+)$/);
    if (labeled) {
      label = labeled[1];
      text = labeled[2]!;
    }
    const columns = text.split(/\s*\|\s*/);
    const { name, rx: firstRx } = splitNameAndRx(columns[0]!);
    const rxColumns = columns.length > 1 ? [firstRx, ...columns.slice(1)].filter((c, i) => i > 0 || c) : [firstRx];
    const names = name
      .split(/\s+-\s+/)
      .map((n) => n.trim())
      .filter(Boolean);
    const parsed = rxColumns.map((column) => parseRxColumn(column, names.length));
    for (const p of parsed) if (p.doubt) warn(index, p.doubt);

    const inModule = module !== null;
    const target = inModule ? null : currentBlock();
    const rounds = target?.rounds;
    const entries: ExerciseEntry[] = names.map((exerciseName, i) => {
      const entry: ExerciseEntry = {
        id: nextId('e'),
        name: capitalize(sentenceCase(exerciseName)),
        rx: parsed.map((p) => p.rx[i] ?? null),
      };
      if (label) entry.label = names.length > 1 ? `${label}${i + 1}` : label;
      return entry;
    });
    const first = entries[0]?.rx[0];
    if (first && !first.target) warn(index, 'No se encontraron repeticiones ni tiempo.');
    else if (first && first.sets === undefined && !rounds && first.target?.kind === 'reps')
      warn(index, 'No dice cuántas series; se hará 1.');

    const item: Item = { id: nextId('i'), exercises: entries };
    if (module) (module as Module).items.push(item);
    else target!.items.push(item);
    lastEntry = entries[entries.length - 1] ?? null;
    dayTitleOpen = false;
  };

  const handleKey = (index: number, key: string, value: string): boolean => {
    const k = normalize(key);
    const week = k.match(/^semana (\d+)$/);
    if (week) {
      out.weekNotes[Number(week[1])] = value;
      return true;
    }
    if (!KEYS.has(k)) return false;
    switch (k) {
      case 'autor':
      case 'coach':
        out.author = value;
        break;
      case 'calendario':
        explicitSchedule = /seman/i.test(value) ? 'weekly' : 'rotation';
        break;
      case 'inicio': {
        const date = parseDate(value);
        if (date) out.startDate = date;
        else warn(index, 'La fecha de inicio debe ser AAAA-MM-DD.');
        break;
      }
      case 'descanso': {
        const seconds = parseSeconds(value);
        if (seconds === undefined) return false;
        if (block) (block as Block).note = [(block as Block).note, `Descanso ${value}`].filter(Boolean).join(' · ');
        else out.restSeconds = seconds;
        break;
      }
      case 'fase': {
        const name = value.split(',')[0]!.trim();
        const weeks = value.match(/(\d+)\s*semanas?/i);
        if (!weeks) warn(index, 'La fase no dice cuántas semanas dura.');
        out.phases.push({ name, weeks: weeks ? Number(weeks[1]) : 0, deloadLastWeek: /descarga/i.test(value) });
        break;
      }
      case 'descarga': {
        const sets = value.match(/(\d+)\s*series?/i);
        if (sets) out.deloadSets = Number(sets[1]);
        break;
      }
      case 'nota':
        if (block) (block as Block).note = [(block as Block).note, value].filter(Boolean).join(' ');
        else if (day) (day as Day).note = [(day as Day).note, value].filter(Boolean).join(' ');
        else if (module) (module as Module).note = value;
        else out.note = [out.note, value].filter(Boolean).join(' ');
        break;
      case 'modulo':
        if (!day) return false;
        for (const ref of value.split(/[,\s]+/).filter(Boolean)) addModuleRef(ref.toUpperCase());
        break;
    }
    return true;
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!/[\p{L}\d]/u.test(trimmed)) return;

    const h = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (h) {
      const level = h[1]!.length;
      const text = h[2]!.trim();
      if (level === 1) {
        if (!out.name) out.name = text;
      } else if (level === 2) {
        if (MODULE_HEADER.test(text)) handleModuleHeader(text);
        else handleDayHeader(text);
      } else handleBlockHeader(text);
      return;
    }

    const weekRx = trimmed.match(/^S(\d+)\s*:\s*(.+)$/);
    if (weekRx && lastEntry) {
      const entry = lastEntry as ExerciseEntry;
      const rx = parseRxColumn(weekRx[2]!, 1).rx[0] ?? {};
      entry.byWeek = { ...entry.byWeek, [Number(weekRx[1])]: rx };
      return;
    }

    const bullet = trimmed.match(BULLET);
    if (bullet || LABELED_ITEM.test(trimmed)) {
      handleItem(index, bullet ? bullet[1]! : trimmed);
      return;
    }

    const kv = trimmed.match(/^([\p{L}\d ]+?)\s*:\s*(.+)$/u);
    if (kv && handleKey(index, kv[1]!, kv[2]!.trim())) return;

    if (MODULE_HEADER.test(trimmed) && !day) {
      handleModuleHeader(trimmed);
      return;
    }
    if (DAY_HEADER.test(trimmed)) {
      handleDayHeader(trimmed);
      return;
    }
    const seriesLabel = trimmed.match(SERIES_LABEL);
    if (seriesLabel && day) {
      pendingLabel = seriesLabel[2]!.toUpperCase();
      return;
    }
    if (BLOCK_HEADER.test(trimmed) && (day || out.days.length === 0)) {
      handleBlockHeader(trimmed);
      return;
    }

    // Texto libre: título o nota si encaja, si no se ignora o se marca.
    if (repeated(trimmed)) {
      out.ignoredLines++;
      return;
    }
    const d = day as Day | null;
    const b = block as Block | null;
    if (d && dayTitleOpen && !d.title && d.blocks.length === 0) {
      d.title = sentenceCase(trimmed);
      dayTitleOpen = false;
    } else if (d && d.blocks.length === 0) {
      d.note = [d.note, trimmed].filter(Boolean).join(' ');
    } else if (b && b.items.length === 0) {
      b.note = [b.note, trimmed].filter(Boolean).join(' ');
    } else if (d || module) {
      warn(index, 'Línea sin reconocer; no se incluyó.');
    } else {
      out.ignoredLines++;
    }
  });

  const weekdays = out.days.filter((d) => d.weekday !== undefined);
  out.scheduleKind = explicitSchedule ?? (weekdays.length > 0 ? 'weekly' : 'rotation');
  if (out.scheduleKind === 'weekly') {
    if (weekdays.length !== out.days.length)
      out.warnings.push({
        line: 0,
        text: '',
        message: 'En un calendario semanal cada día debe ser un día de la semana.',
      });
    const seen = new Set<number>();
    for (const d of weekdays) {
      if (seen.has(d.weekday!)) out.warnings.push({ line: 0, text: d.name, message: `${d.name} aparece dos veces.` });
      seen.add(d.weekday!);
    }
    out.days.sort((a, b) => (a.weekday ?? 7) - (b.weekday ?? 7));
  }
  if (out.phases.length === 0) out.phases.push({ name: '', weeks: 0, deloadLastWeek: false });

  const moduleKeys = new Set(out.modules.map((m) => m.key));
  for (const d of out.days) {
    for (const key of d.blocks.flatMap((b) => (b.moduleKey ? [b.moduleKey] : [])))
      if (!moduleKeys.has(key))
        out.warnings.push({ line: 0, text: d.name, message: `${d.name} usa el módulo ${key}, que no está definido.` });
    const columns = Math.max(
      0,
      ...d.blocks.flatMap((b) => b.items.flatMap((i) => i.exercises.map((e) => e.rx.length))),
    );
    if (columns > out.phases.length)
      out.warnings.push({
        line: 0,
        text: d.name,
        message: `${d.name} tiene ${columns} columnas de prescripción y la rutina ${out.phases.length} fase${out.phases.length === 1 ? '' : 's'}.`,
      });
  }
  if (out.days.length === 0)
    out.warnings.push({
      line: 0,
      text: '',
      message: 'No se encontraron días. Cada día debe empezar con "Día 1" o con un día de la semana.',
    });
  if (!out.name) out.warnings.push({ line: 0, text: '', message: 'La rutina no tiene nombre; escríbelo arriba.' });
  return out;
}
