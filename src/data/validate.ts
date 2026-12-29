// Checks every record before it is saved, in words a person can act on. The security rules check again on the server.
import { TYPES, type RecType } from './schema.gen';
import type { AnyRec } from './db';
import { FIRST_DAY, isDate, isTime } from '../rules/dates';

const LIMIT: Record<string, number> = { short: 200, text: 20000, blob: 280000 };
const LIST_LIMIT = 200;
/** Types whose own date is needed, and the daily logs that start on 1 January 2027. */
export const DATED: ReadonlySet<RecType> = new Set<RecType>(['day', 'mealDay', 'txn', 'allocation', 'valuation', 'balanceCheck', 'session', 'measurement', 'reading', 'visit', 'testResult', 'achievement', 'moment']);
export const LOGGED: ReadonlySet<RecType> = new Set<RecType>(['day', 'mealDay', 'txn', 'allocation', 'valuation', 'balanceCheck', 'session', 'measurement', 'reading']);

const LABEL: Record<string, string> = { limit: 'the limit', opening: 'the opening balance', weightG: 'weight', qty: 'how much there is', front: 'the front of the card', b64: 'the file', dayOfMonth: 'the day of the month', monthDay: 'the date' };
const words = (f: string): string => LABEL[f] ?? f.replace(/([A-Z])/g, ' $1').toLowerCase();

export function isHttps(url: string): boolean { try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } }
export const isDrive = (url: string): boolean => isHttps(url) && ['drive.google.com', 'docs.google.com'].includes(new URL(url).hostname);

/** A payment card number: 13 to 19 digits that pass the standard card check. */
export function looksLikeCard(text: string): boolean {
  for (const m of text.matchAll(/\d(?:[ -]?\d){12,18}/g)) {
    const d = m[0].replace(/\D/g, ''); let s = 0;
    for (let i = 0; i < d.length; i++) { let n = +d[d.length - 1 - i]!; if (i % 2) { n *= 2; if (n > 9) n -= 9; } s += n; }
    if (s % 10 === 0) return true;
  }
  return false;
}

function badField(kind: string, value: unknown, f: string): string | null {
  const w = words(f);
  if (kind in LIMIT) {
    if (typeof value !== 'string') return `Check ${w}.`;
    return value.length > LIMIT[kind]! ? (kind === 'blob' ? 'This picture is too large.' : `Shorten ${w}: at most ${LIMIT[kind]} characters.`) : null;
  }
  switch (kind) {
    case 'bool': return typeof value === 'boolean' ? null : `Check ${w}.`;
    case 'int': return Number.isSafeInteger(value) ? null : `${w[0]!.toUpperCase() + w.slice(1)} must be a whole number.`;
    case 'num': return typeof value === 'number' && Number.isFinite(value) ? null : `${w[0]!.toUpperCase() + w.slice(1)} must be a number.`;
    case 'date': return isDate(value) ? null : `Choose a valid date for ${w}.`;
    case 'time': return isTime(value) ? null : `Choose a valid time for ${w}.`;
    case 'month': return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? null : 'Choose a valid month.';
    case 'id': return typeof value === 'string' && value.length > 0 && value.length <= 80 ? null : `Check ${w}.`;
    case 'links':
      if (!Array.isArray(value) || value.length > LIST_LIMIT) return 'Check the links.';
      return value.every(l => l && typeof l.url === 'string' && isHttps(l.url)) ? null : 'Links must start with https://';
    case 'Prefs': { // The owner's choices. Lists of short words, and one picture for each habit.
      if (value === null || typeof value !== 'object') return `Check ${w}.`; const p = value as { habitPics?: unknown; hide?: unknown; order?: unknown; dayWords?: unknown; restSeconds?: unknown; scene?: unknown; stepGoal?: unknown; tree?: unknown }, pics = p.habitPics, short = (x: unknown): boolean => typeof x === 'string' && x.length > 0 && x.length <= 80;
      if ([p.hide, p.order].some(l => l !== undefined && !(Array.isArray(l) && l.length <= LIST_LIMIT && l.every(short)))) return 'Check the parts of Today.';
      const dw = p.dayWords; if (dw !== undefined && !(dw !== null && typeof dw === 'object' && !Array.isArray(dw) && Object.keys(dw).length <= LIST_LIMIT && Object.entries(dw).every(([k, v]) => short(k) && ['task', 'appointment', 'note'].includes(v as string)))) return 'Check the words Jarvis knows.';
      if (p.restSeconds !== undefined && !(Number.isInteger(p.restSeconds) && (p.restSeconds as number) >= 0 && (p.restSeconds as number) <= 3600)) return 'Check the rest between sets.';
      if (p.scene !== undefined && !short(p.scene)) return 'Check the scene.'; if (p.stepGoal !== undefined && !(Number.isInteger(p.stepGoal) && (p.stepGoal as number) >= 1 && (p.stepGoal as number) <= 200000)) return 'Check the step goal.';
      if (p.tree !== undefined && !isTreeData(p.tree)) return 'Check the tree.';
      return pics === undefined || (pics !== null && typeof pics === 'object' && !Array.isArray(pics) && Object.keys(pics).length <= LIST_LIMIT && Object.values(pics).every(x => x && typeof x === 'object' && Object.keys(x).length === 1 && (short((x as { pic?: unknown }).pic) || short((x as { image?: unknown }).image)))) ? null : 'Check the pictures of the habits.';
    }
    case 'strs': return Array.isArray(value) && value.length <= LIST_LIMIT && value.every(s => typeof s === 'string' && s.length <= 200) ? null : `Check ${w}.`;
    default:
      if (value === null || typeof value !== 'object') return `Check ${w}.`;
      return Object.keys(value).length > (kind === 'Json' ? 2000 : kind === 'Exceptions' ? 4000 : LIST_LIMIT) ? `Too many entries in ${w}: at most ${LIST_LIMIT}.` : null;
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
function isTreeData(x: unknown): boolean {
  if (x === null || typeof x !== 'object') return false; const t = x as { since?: unknown; used?: unknown; grove?: unknown }, date = (d: unknown): boolean => typeof d === 'string' && DATE.test(d);
  return date(t.since) && Number.isInteger(t.used) && (t.used as number) >= 0 && Array.isArray(t.grove) && t.grove.length <= LIST_LIMIT && t.grove.every((g: unknown) => g !== null && typeof g === 'object' && date((g as { from?: unknown }).from) && date((g as { to?: unknown }).to));
}

const RANGE: Partial<Record<string, [number, number]>> = { mood: [1, 5], energy: [1, 5], stress: [1, 5], recovery: [1, 5], severity: [1, 5], effort: [1, 5], rating: [1, 5], level: [1, 5], every: [1, 1000], dayOfMonth: [1, 31], statementDay: [1, 31], dueDay: [1, 31], steps: [0, 200000], weightG: [20000, 400000] };

/** Returns a plain sentence when something is wrong, or null. */
export function problem(rec: AnyRec): string | null {
  const info = TYPES[rec.type]; if (!info) return 'This kind of record is not known to this version of Jarvis.';
  const d = rec.data as unknown as Record<string, unknown>;
  for (const f of info.required) { const v = d[f]; if (v === undefined || v === null || v === '') return `Add ${words(f)}.`; }
  for (const [f, v] of Object.entries(d)) {
    const kind = info.kinds[f]; if (!kind) return `"${f}" is not a known field.`;
    if (v === undefined) continue;
    const bad = badField(kind, v, f); if (bad) return bad;
    const r = kind === 'int' ? RANGE[f] : undefined;
    if (r && ((v as number) < r[0] || (v as number) > r[1])) return `${words(f)[0]!.toUpperCase() + words(f).slice(1)} is outside the possible range.`;
    if (info.area === 'Money' && typeof v === 'string' && looksLikeCard(v)) return "That looks like a card number. Jarvis doesn't keep card numbers. Use a short name instead.";
  }
  if (rec.type === 'txn' && (rec.data as { kind: string }).kind !== 'adjustment' && (d.amount as number) <= 0) return 'The amount must be more than zero.';
  if ((rec.type === 'budget' && (d.limit as number) < 0) || ((rec.type === 'allocation' || rec.type === 'purchase') && (d.amount as number) <= 0)) return 'The amount must be more than zero.';
  if (rec.type === 'stock' && (d.qty as number) < 0) return 'There can\'t be less than nothing.';
  if (rec.type === 'trip' && String(d.end) < String(d.start)) return 'The trip ends before it starts.';
  if (rec.day !== null && !isDate(rec.day)) return 'Choose a valid date.';
  if (DATED.has(rec.type) && !rec.day) return 'Choose a date.';
  return null;
}
/** Daily logs: from 1 January 2027 to today. */
export function badLogDay(type: RecType, day: string | null, today: string): string | null {
  if (!LOGGED.has(type) || !day || day === today) return null;
  if (day > today) return "You can't log for a day that hasn't come yet.";
  return day < FIRST_DAY ? 'Records start on 1 January 2027. Choose a later date.' : null;
}
