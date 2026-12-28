// "What should I focus on today?" (V3-4.2). Suggestions with their reasons. Only what is pressed is changed.
import { Button, Card, Empty, Headline, IconButton, Loading, Remind, TickRow } from '../../design/ui';
import type { RecType } from '../../data/schema.gen';
import { nowMs, store, today } from '../../app/boot';
import { href } from '../../app/router';
import { AreaNav } from '../../app/nav';
import { HeadActions } from '../../app/shell';
import { focus, freeMinutes, type Focus, type FocusTask } from '../../rules/focus';
import { localTime } from '../../rules/dates';
import { duration, joinAnd, plural, sentence } from '../../rules/format';
import { backlog, itemsOn, leftovers, sameItem, type PlanItem } from '../../rules/plan';
import { habits, habitCount } from '../habits/service';
import { dayOf, editDay } from '../shared/day';
import { settings } from '../shared/settings';
import { save, useTypes } from '../shared/data';
import { openMove } from './editor';
import { moveOps, planData, PLAN_TYPES, setHigh, setRank, setTop, toggle, topKeys } from './service';

export const FOCUS_TYPES: RecType[] = [...PLAN_TYPES, 'project', 'goal'];
const keyOf = (i: PlanItem): string => i.id;
/** Tasks of today, late ones, and important ones from the backlog. A repeating task that is on today's list again counts as today's, not as the one that was missed. */
export function candidates(): PlanItem[] { const t = today.value, p = planData(), now = itemsOn(t, p), l = [...now.filter(i => i.kind !== 'appointment' && !i.done), ...leftovers(t, p).filter(x => x.kind !== 'series' || !now.some(y => y.id === x.id))]; for (const b of backlog(p.tasks)) if (b.high || store.find('task', b.id)?.data.projectId || store.find('task', b.id)?.data.goalId) l.push(b); return l.filter((x, i) => l.findIndex(y => sameItem(x, y)) === i); }
export function suggestions(): { list: Focus[]; items: Map<string, PlanItem>; free: number } {
  const t = today.value, d = dayOf(t), items = new Map(candidates().map(i => [keyOf(i), i])), put = new Set(Object.entries(d.prompts ?? {}).filter(([k, v]) => k.startsWith('focus:') && v.dismissed).map(([k]) => k.slice(6))), now = localTime(new Date(nowMs.value)), appts = itemsOn(t, planData()).filter(i => i.kind === 'appointment').map(a => ({ time: a.time!, duration: a.duration }));
  const tasks = [...items.values()].map((i): FocusTask => { const r = store.find('task', i.id)?.data, s = store.find('taskSeries', i.id)?.data; return { key: keyOf(i), id: i.id, title: i.title, day: i.day, time: i.time, duration: i.duration, high: i.high, data: r, projectId: r?.projectId ?? s?.projectId, goalId: r?.goalId ?? s?.goalId }; });
  return { items, free: freeMinutes(now, appts), list: focus({ today: t, now, tasks, appointments: appts, projects: new Map(store.all('project').map(p => [p.id, p.data])), goals: new Map(store.all('goal').map(g => [g.id, g.data])), topGoal: settings().topGoalId, energy: d.energy, open: new Set(store.all('task').filter(x => (x.data.status ?? 'open') === 'open').map(x => x.id)), put }) };
}
export function FocusPage() {
  const ready = useTypes(FOCUS_TYPES); if (!ready) return <Loading />;
  const t = today.value, { list, items, free } = suggestions(), top = topKeys(t), chosen = top.flatMap(k => items.get(k) ?? itemsOn(t, planData()).find(i => i.id === k) ?? []), more = list.filter(f => !top.includes(f.task.key)).slice(0, 8), h = habitCount(t), left = habits().length ? h.all - h.done : 0;
  const take = (f: Focus): void => { const i = items.get(f.task.key)!, ops = [...(i.day !== t ? moveOps(i, { day: t }) : []), setTop(t, [i.id])]; void save(store.commit(ops, { atomic: ops.length > 1 }), `${i.title} is one of today's five.`); }, move = (n: number, by: number): void => { const k = chosen.map(i => i.id), a = k[n]!, b = k[n + by]!; k[n] = b; k[n + by] = a; void save(store.commit([setRank(t, k)]), 'Moved.'); };
  return <><Headline date="Focus" main={more[0] && !chosen.length ? `Start with ${more[0].task.title}.` : chosen.length ? `${sentence(plural(chosen.filter(c => !c.done).length, 'thing'))} chosen.` : 'Nothing presses today.'} second={free ? `${duration(free)} free until 9 pm.` : undefined} actions={<HeadActions />} /><AreaNav /><div class="cols two"><div class="stack">
    <Card title="Your choice for today" aside={`${chosen.length} of 5`}>{chosen.length ? <div class="rows">{chosen.map((i, n) => <TickRow key={i.id} done={i.done} title={i.title} detail={[i.duration && duration(i.duration), i.high && 'important'].filter(Boolean).join(' · ') || undefined} onToggle={() => void toggle(i)} right={<>{n > 0 && <IconButton label={`Move ${i.title} up`} icon="arrow-up" onClick={() => move(n, -1)} />}{n < chosen.length - 1 && <IconButton label={`Move ${i.title} down`} icon="arrow-down" onClick={() => move(n, 1)} />}<IconButton label={`Take ${i.title} off`} icon="x" onClick={() => void save(store.commit([setTop(t, [], [i.id])]), 'Taken off. The task stays.')} /></>} />)}</div> : <Empty>Take a suggestion, or none. Up to five.</Empty>}</Card>
    {more.length > 0 && <Card title="Suggested"><div class="stack">{more.map(f => { const i = items.get(f.task.key)!; return <div class="stack-s" key={f.task.key}><p class="strong">{f.task.title}</p><p class="small muted">{sentence(joinAnd(f.reasons))}.{f.task.duration ? ` About ${duration(f.task.duration)}.` : ''}</p><div class="actions"><Button small kind="main" disabled={chosen.length >= 5} onClick={() => take(f)}>Take it<span class="vh">: {f.task.title}</span></Button><Button small onClick={() => openMove(i, t)}>Move<span class="vh"> {f.task.title}</span></Button>{!i.high && <Button small onClick={() => void setHigh(i, true)}>Important<span class="vh">: {f.task.title}</span></Button>}<Button small onClick={() => void save(store.commit([editDay(t, d => ({ ...d, prompts: { ...d.prompts, [`focus:${f.task.key}`]: { dismissed: true, at: Date.now() } } }))]), 'Not today.')}>Not today<span class="vh">: {f.task.title}</span></Button></div></div>; })}</div></Card>}</div>
    <div class="stack"><Card title="How it is chosen"><p class="small">Points for being late, planned for today, important, close to a project's deadline or good for a goal. Fewer when it waits for another task or is longer than the time left. If you noted your energy, short and long tasks count accordingly.</p></Card>{left > 0 && <Card title="Habits"><p>{plural(left, 'habit')} left today.</p><a class="link" href={href('habits')}>Open habits</a></Card>}<Remind>A suggestion by fixed rules. Nothing is moved unless you press it.</Remind></div></div></>;
}
