/**
 * Desafío diario: el mismo tablero para todos durante un día (hora de Colombia).
 */
import { DAILY_POOL, type Level } from "./levels";

export const DAILY_TZ = "America/Bogota";

/** Fecha "YYYY-MM-DD" en la zona horaria del juego. */
export function gameDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DAILY_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Tablero del día: determinista según la fecha. */
export function dailyLevel(date: string): Level {
  const dayNumber = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  // Multiplicar por un número coprimo con 30 reparte los tableros sin repetir en 30 días.
  const index = (((dayNumber * 7) % DAILY_POOL.length) + DAILY_POOL.length) % DAILY_POOL.length;
  return DAILY_POOL[index];
}

/** Nueva racha tras completar el diario de `today`. */
export function nextStreak(lastDailyDate: string | null, currentStreak: number, today: string): number {
  if (lastDailyDate === today) return currentStreak; // ya contaba hoy
  if (lastDailyDate === addDays(today, -1)) return currentStreak + 1;
  return 1;
}

/** Racha que se muestra: si el último diario fue antes de ayer, ya se rompió. */
export function visibleStreak(lastDailyDate: string | null, currentStreak: number, today: string): number {
  if (!lastDailyDate) return 0;
  return lastDailyDate === today || lastDailyDate === addDays(today, -1) ? currentStreak : 0;
}
