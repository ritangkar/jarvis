// Puts the parts together: sign-in, the device store, sync, the day clock and the laptop lock.
import { signal } from '@preact/signals';
import { JarvisDb } from '../data/db';
import { Store } from '../data/store';
import { Sync } from '../data/sync';
import { CloudError } from '../data/cloud';
import { logEvent, useLog } from '../data/log';
import { localDay } from '../rules/dates';
import { authPort } from '../auth/session';
import { isReturn, readReturn, REDIRECT_URI, startVisit } from '../auth/google';
import { device, isInstalled, readLocal, setDeviceKind, writeLocal, type DeviceKind } from '../auth/local';
import { clearDevice, idleState, SAVE_EVERY, type ClearResult } from '../auth/lock';

export type Phase = 'starting' | 'framed' | 'signIn' | 'locked' | 'ready' | 'refused';
export const phase = signal<Phase>('starting');
export const signInError = signal('');
export const busy = signal(false);
export const uid = signal<string | null>(null);
export const online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
export const today = signal(localDay(new Date()));
export const nowMs = signal(Date.now());
export const deviceKind = signal<DeviceKind | undefined>(undefined);
export const lockWarning = signal(false);
export const lockState = signal<ClearResult | null>(null);
/** True when Firebase no longer remembers the sign-in, while the records on this device are still here. */
export const needsSignIn = signal(false);

export let store: Store;
export let sync: Sync;
let sendSoon = 0;
const clientId = (): string => import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ?? '';

function openStore(): Store {
  const db = new JarvisDb(); useLog(db);
  const s = new Store(db, { now: () => Date.now(), today: () => today.value, deviceId: device().id });
  s.onLocalChange = () => { clearTimeout(sendSoon); sendSoon = window.setTimeout(syncNow, 700); };
  return s;
}
export async function syncNow(): Promise<void> {
  if (!sync || !uid.value || (phase.value !== 'ready' && phase.value !== 'locked' && phase.value !== 'refused')) return;
  const mine = sync;
  try { await mine.run(); } catch (e) { logEvent(`sync ${(e as Error).name}`); }
  if (mine !== sync) return; // the device was cleared meanwhile
  const p = mine.phase.value; if (p !== 'idle' && p !== 'offline') logEvent(`sync ${p}`);
  if (phase.value === 'ready' && p === 'refused' && !(await store.kv('set'))) phase.value = 'refused'; // never connected yet
  if (phase.value === 'refused' && p === 'idle') phase.value = 'ready';
}

export async function boot(): Promise<void> {
  if (window.top !== window.self) { phase.value = 'framed'; return; } // the policy tag cannot block framing
  deviceKind.value = device().kind;
  const hash = location.hash;
  if (isReturn(hash)) {
    history.replaceState(null, '', location.pathname); // the token leaves the address before anything else runs
    const r = readReturn(hash, clientId(), Date.now());
    if (r && 'error' in r) signInError.value = r.error;
    else if (r) { phase.value = 'starting'; await finish(async () => (await authPort()).withToken(r.idToken)); if (readLocal('erase')) location.hash = '#/erase'; if (phase.value !== 'starting') { watch(); return; } }
  }
  const known = readLocal<string>('session'), locked = readLocal<boolean>('locked') === true;
  if (!known) { if (locked) lockState.value = 'cleared'; phase.value = locked ? 'locked' : 'signIn'; }
  else {
    store = openStore();
    if (locked || idleState(device().kind, readLocal<number>('active'), Date.now()) === 'lock') { uid.value = known; void lock(); }
    else { await enter(known); void confirmSession(known); }
  }
  watch();
}

async function enter(id: string): Promise<void> {
  store ??= openStore();
  const owner = await store.kv<string>('owner');
  if (owner && owner !== id) { // another person's records are on this device: never mix them
    signInError.value = 'This device holds another account\'s records. Sign in with that account.'; writeLocal('session', null);
    await (await authPort()).signOut().catch(() => {}); phase.value = 'signIn'; return;
  }
  await store.setKv('owner', id); await store.count();
  uid.value = id; writeLocal('farewell', null); writeLocal('session', id); writeLocal('locked', null); writeLocal('active', Date.now()); touched = Date.now(); lockState.value = null; needsSignIn.value = false;
  phase.value = 'ready';
  void navigator.storage?.persist?.().catch(() => false);
}
/** The home screen does not wait for this: records on the device are shown at once, then the sign-in is checked. */
async function confirmSession(id: string): Promise<void> {
  try {
    const port = await authPort(), cur = await port.current();
    if (cur !== id) { needsSignIn.value = true; return; }
    connect(id, port); await syncNow();
  } catch (e) { logEvent(`auth ${(e as Error).name}`); }
}
function connect(id: string, port: Awaited<ReturnType<typeof authPort>>): void { sync = new Sync(store, port.cloud(id)); connected.value++; }
/** Changes when a new sync object exists, so screens read the right one. */
export const connected = signal(0);

/** When Google was last asked in this run of the app. Deleting everything needs a recent one. */
export const freshSignIn = signal<number | null>(null);
/** Asks Google again who this is: a window in a browser, a full-page visit in the installed app. */
export async function confirmOwner(): Promise<void> {
  if (isInstalled() && clientId()) { location.assign(startVisit(clientId(), REDIRECT_URI, Date.now())); return; }
  await (await authPort()).confirmAgain(); freshSignIn.value = Date.now();
}
async function finish(get: () => Promise<string>): Promise<void> {
  busy.value = true; signInError.value = '';
  try {
    const id = await get(), port = await authPort();
    await enter(id); if ((phase.value as Phase) !== 'ready') return;
    freshSignIn.value = Date.now(); connect(id, port); void syncNow();
  } catch (e) {
    const port = await authPort().catch(() => null);
    signInError.value = port ? port.message(e) : "You're offline. Signing in needs the internet."; logEvent(`signin ${(e as { code?: string }).code ?? 'error'}`);
    if (phase.value === 'starting') phase.value = readLocal('locked') ? 'locked' : 'signIn';
  } finally { busy.value = false; }
}
/** A pop-up in a browser tab; a full-page visit to Google in the installed app. */
export async function signIn(method: 'auto' | 'popup' | 'visit' = 'auto'): Promise<void> {
  const visit = method === 'visit' || (method === 'auto' && isInstalled());
  if (visit && clientId()) { location.assign(startVisit(clientId(), REDIRECT_URI, Date.now())); return; }
  await finish(async () => (await authPort()).popup());
}

// ---------- lock and sign-out ----------
let clearing: Promise<void> | null = null;
function clearNow(): Promise<void> {
  clearing ??= (async () => {
    const port = await authPort().catch(() => null);
    if (port && !sync && uid.value && await port.current() === uid.value) connect(uid.value, port);
    lockState.value = await clearDevice({
      counts: async () => { await store.count(); return { waiting: store.waiting.value, attention: store.attention.value }; },
      send: async () => { if (sync) await sync.run(); },
      wipe: async () => { useLog(null); store.close(); await store.db.delete(); store = undefined as never; sync = undefined as never; writeLocal('session', null); uid.value = null; },
      signOut: async () => { await port?.signOut(); },
    });
  })().finally(() => { clearing = null; });
  return clearing;
}
/** After everything was deleted: nothing of Jarvis stays on this device, not even its settings. */
export async function wipeDevice(why: 'all' | 'account' | 'elsewhere'): Promise<void> {
  useLog(null); const port = await authPort().catch(() => null); store?.close(); await store?.db.delete(); await port?.signOut().catch(() => {});
  for (const k of Object.keys(localStorage)) if (k.startsWith('jarvis.')) localStorage.removeItem(k); writeLocal('farewell', why); history.replaceState(null, '', location.pathname); location.reload(); // a change of only the # part would not load again
}
export async function lock(): Promise<void> {
  writeLocal('locked', true); lockWarning.value = false; phase.value = 'locked'; store?.forget();
  await clearNow(); freshStart();
}
/** After the device is cleared the page starts again, so nothing private stays in memory. */
function freshStart(): void { if (lockState.value === 'cleared') location.reload(); }
/** Same steps on every device. Returns what happened, so the screen can say if entries are still waiting. */
export async function signOut(): Promise<ClearResult> {
  await lock(); if (lockState.value === 'cleared') writeLocal('locked', null);
  return lockState.value ?? 'waiting';
}
export function stay(): void { touched = 0; touch(); lockWarning.value = false; }
export function chooseDevice(k: DeviceKind): void { setDeviceKind(k); deviceKind.value = k; writeLocal('active', Date.now()); }

let touched = 0;
function touch(): void {
  const now = Date.now(); if (phase.value !== 'ready' || now - touched < SAVE_EVERY) return;
  if (idleState(device().kind, readLocal<number>('active'), now) === 'lock') { void lock(); return; } // woke from sleep: the first touch must not reset the clock
  touched = now; writeLocal('active', now);
}
function tick(): void {
  const now = Date.now(); nowMs.value = now; const d = localDay(new Date(now)); if (d !== today.value) today.value = d;
  if (phase.value === 'ready') { const s = idleState(device().kind, readLocal<number>('active'), now); if (s === 'lock') void lock(); else lockWarning.value = s === 'warn'; }
  if (phase.value === 'locked' && lockState.value === 'waiting') void clearNow().then(freshStart);
}
let watching = false, lastSync = 0;
function watch(): void {
  if (watching) return; watching = true;
  for (const e of ['pointerdown', 'keydown', 'touchstart', 'pointermove']) window.addEventListener(e, touch, { passive: true, capture: true });
  const net = (): void => { online.value = navigator.onLine; if (online.value) { if (phase.value === 'locked') { if (lockState.value !== 'cleared') void clearNow().then(freshStart); } else { if (!sync && uid.value) void confirmSession(uid.value); else void syncNow(); } } };
  window.addEventListener('online', net); window.addEventListener('offline', net);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); void syncNow(); } });
  window.addEventListener('storage', e => { if (e.key === 'jarvis.locked' && e.newValue && phase.value === 'ready') { phase.value = 'locked'; store?.forget(); location.reload(); } });
  window.setInterval(() => { tick(); if (!document.hidden && Date.now() - lastSync > 120_000) { lastSync = Date.now(); void syncNow(); } }, 15_000);
  window.addEventListener('error', e => logEvent(`error ${e.error?.name ?? 'unknown'}`)); window.addEventListener('unhandledrejection', e => logEvent(`rejection ${(e.reason as Error)?.name ?? 'unknown'}`));
}
export { CloudError };
