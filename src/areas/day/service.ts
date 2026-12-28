// Changes to the plan. Every one is a single save with an Undo.
import type { RecType, TaskData, TaskSeriesData } from '../../data/schema.gen';
import type { Exception } from '../../data/shapes';
import type { Done, Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { addDays, type Part } from '../../rules/dates';
import { splitSeries, type PlanData, type PlanItem } from '../../rules/plan';
import { dayOf, editDay } from '../shared/day';
import { save } from '../shared/data';
import { dateMid } from '../../rules/format';

export const PLAN_TYPES: RecType[] = ['task', 'taskSeries', 'appointment', 'day', 'habit', 'settings', 'bill', 'txn', 'debt', 'account', 'incomePlan', 'savingsGoal', 'allocation', 'category', 'balanceCheck', 'mealDay', 'foodTarget', 'medicine', 'food', 'recipe', 'goal', 'session', 'importantDate', 'document', 'learning', 'visit', 'contact', 'review', 'backupLog', 'finding', 'rule', 'project', 'trip'];
export const planData = (): PlanData => ({ tasks: store.all('task'), series: store.all('taskSeries'), appointments: store.all('appointment') });

const put = <T extends object>(d: T, change: Partial<T>): T => { const o = { ...d, ...change } as Record<string, unknown>; for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === '') delete o[k]; return o as T; };
export const editTask = (id: string, change: Partial<TaskData>): Op => ({ edit: id, type: 'task', change: ((d: TaskData) => put(d, change)) as never });
/** One occurrence. An empty mark is removed, so the record stays small. */
export const editOccurrence = (id: string, occ: string, change: (x: Exception) => Exception): Op => ({ edit: id, type: 'taskSeries', change: ((d: TaskSeriesData) => {
  const ex = { ...d.exceptions }, x = change({ ...ex[occ] }); if (x.movedTo === occ) delete x.movedTo; if (x.override && !Object.keys(x.override).length) delete x.override;
  for (const k of Object.keys(x) as (keyof Exception)[]) if (x[k] === undefined) delete x[k]; if (Object.keys(x).length) ex[occ] = x; else delete ex[occ]; return { ...d, exceptions: ex };
}) as never });
const override = (x: Exception, o: Record<string, unknown>): Exception => ({ ...x, override: put({ ...x.override }, o) });

export function toggleOp(i: PlanItem, done = !i.done): Op {
  if (i.kind === 'series') return editOccurrence(i.id, i.occ!, x => (done ? { ...x, status: 'done', doneAt: Date.now() } : { ...x, status: undefined, doneAt: undefined }));
  return editTask(i.id, done ? { status: 'done', doneAt: Date.now() } : { status: 'open', doneAt: undefined });
}
export const toggle = (i: PlanItem): Promise<Done | null> => save(store.commit([toggleOp(i)]), i.done ? 'Open again.' : 'Done.');

export interface Move { day?: string | null; time?: string | null; part?: Part | null }
export function moveOps(i: PlanItem, m: Move): Op[] {
  const time = m.time === undefined ? undefined : m.time ?? '', part = m.part === undefined ? undefined : m.part ?? '', when = { ...(time !== undefined ? { time } : {}), ...(part !== undefined ? { part } : {}) };
  if (i.kind === 'appointment') return [{ edit: i.id, type: 'appointment', change: ((d: object) => put(d, { ...(m.day ? { date: m.day } : {}), ...(m.time ? { time: m.time } : {}) } as object)) as never }];
  if (i.kind === 'task') { // Moving a task that was due, or due sooner, to a later day counts as postponing it (V3-4.4).
    const later = i.day !== null && (m.day === null || (m.day !== undefined && m.day !== null && m.day > i.day)), moved = later ? { moved: (store.find('task', i.id)?.data.moved ?? 0) + 1 } : {};
    return [editTask(i.id, { ...when, ...moved, ...(m.day !== undefined ? { date: m.day ?? undefined } : {}), ...(m.day === null ? { time: undefined } : {}) } as Partial<TaskData>)];
  }
  if (m.day === null) return [editOccurrence(i.id, i.occ!, x => ({ ...x, status: 'skipped' })), { put: { type: 'task', data: put({ title: i.title, area: i.area, duration: i.duration, priority: i.high ? 1 : undefined, steps: i.steps.length ? i.steps : undefined, status: 'open' } as TaskData, {}) } }];
  return [editOccurrence(i.id, i.occ!, x => ({ ...(Object.keys(when).length ? { ...x, override: { ...x.override, ...(time !== undefined ? { time } : {}), ...(part !== undefined ? { part } : {}) } } : x), ...(m.day ? { movedTo: m.day } : {}) }))];
}
export const move = (i: PlanItem, m: Move, said?: string): Promise<Done | null> => { const ops = moveOps(i, m); return save(store.commit(ops, { atomic: ops.length > 1 }), said ?? (m.day === null ? 'Moved to later.' : m.day ? `Moved to ${m.day === today.value ? 'today' : m.day === addDays(today.value, 1) ? 'tomorrow' : dateMid(m.day)}.` : 'Moved.')); };
export const drop = (i: PlanItem): Promise<Done | null> => (i.kind === 'series' ? save(store.commit([editOccurrence(i.id, i.occ!, x => ({ ...x, status: 'dropped' }))]), 'Dropped this one. The others stay.') : save(store.remove(i.id), i.kind === 'task' ? 'Dropped. It is in the bin for 30 days.' : 'Deleted. It is in the bin for 30 days.'));
export const setHigh = (i: PlanItem, high: boolean): Promise<Done | null> => save(store.commit([i.kind === 'series' ? editOccurrence(i.id, i.occ!, x => override(x, { priority: high ? 1 : 2 })) : editTask(i.id, { priority: high ? 1 : undefined })]), high ? 'High priority.' : 'Normal priority.');
export const saveSteps = (i: PlanItem, steps: PlanItem['steps']): Promise<Done> => store.commit([i.kind === 'series' ? editOccurrence(i.id, i.occ!, x => override(x, { steps })) : editTask(i.id, { steps })]);

/** Changes this and every later occurrence, or ends the series when change is null. */
export function futureOps(id: string, occ: string, change: Partial<TaskSeriesData> | null): Op[] {
  const s = store.find('taskSeries', id)!.data;
  if (!change) return occ <= s.start ? [{ bin: id }] : [{ edit: id, change: ((d: TaskSeriesData) => ({ ...d, end: addDays(occ, -1), exceptions: Object.fromEntries(Object.entries(d.exceptions ?? {}).filter(([k]) => k < occ)) })) as never }];
  const { old, next } = splitSeries(s, occ, change), clean = put(next, {});
  return old ? [{ edit: id, change: (() => old) as never }, { put: { type: 'taskSeries', data: clean } }] : [{ edit: id, change: (() => clean) as never }];
}

// ---------- priorities of the day (up to 5, D-107) ----------
export const topKeys = (day: string): string[] => { const d = dayOf(day), at = (k: string): number => d.rank?.[k] ?? 99; return Object.entries(d.top ?? {}).filter(([, v]) => v).map(([k]) => k).sort((a, b) => at(a) - at(b)); };
/** The order the owner gave the priorities of a day. */
export const setRank = (day: string, keys: string[]): Op => editDay(day, d => ({ ...d, rank: Object.fromEntries(keys.map((k, i) => [k, i + 1])) }));
export const setTop = (day: string, on: string[], off: string[] = []): Op => editDay(day, d => { const top = { ...d.top }; on.forEach(k => { top[k] = true; }); off.forEach(k => { delete top[k]; }); return { ...d, top }; });
export const setPlanned = (day: string): Promise<Done> => store.commit([editDay(day, d => ({ ...d, planned: true }))]);

// ---------- water ----------
export const waterOn = (day: string): number | null => { const w = Object.values(dayOf(day).water ?? {}); return w.length ? w.reduce((a, b) => a + b, 0) : null; };
