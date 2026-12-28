// The offline copy of the app, and "Update ready". It never reloads while a form is open.
import { signal } from '@preact/signals';
import { logEvent } from '../data/log';
export const updateReady = signal(false);
export const offlineReady = signal(false);
let apply: (() => void) | null = null;
export async function startUpdates(): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  try {
    const { Workbox } = await import('workbox-window'), wb = new Workbox('/jarvis/sw.js', { scope: '/jarvis/' });
    let asked = false;
    wb.addEventListener('waiting', () => { updateReady.value = true; });
    wb.addEventListener('controlling', () => { if (asked) location.reload(); });
    wb.addEventListener('activated', () => { offlineReady.value = true; });
    apply = () => { asked = true; wb.messageSkipWaiting(); };
    const reg = await wb.register(); if (reg?.active) offlineReady.value = true;
    const look = (): void => { if (!document.hidden && navigator.onLine) void wb.update().catch(() => {}); };
    document.addEventListener('visibilitychange', look); setInterval(look, 60 * 60_000);
  } catch (e) { logEvent(`worker ${(e as Error).name}`); }
}
export const useUpdate = (): void => apply?.();
