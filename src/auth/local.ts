// Small values kept in the browser under names that start with "jarvis." Nothing here is a record.
const P = 'jarvis.';
export interface Mini { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export const readLocal = <T>(key: string, s: Mini = localStorage): T | null => { try { const v = s.getItem(P + key); return v === null ? null : JSON.parse(v) as T; } catch { return null; } };
export const writeLocal = (key: string, value: unknown, s: Mini = localStorage): void => { try { if (value === null) s.removeItem(P + key); else s.setItem(P + key, JSON.stringify(value)); } catch { /* storage may be blocked; the app still runs */ } };

export type DeviceKind = 'phone' | 'tablet' | 'laptop';
export interface Device { id: string; kind?: DeviceKind }
export function device(): Device {
  let d = readLocal<Device>('device');
  if (!d?.id) { d = { id: 'dev_' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('') }; writeLocal('device', d); }
  return d;
}
export const setDeviceKind = (kind: DeviceKind): void => writeLocal('device', { ...device(), kind });
/** A guess to start from: a mouse and hover without touch first means a laptop. */
export function guessKind(w: Window = window): DeviceKind {
  if (w.matchMedia('(hover: hover) and (pointer: fine)').matches) return 'laptop';
  return Math.min(w.screen.width, w.screen.height) >= 600 ? 'tablet' : 'phone';
}
export const isInstalled = (w: Window = window): boolean => w.matchMedia('(display-mode: standalone)').matches || (w.navigator as { standalone?: boolean }).standalone === true;
