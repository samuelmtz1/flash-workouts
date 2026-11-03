// Utilidades de texto compartidas por el lector y la biblioteca.

// "Jalón Neutro" -> "jalon neutro": sin acentos, minúsculas, espacios simples.
export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ROMAN = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i;

// Los PDF suelen traer encabezados en mayúsculas ("PUSH STRENGTH"). En la
// interfaz van en sentence case; los números romanos se conservan.
export function sentenceCase(text: string) {
  const letters = text.replace(/[^\p{L}]/gu, '');
  if (letters.length < 3 || letters !== letters.toUpperCase()) return text;
  const words = text.toLowerCase().split(' ');
  const out = words.map((word, index) => {
    if (ROMAN.test(word)) return word.toUpperCase();
    if (index === 0) return word.charAt(0).toUpperCase() + word.slice(1);
    return word;
  });
  return out.join(' ');
}

// Guiones largos y signo de multiplicar a su forma simple.
export function plainDashes(text: string) {
  return text.replace(/[‒–—−]/g, '-').replace(/×/g, 'x');
}

export const WEEKDAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;

export function weekdayIndex(word: string): number | undefined {
  const index = WEEKDAYS.indexOf(normalize(word) as (typeof WEEKDAYS)[number]);
  return index === -1 ? undefined : index;
}
