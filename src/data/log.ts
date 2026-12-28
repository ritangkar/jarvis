// A local list of the last 200 technical events (10-Architecture, section 11). Codes only: never names, amounts, notes or tokens.
import type { JarvisDb } from './db';
let db: JarvisDb | null = null, screen = '';
export const useLog = (d: JarvisDb | null): void => { db = d; };
export const logScreen = (route: string): void => { screen = route.split('/').filter(p => !/_|\d/.test(p)).join('/'); }; // no record IDs
export function logEvent(code: string): void {
  const safe = code.replace(/[^\w ./:-]/g, '').slice(0, 80);
  if (!db) return; const d = db;
  void d.log.add({ at: Date.now(), code: safe, screen, app: __APP_VERSION__ }).then(async () => { const n = await d.log.count(); if (n > 200) await d.log.bulkDelete(await d.log.orderBy('key').limit(n - 200).primaryKeys()); }).catch(() => {});
}
