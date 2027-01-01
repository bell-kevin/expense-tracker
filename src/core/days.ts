// Days are plain YYYY-MM-DD texts in the person's own calendar. They sort and
// compare as texts, and no time zone can move one to the day before.

const two = (n: number) => String(n).padStart(2, '0');

export const dayOf = (d: Date): string => `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

const utc = (day: string): Date => new Date(`${day}T00:00:00Z`);

export const addDays = (day: string, n: number): string => {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** A real day between 1970 and 2099. */
export function isDay(day: string): boolean {
  if (!/^(?:19[7-9]|20\d)\d-\d\d-\d\d$/.test(day)) return false;
  const d = utc(day);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

/** Reads a day from a file: 2026-12-28, or 12/28/2026 and 12/28/26 as a spreadsheet may have rewritten it. */
export function readDay(text: string): string | null {
  const s = text.trim();
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s);
  const day = us ? `${us[3]!.length === 2 ? `20${us[3]}` : us[3]}-${two(Number(us[1]))}-${two(Number(us[2]))}` : s.slice(0, 10);
  return isDay(day) && (us || /^.{10}(?:$|[T ])/.test(s)) ? day : null;
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' });
  return (day: string) => f.format(utc(day));
};
const weekday = format({ weekday: 'short', month: 'short', day: 'numeric' });
const withYear = format({ month: 'short', day: 'numeric', year: 'numeric' });
const shortDay = format({ month: 'short', day: 'numeric' });
export const monthName = format({ month: 'long', year: 'numeric' });

/** "Today", "Yesterday", "Mon, Dec 28", and "Dec 28, 2025" for another year. */
export function dayName(day: string, today: string): string {
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  // Early in January, last week's days don't need their year.
  const near = day > addDays(today, -300) && day < addDays(today, 60);
  return near ? weekday(day) : withYear(day);
}

export const sinceName = (day: string, today: string): string => (day.slice(0, 4) === today.slice(0, 4) ? shortDay(day) : withYear(day));
