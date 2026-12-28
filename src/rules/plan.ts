// The day plan: one-off tasks, repeating tasks and appointments together (14-Rules, section 10). Occurrences are worked out, never stored.
import type { AppointmentData, TaskData, TaskSeriesData } from '../data/schema.gen';
import type { Exception, Rule, Step } from '../data/shapes';
import { addDays, addMonths, diffDays, lastDay, minutes, partOf, weekday, type Part } from './dates';
import { joinAnd } from './format';

export interface Of<T> { id: string; data: T; createdAt?: number }
export interface PlanItem {
  kind: 'task' | 'series' | 'appointment'; id: string; /** The day an occurrence belongs to by its rule; it may have been moved. */ occ?: string;
  day: string | null; title: string; time?: string; part?: Part; duration?: number; area?: string; high: boolean; done: boolean; steps: Step[]; place?: string; at: number;
}
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function occursOn(s: Pick<TaskSeriesData, 'rule' | 'start' | 'end'>, day: string): boolean {
  if (day < s.start || (s.end !== undefined && day > s.end)) return false;
  const r = s.rule;
  switch (r.freq) {
    case 'daily': return true;
    case 'weekly': return (r.days?.length ? r.days : [weekday(s.start)]).includes(weekday(day));
    default: {
      const every = r.freq === 'monthly' ? 1 : r.freq === 'quarterly' ? 3 : 12, want = r.dayOfMonth ?? +s.start.slice(8), y = +day.slice(0, 4), m = +day.slice(5, 7);
      const months = (y - +s.start.slice(0, 4)) * 12 + m - +s.start.slice(5, 7);
      return months % every === 0 && +day.slice(8) === Math.min(want, lastDay(y, m));
    }
  }
}
/** The first day on or after `from` that the rule meets, or null. */
export function nextOccurrence(s: Pick<TaskSeriesData, 'rule' | 'start' | 'end'>, from: string): string | null {
  for (let d = from > s.start ? from : s.start, i = 0; i < 400; i++, d = addDays(d, 1)) { if (s.end !== undefined && d > s.end) return null; if (occursOn(s, d)) return d; }
  return null;
}
export const ordinal = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
export function sayRule(r: Rule, start: string): string {
  if (r.freq === 'daily') return 'Every day';
  if (r.freq === 'weekly') { const d = [...(r.days?.length ? r.days : [weekday(start)])].sort((a, b) => a - b); return d.length === 7 ? 'Every day' : d.join() === '0,1,2,3,4' ? 'Every weekday' : `Every ${joinAnd(d.map(x => DAYS[x]!))}`; }
  const day = r.dayOfMonth ?? +start.slice(8), on = day > 28 ? `the ${ordinal(day)}, or the last day` : `the ${ordinal(day)}`;
  return r.freq === 'monthly' ? `Every month on ${on}` : r.freq === 'quarterly' ? `Every three months on ${on}` : `Every year on ${on}`;
}

const freshSteps = (s: Step[] | undefined): Step[] => (s ?? []).map(x => ({ id: x.id, text: x.text, done: false }));
/** One occurrence as it stands, with the changes made to "this one" only. */
export function occurrence(s: Of<TaskSeriesData>, occ: string): PlanItem {
  const x: Exception = s.data.exceptions?.[occ] ?? {}, d = { ...s.data, steps: freshSteps(s.data.steps), ...(x.override as Partial<TaskSeriesData> | undefined) };
  return { kind: 'series', id: s.id, occ, day: x.movedTo ?? occ, title: d.title, time: d.time || undefined, part: (d.part || undefined) as Part | undefined, duration: d.duration, area: d.area, high: d.priority === 1, done: x.status === 'done', steps: d.steps ?? [], at: s.createdAt ?? 0 };
}
export const taskItem = (t: Of<TaskData>): PlanItem => ({ kind: 'task', id: t.id, day: t.data.date ?? null, title: t.data.title, time: t.data.time || undefined, part: t.data.part as Part | undefined, duration: t.data.duration, area: t.data.area, high: t.data.priority === 1, done: t.data.status === 'done', steps: t.data.steps ?? [], at: t.createdAt ?? 0 });
export const appointmentItem = (a: Of<AppointmentData>): PlanItem => ({ kind: 'appointment', id: a.id, day: a.data.date, title: a.data.title, time: a.data.time, duration: a.data.duration, high: false, done: false, steps: [], place: a.data.place, at: a.createdAt ?? 0 });

export interface PlanData { tasks: Of<TaskData>[]; series: Of<TaskSeriesData>[]; appointments: Of<AppointmentData>[] }
const gone = (x: Exception | undefined): boolean => x?.status === 'skipped' || x?.status === 'dropped';
const byTime = (a: PlanItem, b: PlanItem): number => (a.time ?? '99').localeCompare(b.time ?? '99') || Number(b.high) - Number(a.high) || a.at - b.at || a.id.localeCompare(b.id) || (a.occ ?? '').localeCompare(b.occ ?? '');
export function itemsOn(day: string, p: PlanData): PlanItem[] {
  const out = p.tasks.filter(t => t.data.date === day && t.data.status !== 'dropped').map(taskItem).concat(p.appointments.filter(a => a.data.date === day).map(appointmentItem));
  for (const s of p.series) {
    const ex = s.data.exceptions ?? {};
    if (occursOn(s.data, day) && !gone(ex[day]) && (ex[day]?.movedTo ?? day) === day) out.push(occurrence(s, day));
    for (const [occ, x] of Object.entries(ex)) if (x.movedTo === day && occ !== day && !gone(x)) out.push(occurrence(s, occ));
  }
  return out.sort(byTime);
}
export const partOfItem = (i: PlanItem): Part | null => (i.time ? partOf(i.time) : i.part ?? null);
/** Open tasks from before today. Of a repeating task only the newest missed one is asked about; older ones count as skipped. */
export function leftovers(today: string, p: Pick<PlanData, 'tasks' | 'series'>): PlanItem[] {
  const out = p.tasks.filter(t => t.data.date !== undefined && t.data.date < today && t.data.status !== 'done' && t.data.status !== 'dropped').map(taskItem);
  for (const s of p.series) {
    const ex = s.data.exceptions ?? {}; let newest: { occ: string; day: string } | null = null;
    const see = (occ: string, day: string): void => { if (day < today && (!newest || day > newest.day)) newest = { occ, day }; };
    for (const [occ, x] of Object.entries(ex)) see(occ, x.movedTo ?? occ);
    for (let d = addDays(today, -1), i = 0; d >= s.data.start && i < 370; d = addDays(d, -1), i++) if (occursOn(s.data, d) && ex[d]?.movedTo === undefined) { see(d, d); break; }
    const n = newest as { occ: string; day: string } | null, x = n ? ex[n.occ] : undefined;
    if (n && x?.status !== 'done' && !gone(x)) out.push(occurrence(s, n.occ));
  }
  return out.sort((a, b) => b.day!.localeCompare(a.day!) || byTime(a, b));
}
export const backlog = (tasks: Of<TaskData>[]): PlanItem[] => tasks.filter(t => !t.data.date && t.data.status !== 'done' && t.data.status !== 'dropped').map(taskItem).sort((a, b) => Number(b.high) - Number(a.high) || b.at - a.at);
export const sameItem = (a: PlanItem, b: PlanItem): boolean => a.id === b.id && a.occ === b.occ;

/** "All future": the old one ends the day before, the new one keeps what was already changed for later days. */
export function splitSeries(s: TaskSeriesData, occ: string, change: Partial<TaskSeriesData>): { old: TaskSeriesData | null; next: TaskSeriesData } {
  const ex = Object.entries(s.exceptions ?? {}), rule = change.rule ?? s.rule, moved = JSON.stringify(rule) !== JSON.stringify(s.rule);
  const { exceptions: _x, ...rest } = s, next: TaskSeriesData = { ...rest, ...change, start: change.start ?? occ };
  const later = ex.filter(([d, x]) => d >= occ && (!moved || occursOn(next, d) || x.movedTo !== undefined)); if (later.length) next.exceptions = Object.fromEntries(later);
  if (occ <= s.start) return { old: null, next: { ...next, start: change.start ?? s.start } };
  return { old: { ...s, end: addDays(occ, -1), exceptions: Object.fromEntries(ex.filter(([d]) => d < occ)) }, next };
}

export interface Placed<T> { item: T; top: number; height: number; col: number; cols: number }
/** Side by side where blocks overlap. Minutes from midnight. */
export function placeBlocks<T extends { time?: string; duration?: number }>(items: T[], least = 30): Placed<T>[] {
  const list = items.filter(i => i.time).map(item => ({ item, top: minutes(item.time!), height: Math.max(least, item.duration ?? 30), col: 0, cols: 1 })).sort((a, b) => a.top - b.top || b.height - a.height);
  let group: Placed<T>[] = [], end = -1; const close = (): void => { const n = Math.max(1, ...group.map(g => g.col + 1)); group.forEach(g => { g.cols = n; }); group = []; };
  for (const b of list) {
    if (b.top >= end) { close(); end = -1; }
    const used = new Set(group.filter(g => g.top + g.height > b.top).map(g => g.col)); while (used.has(b.col)) b.col++;
    group.push(b); end = Math.max(end, b.top + b.height);
  }
  close(); return list;
}
/** A move on the time grid, kept inside the day. */
export const shiftTime = (time: string, by: number): string => { const v = Math.max(0, Math.min(1425, minutes(time) + by)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
export const monthGrid = (month: string): string[] => { const first = `${month}-01`, from = addDays(first, -weekday(first)), next = addMonths(first, 1), weeks = Math.ceil(diffDays(from, next) / 7); return Array.from({ length: weeks * 7 }, (_, i) => addDays(from, i)); };
