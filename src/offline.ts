/** Keeps a copy of the site on the device, so it opens with no signal. */
export function keepOfflineCopy(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const openedAt = Date.now();
  let touched = false;
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => (touched = true), { capture: true, once: true });

  const ready = (worker: ServiceWorker) => {
    // Just opened and not touched yet: nobody notices a reload. Otherwise the
    // newer version waits for the next visit, so it never clears a half-typed expense.
    if (touched || Date.now() - openedAt > 4000) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    worker.postMessage('use-new-version');
  };
  const follow = (worker: ServiceWorker | null, registration: ServiceWorkerRegistration) => {
    worker?.addEventListener('statechange', () => {
      // The very first copy takes over by itself. A later one waits behind the copy in use.
      const { active } = registration;
      if (worker.state === 'installed' && active && active !== worker) ready(worker);
    });
  };
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      if (registration.waiting && registration.active) ready(registration.waiting);
      follow(registration.installing, registration);
      registration.addEventListener('updatefound', () => follow(registration.installing, registration));
    })
    .catch(() => undefined); // No signal, or a browser that doesn't allow it.
}
