import { useSyncExternalStore } from 'react';

export interface Toast {
  text: string;
  undo?: () => void;
}
let toast: Toast | null = null;
let timer = 0;
const listeners = new Set<() => void>();
const set = (next: Toast | null) => {
  toast = next;
  listeners.forEach((l) => l());
};

export function showToast(text: string, undo?: () => void): void {
  window.clearTimeout(timer);
  set(undo ? { text, undo } : { text });
  timer = window.setTimeout(() => set(null), undo ? 10_000 : 4_000);
}
export function hideToast(): void {
  window.clearTimeout(timer);
  set(null);
}
export const useToast = (): Toast | null =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toast
  );
