import type { Units } from '@/stores/preferences';
import { fromKg } from '@/lib/units';

const longDate = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDate = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "Lunes, 2 de noviembre" (en español solo la primera letra va en mayúscula).
export function formatLongDate(date: Date) {
  return capitalize(longDate.format(date));
}

export function formatShortDate(date: Date) {
  return shortDate.format(date).replace('.', '');
}

export const weekdayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const weekdayInitials = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// 75 -> "1:15"; 30 -> "0:30".
export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

// Peso para mostrar: sin decimales innecesarios ("40", "42.5").
export function formatWeight(kg: number, units: Units) {
  const value = Math.round(fromKg(kg, units) * 10) / 10;
  return `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)} ${units}`;
}

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}
