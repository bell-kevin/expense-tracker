// The address after the # says which screen is open, so the phone's Back button
// closes a screen instead of leaving the site.

import { flushSync } from 'react-dom';
import { useSyncExternalStore } from 'react';

export type Route = { screen: 'home' } | { screen: 'add' } | { screen: 'change'; id: string } | { screen: 'backup' };

function parse(hash: string): Route {
  const [screen = '', id = ''] = hash.replace(/^#\/?/, '').split('/');
  if (screen === 'change' && id) return { screen, id };
  return screen === 'add' || screen === 'backup' ? { screen } : { screen: 'home' };
}

/** Marks a screen that was opened from within the site, so Back has somewhere to go. */
const INSIDE = 'inside';

let route = parse(window.location.hash);
/** How far down the list was when another screen opened over it. */
let listAt = 0;
export const placeInList = (): number => listAt;

const listeners = new Set<() => void>();
function look(): void {
  const next = parse(window.location.hash);
  if (route.screen === 'home' && next.screen !== 'home') listAt = window.scrollY;
  route = next;
  // Drawn at once, within the tap: a phone only opens its keyboard for a field
  // that gets the focus while the tap is still being handled.
  flushSync(() => listeners.forEach((l) => l()));
}
window.history.scrollRestoration = 'manual';
window.addEventListener('popstate', look);

export const useRoute = (): Route =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => route
  );

export const href = (to: string): string => `#/${to}`;

export function go(to: string): void {
  window.history.pushState(INSIDE, '', href(to));
  look();
}

/** Closes a screen: the same as the phone's Back, or the list when the site was opened right here. */
export function close(): void {
  if (window.history.state === INSIDE) window.history.back();
  else {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    look();
  }
}
