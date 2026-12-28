// The day strip: a day from 5 am to midnight, drawn from the owner's own records. Only what has a time is on it; nothing is guessed.
import { localDay, localTime, minutes } from './dates';
import { rupees } from './format';
import type { PlanItem } from './plan';
export const FROM = 5 * 60, TO = 24 * 60;
export type MarkKind = 'plan' | 'pay' | 'eat' | 'water' | 'bill';
export interface Mark { kind: MarkKind; at: number; len: number; done: boolean; label: string; /** What a press opens. */ id?: string; occ?: string; appt?: boolean }
export interface StripIn { day: string; today: string; now: number; items: PlanItem[]; money?: { date: string; at: number; amount: number; name: string; id?: string }[]; meals?: { name: string; at: number }[]; water?: Record<string, number>; /** Due on this day; they have no hour, so they stand at its start. */ bills?: { id: string; name: string; amount: number }[] }
/** A glass keeps its minute in its own key, so two devices still add up. Older keys have no time. */
export const waterKey = (minute: number, tail: string): string => `w${String(minute).padStart(4, '0')}t${tail}`;
export const waterMinute = (key: string): number | null => { const m = /^w(\d{4})t/.exec(key); return m && +m[1]! < 1440 ? +m[1]! : null; };
export function marks(i: StripIn): Mark[] {
  const out: Mark[] = [], when = (ms: number): number | null => { const d = new Date(ms); return localDay(d) === i.day ? minutes(localTime(d)) : null; }, over = (end: number): boolean => i.day < i.today || (i.day === i.today && end <= i.now);
  for (const p of i.items) if (p.time) { const at = minutes(p.time), len = p.duration ?? 30; out.push({ kind: 'plan', at, len, done: p.kind === 'appointment' ? over(at + len) : p.done, label: p.title, id: p.id, ...(p.occ ? { occ: p.occ } : {}), ...(p.kind === 'appointment' ? { appt: true } : {}) }); }
  for (const m of i.money ?? []) { const at = m.date === i.day ? when(m.at) : null; if (at !== null) out.push({ kind: 'pay', at, len: 0, done: true, label: `${m.name}, ${rupees(m.amount)}`, ...(m.id ? { id: m.id } : {}) }); }
  for (const m of i.meals ?? []) { const at = when(m.at); if (at !== null) out.push({ kind: 'eat', at, len: 0, done: true, label: m.name }); }
  for (const [k, ml] of Object.entries(i.water ?? {})) { const at = waterMinute(k); if (at !== null) out.push({ kind: 'water', at, len: 0, done: true, label: `Water, ${ml} ml` }); }
  for (const b of i.bills ?? []) out.push({ kind: 'bill', at: FROM, len: 1, done: false, label: `${b.name} is due, ${rupees(b.amount)}`, id: b.id });
  return out.filter(m => m.at + m.len > FROM).map(m => (m.at < FROM ? { ...m, len: m.at + m.len - FROM, at: FROM } : m)).sort((a, b) => a.at - b.at || a.kind.localeCompare(b.kind));
}
export const place = (minute: number): number => Math.max(0, Math.min(1, (minute - FROM) / (TO - FROM)));
/** The mark under a finger: inside a plan, else the nearest within 25 minutes. */
export function nearest(list: Mark[], minute: number): number {
  let best = -1, far = 25; list.forEach((m, n) => { const d = minute < m.at ? m.at - minute : minute > m.at + m.len ? minute - m.at - m.len : m.len ? 1 : 0; if (d < far || (d === far && m.kind === 'plan')) { far = d; best = n; } }); return best;
}
/** In words, for people who do not see the drawing. */
export function sayStrip(list: Mark[]): string {
  const n = (k: MarkKind): number => list.filter(m => m.kind === k).length, plan = list.filter(m => m.kind === 'plan'), left = plan.filter(m => !m.done).length, bits = [plan.length ? `${plan.length} planned${left ? `, ${left} to come` : ', all behind you'}` : '', n('pay') ? `${n('pay')} spent` : '', n('eat') ? `${n('eat')} eaten` : '', n('bill') ? `${n('bill')} due` : '', n('water') ? `${n('water')} glasses` : ''].filter(Boolean);
  return bits.length ? `Your day: ${bits.join('; ')}` : 'Your day: nothing on it yet';
}
/** The next plan that has not begun, and how long until then. */
export function nextUp(list: Mark[], now: number): { mark: Mark; inMin: number } | null { const m = list.filter(x => x.kind === 'plan' && !x.done && x.at >= now).sort((a, b) => a.at - b.at)[0]; return m ? { mark: m, inMin: m.at - now } : null; }
export const running = (list: Mark[], now: number): Mark | null => list.find(x => x.kind === 'plan' && !x.done && x.at <= now && x.at + x.len > now) ?? null;
/** By the clock, for the first words of the day. */
export const greeting = (minute: number): string => (minute < 240 ? 'Good night' : minute < 720 ? 'Good morning' : minute < 1020 ? 'Good afternoon' : 'Good evening');
