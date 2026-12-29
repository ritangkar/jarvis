// Today's plan and the next seven days on home (5.3, 3).
import { useRef } from 'preact/hooks';
import { Button, IconButton, TickRow } from '../../design/ui';
import { Icon } from '../../design/icon';
import { nowMs, store } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, localTime, minutes } from '../../rules/dates';
import { clockFull, dateTitle, dayShort, plural, sentence } from '../../rules/format';
import { itemsOn, taskItem, type PlanItem } from '../../rules/plan';
import { todayRows } from '../../rules/today-plan';
import { areaName } from '../shared/settings';
import { openEditor, openMove } from './editor';
import { planData, toggle, topKeys } from './service';
import { justAdded } from './type-day';

/** What is on today, and the priorities chosen for today that have another date. */
function itemsToday(day: string): PlanItem[] {
  const all = itemsOn(day, planData()); return [...all, ...topKeys(day).flatMap(k => { const t = store.find('task', k); return t && !all.some(i => i.id === k) && t.deletedAt === null && (t.data.status ?? 'open') !== 'dropped' ? [taskItem(t)] : []; })];
}
const about = (i: PlanItem): string => [areaName(i.area), i.place ?? '', i.steps.length ? `${i.steps.filter(s => s.done).length} of ${plural(i.steps.length, 'step')}` : ''].filter(Boolean).join(', ');
export function TodayPlan({ day }: { day: string }) {
  // A row that was ticked here stays until the page is opened again, so the tick can be seen and taken back.
  const ticked = useRef(new Set<string>()), key = (i: PlanItem): string => i.id + (i.occ ?? ''), time = localTime(new Date(nowMs.value)), all = itemsToday(day), top = topKeys(day), tasks = all.filter(i => i.kind !== 'appointment'), r = todayRows(all, minutes(time), i => ticked.current.has(key(i)) || (!i.done && top.includes(i.id))), timed = r.past.length + r.coming.length > 0;
  const when = (i: PlanItem): string => (i.time ? clockFull(i.time) : i.part ? sentence(i.part) : 'Any time'), row = (i: PlanItem) => { const right = <><span class="when">{when(i)}</span><IconButton label={`Move or open ${i.title}`} icon="ellipsis" onClick={() => openMove(i, day)} /></>; return <div key={key(i)} class={justAdded.value.has(i.id) ? 'fresh' : ''}>{i.kind === 'appointment'
    ? <div class="tick appt"><button type="button" class="hit" onClick={() => openEditor(i)}><Icon name="calendar" /><span class="t"><span>{i.title}</span>{i.place && <small>{i.place}</small>}<span class="vh">, appointment</span></span></button><span class="right">{right}</span></div>
    : <TickRow done={i.done} title={i.title} detail={about(i) || undefined} onToggle={() => { ticked.current.add(key(i)); void toggle(i); }} right={right} />}</div>; };
  return <section class="hcard" aria-label="Today's plan"><div class="hhead"><h2>Today's plan</h2>{tasks.length > 0 && <span>{tasks.filter(i => i.done).length} of {tasks.length} done</span>}</div>
    {all.length ? <div class="nextrows">{r.past.map(row)}{timed && <div class="nowrow"><span>Now</span><i aria-hidden="true" /><span>{clockFull(time)}</span></div>}{r.coming.map(row)}{r.any.map(row)}</div> : <p class="muted">Nothing planned.</p>}
    <div class="nextfoot">{!all.length ? <Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add a task</Button> : r.more > 0 && <a class="link more" href={href('plan')}>{r.more} more</a>}<a class="link" href={href('plan')}>Whole plan<Icon name="chevron-right" small /></a></div></section>;
}
/** Seven days from today, a dot for each thing that is still open. */
export function NextDays({ day }: { day: string }) {
  const p = planData(); return <nav class="hcard days7" aria-label="Next 7 days">{Array.from({ length: 7 }, (_, n) => { const d = addDays(day, n), open = itemsOn(d, p).filter(i => !i.done).length; return <a key={d} href={href(`day/${d}`)} aria-current={n ? undefined : 'date'}><span aria-hidden="true">{n ? dayShort(d) : 'Today'}</span><b aria-hidden="true">{+d.slice(8)}</b><span class="vh">{dateTitle(d)}, {open ? `${open} planned` : 'nothing planned'}</span><span class="dots" aria-hidden="true">{Array.from({ length: Math.min(4, open) }, (_, k) => <i key={k} />)}{open > 4 && <em>+</em>}</span></a>; })}</nav>;
}
