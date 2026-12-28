// Runs the rules over everything on this device and keeps what they noticed. Nothing else is ever changed.
import type { RecType } from '../../data/schema.gen';
import type { Rec } from '../../data/db';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { rulesOf, runRules, type Ctx, type Hit, type RuleSet } from '../../rules/insight';
import { localDay } from '../../rules/dates';
import { doneDays, habits, NONE } from '../habits/service';
import { book, categories, history } from '../money/service';
import { planData } from '../day/service';
import { sessions } from '../body/service';
import { settled } from '../shared/data';

export const INSIGHT_TYPES: RecType[] = ['finding', 'rule', 'account', 'txn', 'category', 'budget', 'bill', 'incomePlan', 'savingsGoal', 'allocation', 'debt', 'asset', 'valuation', 'balanceCheck', 'day', 'session', 'measurement', 'habit', 'task', 'taskSeries', 'appointment', 'project', 'document', 'item', 'upkeep', 'card', 'path', 'trip', 'medicine', 'settings', 'goal'];
export const rules = (): RuleSet[] => rulesOf(store.all('rule'));
const plainOf = <T extends RecType>(t: T) => store.all(t).map(r => ({ id: r.id, data: r.data }));
export function context(): Ctx {
  const done = doneDays();
  return { today: today.value, book: book(), money: history(), cats: categories(true), budgets: store.all('budget'), checks: store.all('balanceCheck'), days: new Map(store.all('day').map(d => [d.day!, d.data])), sessions: sessions(), habits: habits(), habitDays: id => done.get(id) ?? NONE, plan: planData(), tasks: store.all('task'), projects: store.all('project').filter(p => !p.data.archived), documents: plainOf('document'), items: plainOf('item'), upkeep: plainOf('upkeep'), medicines: plainOf('medicine'), cards: plainOf('card'),
    paths: store.all('path').map(p => ({ id: p.id, data: p.data, editedAt: localDay(new Date(p.editedAt)) })), trips: plainOf('trip'), measures: store.all('measurement').map(m => ({ id: m.id, day: m.day!, data: m.data })) };
}
export const hits = (): Hit[] => runRules(rules(), context());
export type Finding = Rec<'finding'>;
export const stateOf = (id: string): string => store.find('finding', id)?.data.state ?? 'new';
const recordOp = (h: Hit, state = 'new', at = Date.now()): Op => ({ put: { type: 'finding', id: h.id, data: { rule: h.rule.id, title: h.title, detail: h.detail, calc: h.calc, period: h.period, why: h.why, refs: h.refs.slice(0, 20), state, at } } });
export const setState = (h: Hit | Finding, state: 'new' | 'seen' | 'dismissed' | 'done') => store.commit([('data' in h ? { edit: h.id, change: ((d: object) => ({ ...d, state })) as never } : store.find('finding', h.id) ? { edit: h.id, change: ((d: object) => ({ ...d, state })) as never } : recordOp(h, state))]);

const KEEP = 366 * 864e5, MOST = 40;
/** Notes down what is new. Waits for the first sync, so another device's answer is never overwritten. Returns how many were added. */
export async function look(): Promise<number> {
  if (!settled()) return 0; await store.load(INSIGHT_TYPES);
  const now = hits(), live = new Set(now.map(h => h.id)), known = new Map(store.withBin('finding').map(f => [f.id, f])), fresh = now.filter(h => !known.has(h.id)).slice(0, MOST), set = (id: string, state: string): Op => ({ edit: id, change: ((d: object) => ({ ...d, state })) as never });
  // What is no longer so is closed by itself, and opened again should it come back.
  const over = store.all('finding').filter(f => f.data.state === 'new' && !f.data.rule.startsWith('quality:') && !live.has(f.id)).slice(0, MOST).map(f => set(f.id, 'done')), again = now.filter(h => known.get(h.id)?.data.state === 'done' && known.get(h.id)?.deletedAt === null).slice(0, MOST).map(h => set(h.id, 'new')), old = store.all('finding').filter(f => f.data.at < Date.now() - KEEP).slice(0, MOST);
  if (fresh.length + old.length + over.length + again.length) await store.commit([...fresh.map(h => recordOp(h)), ...over, ...again, ...old.map((f): Op => ({ bin: f.id }))]);
  await store.setKv('rulesRun', Date.now()); return fresh.length;
}
