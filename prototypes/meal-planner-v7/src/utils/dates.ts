// Date helpers. Dates are local (no time zone) strings:
//   DayString  "YYYY-MM-DD"            (a day)
//   DateString "YYYY-MM-DDTHH:MM:SS"   (start time of an entry)

import type { DateString, DayString } from "../types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toDay(date: Date): DayString {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDay(day: DayString): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12); // noon: safe against DST changes
}

export function addDays(day: DayString, n: number): DayString {
  const date = parseDay(day);
  date.setDate(date.getDate() + n);
  return toDay(date);
}

// Monday of the week containing `day`.
export function mondayOf(day: DayString): DayString {
  const date = parseDay(day);
  return addDays(day, -((date.getDay() + 6) % 7));
}

export function today(): DayString {
  return toDay(new Date());
}

export function weekDays(monday: DayString): DayString[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

// "2026-12-07T12:30:00" -> { day: "2026-12-07", minutes: 750 }
export function splitDate(date: DateString): {
  day: DayString;
  minutes: number;
} {
  const [day, time = "00:00"] = date.split("T");
  const [h, m] = time.split(":").map(Number);
  return { day, minutes: h * 60 + m };
}

export function joinDate(day: DayString, minutes: number): DateString {
  const m = Math.max(0, Math.min(24 * 60 - 15, Math.round(minutes)));
  return `${day}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`;
}

// Moves a date by whole days and minutes (minutes stay inside the day).
export function shiftDate(
  date: DateString,
  days: number,
  minutes: number,
): DateString {
  const { day, minutes: start } = splitDate(date);
  return joinDate(addDays(day, days), start + minutes);
}

export function formatTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function snap(value: number, step: number): number {
  return Math.round(value / step) * step;
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
});
const longFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const monthFormat = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
});

export const formatWeekday = (day: DayString) =>
  dayFormat.format(parseDay(day)).replace(".", "");
export const formatShort = (day: DayString) => dateFormat.format(parseDay(day));
export const formatLong = (day: DayString) => longFormat.format(parseDay(day));
export const formatMonth = (day: DayString) =>
  monthFormat.format(parseDay(day));
