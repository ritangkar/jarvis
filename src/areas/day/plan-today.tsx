// Priorities, today's schedule and the next seven days on home (5.4, 2.6 and 2.7).
import { useRef } from 'preact/hooks';
import { IconButton } from '../../design/ui';
import { Icon } from '../../design/icon';
import { nowMs, store } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, fromMinutes, localTime, minutes } from '../../rules/dates';
import { clock, clockFull, dateTitle, dayShort, duration, plural } from '../../rules/format';
import { itemsOn, taskItem, type PlanItem } from '../../rules/plan';
import { quarter, scheduleOf } from '../../rules/schedule';
import { areaName } from '../shared/settings';
import { openEditor, openMove } from './editor';
import { planData, toggle, topKeys } from './service';
import { justAdded } from './type-day';

const keyOf = (i: PlanItem): string => i.id + (i.occ ?? ''), about = (i: PlanItem): string => [areaName(i.area), i.place ?? '', i.steps.length ? `${i.steps.filter(s => s.done).length} of ${plural(i.steps.length, 'step')}` : ''].filter(Boolean).join(', '), fresh = (i: PlanItem): string => (justAdded.value.has(i.id) ? 'fresh' : '');
/** The priorities chosen for today in the owner's order, whatever their date. */
function chosen(day: string, all: PlanItem[]): PlanItem[] { return topKeys(day).slice(0, 5).flatMap(k => { const i = all.find(x => x.id === k); if (i) return [i]; const t = store.find('task', k); return t && t.deletedAt === null && (t.data.status ?? 'open') !== 'dropped' ? [taskItem(t)] : []; }); }
export function Priorities({ day }: { day: string }) {
  // Without priorities the next open tasks stand here. One that was ticked here stays until the page is opened again.
  const kept = useRef(new Set<string>()), all = itemsOn(day, planData()).filter(i => i.kind !== 'appointment'), top = chosen(day, all), open = all.filter(i => !i.done || kept.current.has(keyOf(i))), list = top.length ? top : [...open.filter(i => i.high), ...open.filter(i => !i.high)].slice(0, 3); if (!list.length) return null;
  const title = top.length ? 'Priorities' : 'Next', next = list.findIndex(i => !i.done), done = list.filter(i => i.done).length, rest = all.filter(i => !i.done && !i.time && !list.some(x => keyOf(x) === keyOf(i))).length;
  return <section class="hcard prio" aria-label={title}><div class="hhead"><h2>{title}</h2>{top.length ? <span>{done} done</span> : <span>{all.filter(i => i.done).length} of {all.length} done</span>}</div>
    <div class="prios">{list.map((i, n) => <div key={keyOf(i)} class={`${i.done ? 'done' : n === next ? 'next' : ''} ${fresh(i)}`}><button type="button" role="checkbox" aria-checked={i.done} class="hit" onClick={() => { kept.current.add(keyOf(i)); void toggle(i); }}><span class="no">{i.done ? <Icon name="check" /> : <b>{n + 1}</b>}</span><span class="t"><span>{i.title}</span>{about(i) && <small>{about(i)}</small>}</span></button><IconButton label={`Move or open ${i.title}`} icon="ellipsis" onClick={() => openMove(i, day)} /></div>)}</div>
    <div class="nextfoot">{rest > 0 && <a class="link more" href={href('plan')}>{rest} more</a>}<a class="link" href={href('plan')}>Whole plan<Icon name="chevron-right" small /></a></div></section>;
}
export function Schedule({ day }: { day: string }) {
  const now = minutes(localTime(new Date(nowMs.value))), late = now >= 1080, slots = scheduleOf(itemsOn(day, planData()), now, late), tom = addDays(day, 1), first = late ? itemsOn(tom, planData()).filter(i => !i.done).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))[0] : undefined, add = (from: number): void => openEditor(null, { date: day, time: fromMinutes(quarter(from)) });
  return <section class="hcard sched" aria-label="Today's schedule"><div class="hhead"><h2>Today's schedule</h2></div><div class="slots">
    {slots.map(s => (s.kind === 'free' ? <button type="button" class="free" key={`f${s.from}`} onClick={() => add(s.from)}><span>{s.to === null ? `Free from ${clock(fromMinutes(s.from))}` : `Free until ${clock(fromMinutes(s.to))}`}<span class="vh">, press to add something</span></span>{s.to !== null && <span class="when">{duration(s.to - s.from)}</span>}</button> : <SlotRow key={keyOf(s.item)} i={s.item} />))}
    {!slots.length && <button type="button" class="free" onClick={() => add(Math.min(1410, now + 15))}><span>Nothing with a time today<span class="vh">, press to add something</span></span><Icon name="plus" small /></button>}
    {first && <button type="button" class="slot tom" onClick={() => openEditor(first)}><span class="t">Tomorrow: {first.title}</span><span class="when">{first.time ? clockFull(first.time) : 'Any time'}</span></button>}</div></section>;
}
function SlotRow({ i }: { i: PlanItem }) {
  return <div class={`slot ${i.done ? 'done' : ''} ${fresh(i)}`}>{i.kind === 'appointment' ? <span class="tk"><Icon name="calendar" small /></span> : <button type="button" role="checkbox" class="tk" aria-checked={i.done} aria-label={`${i.title}: done`} onClick={() => void toggle(i)}><span class="box"><Icon name="check" /></span></button>}<button type="button" class="open" onClick={() => openEditor(i)}><span class="t">{i.title}{i.kind === 'appointment' && <span class="vh">, appointment</span>}{i.place && <small>{i.place}</small>}</span><span class="when">{clockFull(i.time!)}</span></button></div>;
}
/** Seven days from today, a dot for each thing that is still open. */
export function NextDays({ day }: { day: string }) {
  const p = planData(); return <nav class="hcard days7" aria-label="Next 7 days">{Array.from({ length: 7 }, (_, n) => { const d = addDays(day, n), open = itemsOn(d, p).filter(i => !i.done).length; return <a key={d} href={href(`day/${d}`)} aria-current={n ? undefined : 'date'}><span aria-hidden="true">{n ? dayShort(d) : 'Today'}</span><b aria-hidden="true">{+d.slice(8)}</b><span class="vh">{dateTitle(d)}, {open ? `${open} planned` : 'nothing planned'}</span><span class="dots" aria-hidden="true">{Array.from({ length: Math.min(4, open) }, (_, k) => <i key={k} />)}{open > 4 && <em>+</em>}</span></a>; })}</nav>;
}
