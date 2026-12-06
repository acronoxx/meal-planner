// Dates utils

import type { DateString, DayString } from "../types";

// Helpers

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function snap(value: number, step: number): number {
  return Math.round(value / step) * step;
}

// Conversion

export function toDay(date: Date): DayString {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDay(day: DayString): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

// Days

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

// Entry dates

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

// Display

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

export function formatTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatWeekday(day: DayString): string {
  return dayFormat.format(parseDay(day)).replace(".", "");
}
export function formatShort(day: DayString): string {
  return dateFormat.format(parseDay(day));
}
export function formatLong(day: DayString): string {
  return longFormat.format(parseDay(day));
}
export function formatMonth(day: DayString): string {
  return monthFormat.format(parseDay(day));
}
