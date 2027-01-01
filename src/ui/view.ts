// Which part of the list is shown, and which expense was just written down.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { dayOf } from '../core/days.ts';
import { isRecent } from '../core/lists.ts';
import type { Expense } from '../core/types.ts';

export type Show = 'recent' | 'all';
const KEY = 'expense-tracker-view';

function remembered(): Show {
  try {
    return localStorage.getItem(KEY) === 'all' ? 'all' : 'recent';
  } catch {
    return 'recent';
  }
}

interface View {
  show: Show;
  /** The row to point out, until something else happens. */
  fresh: string | null;
}
let view: View = { show: remembered(), fresh: null };
const listeners = new Set<() => void>();
const set = (next: View) => {
  view = next;
  listeners.forEach((l) => l());
};

export function setShow(show: Show): void {
  try {
    localStorage.setItem(KEY, show);
  } catch {
    // Not remembered next time, and that's all.
  }
  set({ show, fresh: null });
}

/** Makes sure that an expense can be seen in the list: an older one only shows under All. */
export function pointOut(e: Pick<Expense, 'id' | 'date'>): void {
  if (view.show === 'recent' && !isRecent(e.date, dayOf(new Date()))) setShow('all');
  set({ ...view, fresh: e.id });
}
export const clearFresh = (): void => set({ ...view, fresh: null });

export const useView = (): View =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => view
  );

/** Today, also when the site stays open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const look = () => setToday(dayOf(new Date()));
    const timer = window.setInterval(look, 30_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return today;
}
