// Goals, notes, journal and reviews: gathering what the rules need.
import type { RecType } from '../../data/schema.gen';
import type { AnyRec, Rec } from '../../data/db';
import type { Link } from '../../data/shapes';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { REDIRECT_URI } from '../../auth/google';
import { goalState } from '../../rules/book';
import { goalFacts, progressOn, type GoalLogs } from '../../rules/mind';
import type { ReviewInput } from '../../rules/review';
import { localDay } from '../../rules/dates';
import { kg, pct, plural, rupees } from '../../rules/format';
import { doneDays, habits, NONE } from '../habits/service';
import { accounts, history } from '../money/service';
import { planData } from '../day/service';
import { sessions } from '../body/service';
import { hrefOf } from '../shared/names';

export const MIND_TYPES: RecType[] = ['goal', 'note', 'review', 'settings', 'day', 'mealDay', 'task', 'taskSeries', 'appointment', 'habit', 'savingsGoal', 'allocation', 'txn', 'account', 'incomePlan', 'bill', 'debt', 'session', 'balanceCheck', 'project', 'contact', 'visit', 'achievement', 'importantDate', 'category', 'workTarget', 'moment'];
export type Goal = Rec<'goal'>;
export const goals = (): Goal[] => store.all('goal').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || a.createdAt - b.createdAt);
export function logs(): GoalLogs {
  const done = doneDays(), allocs = store.all('allocation');
  return { weights: store.all('day').flatMap(d => (d.data.weightG ? [{ day: d.day!, grams: d.data.weightG }] : [])), workouts: store.all('session').map(s => s.day!), habitDays: id => done.get(id) ?? NONE, saved: (id, on) => { const g = store.find('savingsGoal', id); return g ? { saved: goalState(g, allocs.filter(a => a.day! <= on), on).saved, target: g.data.target } : null; } };
}
export const progress = (g: Goal, on = today.value): number | null => progressOn(g.data, logs(), on);
/** "How this is worked out", in words with the figures used. */
export function howWorked(g: Goal): string {
  const f = goalFacts(g.data, logs(), today.value), m = g.data.metric ?? {}; if (!f) return 'What this goal counts is not here any more. Edit the goal to choose again.';
  switch (f.method) {
    case 'savings': return `${rupees(f.saved)} saved of ${rupees(f.target)}, from the savings goal ${store.find('savingsGoal', m.savingsGoalId)?.data.name ?? ''}.`;
    case 'weight': return f.current === null ? `From ${kg(f.startValue)} to ${kg(f.targetValue)}. Log a weight in the check-in to see progress.` : `From ${kg(f.startValue)} to ${kg(f.targetValue)}. The latest weight is ${kg(f.current)}.`;
    case 'count': return `${plural(f.count, 'workout')} since ${m.start ?? 'the start'}, of ${f.targetValue}.`; case 'habit': return `${store.find('habit', m.habitId)?.data.name ?? 'The habit'} done ${plural(f.count, 'time')} since ${m.start ?? 'the start'}, of ${f.targetValue}.`;
    default: return f.milestones?.length ? `${f.milestones.filter(x => x.done).length} of ${f.milestones.length} milestones done.` : 'Add a milestone to see progress.';
  }
}
export const sayProgress = (p: number | null, g: Goal): string => (p === null ? (g.data.method === 'milestones' ? 'Add a milestone' : 'No data yet') : pct(p));

// ---------- links to other records: an address of this app, kept as an ordinary link ----------
export const recordLink = (r: AnyRec, label: string): Link => { const h = hrefOf(r) ?? ''; return { label, url: REDIRECT_URI + (h.split('/').includes(r.id) ? h : `${h}/${r.id}`) }; };
const LINKED = ['goal', 'project', 'contact', 'visit', 'workTarget', 'achievement'] as const;
/** false when the linked record was deleted. A link without an ID is never called missing. */
export const linkAlive = (l: Link): boolean => { const id = l.url.split('/').pop()!; if (!/_[a-z0-9]+$/i.test(id)) return true; return LINKED.some(t => { const r = store.find(t, id); return Boolean(r && r.deletedAt === null); }); };
export const isRecordLink = (l: Link): boolean => l.url.startsWith(`${REDIRECT_URI}#/`);
export const localHref = (l: Link): string => l.url.slice(REDIRECT_URI.length);
/** Notes of any kind that point at this record. */
export const notesAbout = (id: string): Rec<'note'>[] => store.all('note').filter(n => n.data.links?.some(l => isRecordLink(l) && l.url.split('/').includes(id))).sort((a, b) => b.createdAt - a.createdAt);

export const setGoalOf = (type: 'task' | 'taskSeries' | 'habit', id: string, goalId: string | undefined): Op => ({ edit: id, type, change: ((d: Record<string, unknown>) => { const x = { ...d }; if (goalId) x.goalId = goalId; else delete x.goalId; return x; }) as never });

export function reviewInput(): ReviewInput {
  const l = logs();
  return { today: today.value, days: new Map(store.all('day').map(d => [d.day!, d.data])), mealDays: new Set(store.all('mealDay').filter(d => Object.keys(d.data.items ?? {}).length > 0).map(d => d.day!)), plan: planData(), habits: habits().concat(habits(true)), habitDays: id => l.habitDays(id) as ReadonlySet<string>, money: history(), hasMoney: accounts().length > 0, sessions: sessions(),
    goals: store.all('goal').map(g => ({ id: g.id, data: g.data, editedAt: localDay(new Date(g.editedAt)) })), logs: l, achievements: store.all('achievement').map(a => ({ day: a.day!, title: a.data.title })), checks: store.all('balanceCheck').map(c => c.day!) };
}
