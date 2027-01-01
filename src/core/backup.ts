// A backup is a plain CSV table: Date, Description, Amount. Any spreadsheet
// opens it, and a table that a spreadsheet saved again still reads back.

import { readDay } from './days.ts';
import { newestFirst } from './lists.ts';
import { readMoney } from './money.ts';
import type { Expense, Fields } from './types.ts';

/** A spreadsheet takes a cell that starts like this for a formula, so it gets a ' in front. */
const FORMULA = /^'*[=+\-@\t\r]/;

const cell = (text: string): string => {
  const safe = FORMULA.test(text) ? `'${text}` : text;
  return /[",\r\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** The whole list as a table, oldest first. */
export function writeBackup(list: readonly Expense[]): string {
  const rows = [...list].sort(newestFirst).reverse();
  const lines = rows.map((e) => `${e.date},${cell(e.what)},${(e.cents / 100).toFixed(2)}`);
  // The mark in front tells Excel that the letters are UTF-8.
  return `\uFEFF${['Date,Description,Amount', ...lines].join('\r\n')}\r\n`;
}

/** Splits a table into lines of cells. Line numbers are the file's own. */
function cells(text: string, separator: string): { line: number; row: string[] }[] {
  const out: { line: number; row: string[] }[] = [];
  let row: string[] = [];
  let now = '';
  let quoted = false;
  let line = 1;
  let start = 1;
  const endCell = () => (row.push(now), (now = ''));
  const endRow = () => {
    endCell();
    if (row.some((c) => c.trim())) out.push({ line: start, row });
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === '\n') line++;
    if (quoted) {
      if (c !== '"') now += c;
      else if (text[i + 1] === '"') now += text[++i]!;
      else quoted = false;
    } else if (c === '"' && !now) quoted = true;
    else if (c === separator) endCell();
    else if (c === '\n') {
      endRow();
      start = line;
    } else if (c !== '\r') now += c;
  }
  if (now || row.length) endRow();
  return out;
}

const NAMES: Record<keyof Fields, RegExp> = {
  date: /^(?:date|day)$/i,
  what: /^(?:description|what|name|note)$/i,
  cents: /^(?:amount|cost|price|total)$/i,
};

export interface Backup {
  rows: Fields[];
  /** Lines of the file that are no expense, by number. */
  unread: number[];
}

/** Reads a backup, or gives null when the file isn't one. */
export function readBackup(file: string): Backup | null {
  const text = file.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (const separator of [',', ';', '\t']) {
    const [head, ...lines] = cells(text, separator);
    if (!head) return null;
    const at = (name: keyof Fields) => head.row.findIndex((c) => NAMES[name].test(c.trim()));
    const [date, what, cents] = [at('date'), at('what'), at('cents')];
    if (date < 0 || what < 0 || cents < 0) continue;
    const backup: Backup = { rows: [], unread: [] };
    for (const { line, row } of lines) {
      const words = (row[what] ?? '').trim();
      const e = {
        date: readDay(row[date] ?? ''),
        what: tidy(words.startsWith("'") && FORMULA.test(words.slice(1)) ? words.slice(1) : words),
        cents: readMoney(row[cents] ?? ''),
      };
      if (e.date && e.what && e.cents) backup.rows.push(e as Fields);
      else backup.unread.push(line);
    }
    return backup;
  }
  return null;
}

/** The longest description. Enough for a sentence, and short enough to keep a list a list. */
export const LONGEST = 200;

export const tidy = (what: string): string => what.replace(/\s+/g, ' ').trim().slice(0, LONGEST).trim();

/**
 * Which rows of a backup aren't in the list yet. Opening the same file twice
 * adds nothing, while two equal coffees on one day stay two.
 */
export function missing(list: readonly Expense[], rows: readonly Fields[]): Fields[] {
  const key = (e: Fields) => `${e.date}\n${e.cents}\n${e.what}`;
  const have = new Map<string, number>();
  for (const e of list) have.set(key(e), (have.get(key(e)) ?? 0) + 1);
  return rows.filter((r) => {
    const left = have.get(key(r)) ?? 0;
    have.set(key(r), left - 1);
    return left <= 0;
  });
}
