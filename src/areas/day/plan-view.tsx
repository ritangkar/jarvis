// The day's list in parts (FR-DAY-10) and one row of it.
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Button, Card, Empty, IconButton, TickRow, toast } from '../../design/ui';
import { Icon } from '../../design/icon';
import { nowMs, today } from '../../app/boot';
import { href } from '../../app/router';
import { localTime, partOf, PARTS, type Part } from '../../rules/dates';
import { clock, duration, sentence } from '../../rules/format';
import { itemsOn, partOfItem, type PlanItem } from '../../rules/plan';
import { areaName } from '../shared/settings';
import { openEditor, openMove } from './editor';
import { planData, saveSteps, toggle, topKeys } from './service';

export const detail = (i: PlanItem): string => [i.duration ? duration(i.duration) : '', areaName(i.area), i.place ?? '', i.kind === 'series' ? 'Repeats' : '', i.steps.length ? `${i.steps.filter(s => s.done).length} of ${i.steps.length} steps` : ''].filter(Boolean).join(' · ');
/** say and extra: what a list adds of its own, such as "suggested" and a button. */
export function PlanRow({ i, day, say, extra }: { i: PlanItem; day: string; say?: string; extra?: ComponentChildren }) {
  const [open, setOpen] = useState(false), top = topKeys(day).includes(i.id), right = <>{i.high && <span title="High priority"><Icon name="flag" small /><span class="vh">High priority</span></span>}{top && <span title="One of today's five"><Icon name="star" small /><span class="vh">One of today's five</span></span>}{i.time && <span class="nowrap">{clock(i.time)}</span>}{extra}<IconButton label={`Move or open ${i.title}`} icon="ellipsis" onClick={() => openMove(i, day)} /></>;
  if (i.kind === 'appointment') return <div class="tick appt"><button type="button" class="hit" onClick={() => openEditor(i)}><Icon name="calendar" /><span class="t"><span>{i.title}</span><small>{['Appointment', detail(i)].filter(Boolean).join(' · ')}</small></span></button><span class="right">{right}</span></div>;
  const tickStep = async (id: string): Promise<void> => {
    const steps = i.steps.map(s => (s.id === id ? { ...s, done: !s.done } : s)); await saveSteps(i, steps);
    if (steps.every(s => s.done) && !i.done) toast('All steps are done. Finish the task?', async () => { await toggle({ ...i, steps }); }, 'Finish');
  };
  return <><TickRow done={i.done} title={i.title} detail={(say ?? detail(i)) || undefined} onToggle={() => void toggle(i)} right={right} />
    {i.steps.length > 0 && <div class="substeps"><button type="button" class="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide steps' : 'Show steps'}</button>{open && <div class="rows">{i.steps.map(s => <TickRow key={s.id} done={Boolean(s.done)} title={s.text} onToggle={() => void tickStep(s.id)} />)}</div>}</div>}</>;
}
export function DayPlan({ day, title = "Today's plan", extra, skip }: { day: string; title?: string; extra?: ComponentChildren; /** Shown elsewhere on the page. */ skip?: (i: PlanItem) => boolean }) {
  const every = itemsOn(day, planData()), items = skip ? every.filter(i => !skip(i)) : every, tasks = every.filter(i => i.kind !== 'appointment'), isToday = day === today.value, nowPart = partOf(localTime(new Date(nowMs.value))), groups: [Part | null, PlanItem[]][] = [[null, items.filter(i => partOfItem(i) === null)], ...PARTS.map(p => [p, items.filter(i => partOfItem(i) === p)] as [Part, PlanItem[]])];
  return <Card title={title} aside={<span class="rowx">{extra}{tasks.length > 0 && <span>{tasks.filter(i => i.done).length} of {tasks.length}</span>}</span>}>
    {items.length ? groups.filter(([p, l]) => l.length > 0 || (isToday && p === nowPart)).map(([p, l]) => <section aria-label={p ? sentence(p) : 'Any time'} key={p ?? 'any'}><div class="part">{p ? sentence(p) : 'Any time'}{isToday && p === nowPart && <span class="now">Now</span>}</div>{l.length ? <div class="rows">{l.map(i => <div key={i.id + (i.occ ?? '')}><PlanRow i={i} day={day} /></div>)}</div> : <p class="small muted">Nothing for now.</p>}</section>) : <Empty>{every.length ? 'The rest of today is in Focus.' : isToday ? 'Nothing planned yet.' : 'Nothing on this day.'}</Empty>}
    <div class="actions foot"><Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add</Button><a class="btn small" href={href('backlog')}>Backlog</a><a class="btn small" href={href('dump')}>Brain dump</a></div></Card>;
}
