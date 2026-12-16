/**
 * Calendar-day helpers in Pakistan time (Asia/Karachi, UTC+5, no DST).
 * Days are "YYYY-MM-DD" strings so they compare and sort as text.
 */

const PK_TIME_ZONE = "Asia/Karachi";
// en-CA formats dates as YYYY-MM-DD.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: PK_TIME_ZONE });

/** The calendar day in Pakistan for an instant: 2026-11-27T20:00Z → "2026-11-28". */
export function pakistanDay(date: Date): string {
  return dayFormat.format(date);
}

/** A Pakistan day as a UTC-midnight Date, the form Prisma uses for `@db.Date` columns. */
export function pakistanDayAsDate(date: Date): Date {
  return new Date(`${pakistanDay(date)}T00:00:00Z`);
}

/** The last `count` Pakistan days, oldest first, ending today. */
export function lastPakistanDays(count: number, now = new Date()): string[] {
  const today = new Date(`${pakistanDay(now)}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - (count - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}

/** Start of a Pakistan day ("YYYY-MM-DD") as an instant, for `createdAt >= …` queries. */
export function pakistanDayStart(day: string): Date {
  return new Date(`${day}T00:00:00+05:00`);
}
