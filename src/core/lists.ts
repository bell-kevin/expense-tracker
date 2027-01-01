import { addDays, dayName, monthName } from './days.ts';
import type { Expense } from './types.ts';

export interface Group {
  key: string;
  title: string;
  cents: number;
  rows: Expense[];
}

export const sum = (list: readonly Expense[]): number => list.reduce((total, e) => total + e.cents, 0);

/** Newest day first, and within a day the one written down last. */
export const newestFirst = (a: Expense, b: Expense): number => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1);

/** Today and the six days before it. */
export const isRecent = (date: string, today: string): boolean => date <= today && date > addDays(today, -7);

function group(list: readonly Expense[], key: (e: Expense) => string, title: (key: string) => string): Group[] {
  const groups: Group[] = [];
  for (const e of [...list].sort(newestFirst)) {
    const k = key(e);
    let last = groups.at(-1);
    if (last?.key !== k) groups.push((last = { key: k, title: title(k), cents: 0, rows: [] }));
    last.rows.push(e);
    last.cents += e.cents;
  }
  return groups;
}

export const byDay = (list: readonly Expense[], today: string): Group[] =>
  group(list, (e) => e.date, (day) => dayName(day, today));

export const byMonth = (list: readonly Expense[]): Group[] =>
  group(list, (e) => e.date.slice(0, 7), (month) => monthName(`${month}-01`));
