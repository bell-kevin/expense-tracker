// The list, kept in this browser. Every change reads the newest copy first, so
// two open tabs don't undo each other's work.

import { useSyncExternalStore } from 'react';
import { isDay } from '../core/days.ts';
import { MOST } from '../core/money.ts';
import type { Expense, Fields } from '../core/types.ts';

const KEY = 'expense-tracker';
const DAMAGED = 'expense-tracker-damaged';

interface Kept {
  expenses: Expense[];
  /** Changes since the last backup. */
  changes: number;
  backedUpAt: number | null;
}
export interface State extends Kept {
  /** What keeps the browser from saving, if anything does. */
  trouble: 'blocked' | 'full' | null;
}

const isExpense = (e: unknown): e is Expense => {
  const x = e as Partial<Expense> | null;
  return (
    typeof x === 'object' && x !== null && typeof x.id === 'string' && typeof x.what === 'string' && typeof x.at === 'number' &&
    typeof x.date === 'string' && isDay(x.date) && Number.isSafeInteger(x.cents) && x.cents! > 0 && x.cents! <= MOST
  );
};

const nothing = (): Kept => ({ expenses: [], changes: 0, backedUpAt: null });

function read(): Kept {
  const raw = localStorage.getItem(KEY);
  if (!raw) return nothing();
  try {
    const kept = JSON.parse(raw) as Partial<Kept> | null;
    if (!Array.isArray(kept?.expenses)) throw new Error('not a list');
    const expenses = kept.expenses.filter(isExpense);
    if (expenses.length < kept.expenses.length) localStorage.setItem(DAMAGED, raw);
    return { expenses, changes: Number(kept.changes) || 0, backedUpAt: Number(kept.backedUpAt) || null };
  } catch {
    // Never write over something that can't be read: set it aside first.
    localStorage.setItem(DAMAGED, raw);
    return nothing();
  }
}

function start(): State {
  try {
    const kept = read();
    localStorage.setItem(`${KEY}-test`, '1');
    localStorage.removeItem(`${KEY}-test`);
    return { ...kept, trouble: null };
  } catch {
    return { ...nothing(), trouble: 'blocked' };
  }
}

let state = start();
const listeners = new Set<() => void>();
function set(next: State): void {
  state = next;
  listeners.forEach((l) => l());
}

window.addEventListener('storage', (event) => {
  // Another tab changed the list, or the browser's data was cleared.
  if (event.key !== KEY && event.key !== null) return;
  try {
    set({ ...state, ...read() });
  } catch {
    // Reading is blocked: what is on the screen stays.
  }
});

export const useExpenses = (): State =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );

function change(make: (kept: Kept) => Kept): void {
  let now: Kept = state;
  let trouble = state.trouble;
  try {
    if (!trouble) now = read();
  } catch {
    trouble = 'blocked';
  }
  const { expenses, changes, backedUpAt } = make(now);
  const kept: Kept = { expenses, changes, backedUpAt };
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
    trouble = null;
  } catch {
    trouble = trouble === 'blocked' ? 'blocked' : 'full';
  }
  set({ ...kept, trouble });
  if (!trouble) askToKeep();
}

let asked = false;
/** Asks the browser not to clear the list by itself when space runs low. Firefox would stop people with a question, so not there. */
function askToKeep(): void {
  if (asked || /Firefox\//.test(navigator.userAgent)) return;
  asked = true;
  void navigator.storage?.persist?.().catch(() => undefined);
}

const newId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('');

export function add(fields: Fields): Expense {
  const e: Expense = { id: newId(), at: Date.now(), ...fields };
  change((k) => ({ ...k, expenses: [e, ...k.expenses], changes: k.changes + 1 }));
  return e;
}

export function update(id: string, fields: Fields): void {
  change((k) => ({ ...k, expenses: k.expenses.map((e) => (e.id === id ? { ...e, ...fields } : e)), changes: k.changes + 1 }));
}

export function remove(id: string): void {
  change((k) => ({ ...k, expenses: k.expenses.filter((e) => e.id !== id), changes: k.changes + 1 }));
}

export function putBack(e: Expense): void {
  change((k) => (k.expenses.some((x) => x.id === e.id) ? k : { ...k, expenses: [e, ...k.expenses], changes: Math.max(0, k.changes - 1) }));
}

/** Adds the rows of a backup, in the file's order. They are in a backup already, so they don't count as changes. */
export function addAll(rows: readonly Fields[]): string[] {
  const from = Date.now() - rows.length;
  const added = rows.map((r, i): Expense => ({ id: newId(), at: from + i, ...r }));
  change((k) => ({ ...k, expenses: [...added, ...k.expenses] }));
  return added.map((e) => e.id);
}

export function removeAll(ids: readonly string[]): void {
  const gone = new Set(ids);
  change((k) => ({ ...k, expenses: k.expenses.filter((e) => !gone.has(e.id)) }));
}

export const noteBackup = (): void => change((k) => ({ ...k, changes: 0, backedUpAt: Date.now() }));
