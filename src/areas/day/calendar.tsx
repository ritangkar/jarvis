// Calendar and backlog (FR-DAY-06, FR-DAY-11, FR-DAY-14).
import { IconButton, Button, Card, Empty, Headline, Item, Loading, Segmented } from '../../design/ui';
import { today } from '../../app/boot';
import { href, replace, route } from '../../app/router';
import { AreaNav } from '../../app/nav';
import { HeadActions } from '../../app/shell';
import { addDays, addMonths, isDate, monthOf, weekStart } from '../../rules/dates';
import { clock, dateLong, dateMid, dateShort, dayName, dayShort, monthLong, plural } from '../../rules/format';
import { backlog, itemsOn, monthGrid } from '../../rules/plan';
import { useState } from 'preact/hooks';
import { useTypes } from '../shared/data';
import { wide } from '../shared/wide';
import { openEditor, openMove } from './editor';
import { Strip } from '../../design/strip';
import { dayMarks } from './evening';
import { DayPlan, detail, PlanRow } from './plan-view';
import { dragProps, Timeline } from './timeline';
import { ExtraRows, Extras, extrasBetween } from './extras';
import { editTask, move, PLAN_TYPES, planData } from './service';
import { dropAct, openBulk } from '../shared/parts';
import { areas, areaName } from '../shared/settings';

type View = 'day' | 'week' | 'month';
export function Calendar() {
  const ready = useTypes(PLAN_TYPES), q = route.value.query, t = today.value, v = (['day', 'week', 'month'].includes(q.get('v') ?? '') ? q.get('v') : 'week') as View, asked = q.get('d'), d = isDate(asked) ? asked : t; if (!ready) return <Loading />;
  const to = (view: View, day: string): void => replace('calendar', { v: view, d: day }), by = (n: number): void => to(v, v === 'month' ? addMonths(`${monthOf(d)}-01`, n) : addDays(d, n * (v === 'week' ? 7 : 1)));
  const mon = weekStart(d), week = Array.from({ length: 7 }, (_, i) => addDays(mon, i)), name = v === 'day' ? dateMid(d) : v === 'week' ? `${dateShort(mon)} to ${dateShort(week[6]!)}` : monthLong(monthOf(d));
  const here = v === 'day' ? [d] : v === 'week' ? week : monthGrid(monthOf(d)).filter(x => monthOf(x) === monthOf(d)), extra = extrasBetween(here[0]!, here[here.length - 1]!), n = here.reduce((s, x) => s + itemsOn(x, planData()).length, 0) + extra.length;
  return <><Headline date="Calendar" main={`${name}.`} second={n ? `${plural(n, 'thing')} planned.` : 'Nothing planned.'} actions={<HeadActions />} /><AreaNav />
    <div class="calbar"><Segmented label="View" value={v} onValue={x => to(x, d)} options={[['day', 'Day'], ['week', 'Week'], ['month', 'Month']]} /><div class="calnav"><IconButton label="Back" icon="chevron-left" onClick={() => by(-1)} /><Button small onClick={() => to(v, t)}>Today</Button><IconButton label="Next" icon="chevron-right" onClick={() => by(1)} /><Button small icon="plus" kind="main" onClick={() => openEditor(null, { date: v === 'month' ? (monthOf(d) === monthOf(t) ? t : d) : v === 'week' && week.includes(t) ? t : d })}>Add</Button></div></div>
    {v === 'month' ? <Month d={d} pick={x => (wide.value ? to('day', x) : to('month', x))} /> : wide.value
      ? <div class="cols two"><div class="stack"><Card title={v === 'day' ? dayName(d) : 'Week'}><Timeline days={here} /></Card>{extra.length > 0 && <Card title="Also in this time"><div class="rows">{extra.map(x => <Item key={x.key} href={x.href} icon={x.icon} title={x.title} detail={`${dateMid(x.day)} · ${x.detail}`} />)}</div></Card>}</div><div class="stack">{v === 'day' && <DayPlan day={d} title="List" />}<BacklogCard drag /></div></div>
      : v === 'day' ? <div class="stack"><DayPlan day={d} title={dayName(d)} /><Extras day={d} /></div> : <div class="stack">{week.map(x => { const l = itemsOn(x, planData()); return <Card key={x} title={<a class="plainlink" href={href('calendar', { v: 'day', d: x })}>{dayName(x)} {dateShort(x)}</a>} aside={x === t && <span class="now">Today</span>}>{l.length > 0 && <div class="rows">{l.map(i => <div key={i.id + (i.occ ?? '')}><PlanRow i={i} day={x} /></div>)}</div>}<ExtraRows list={extra.filter(y => y.day === x)} />{!l.length && !extra.some(y => y.day === x) && <p class="small muted">Nothing planned.</p>}</Card>; })}</div>}</>;
}
function Month({ d, pick }: { d: string; pick: (d: string) => void }) {
  const m = monthOf(d), t = today.value, data = planData(), grid = monthGrid(m), extra = extrasBetween(grid[0]!, grid[grid.length - 1]!), kinds = [...new Map(extra.map(x => [x.kind, x.shape]))];
  return <div class="stack"><Card><div class="month" role="group" aria-label={monthLong(m)}>{Array.from({ length: 7 }, (_, i) => <span class="mhead">{dayShort(addDays('2027-01-04', i))}</span>)}
    {grid.map(x => { const l = itemsOn(x, data), more = extra.filter(y => y.day === x), a = l.filter(i => i.kind === 'appointment').length, k = l.length - a; return <button type="button" key={x} class={`${monthOf(x) !== m ? 'other' : ''} ${x === t ? 'is-today' : ''}`} aria-pressed={x === d} onClick={() => pick(x)}><b>{+x.slice(8)}</b><span class="vh">, {dateLong(x)}: {l.length + more.length ? [k && plural(k, 'task'), a && plural(a, 'appointment'), ...more.map(y => `${y.kind.toLowerCase()} ${y.title}`)].filter(Boolean).join(', ') : 'nothing planned'}. </span>
      {wide.value ? <span class="mitems">{l.slice(0, 3).map(i => <span class={`${i.kind === 'appointment' ? 'sq' : 'ro'} ${i.done ? 'done' : ''}`}>{i.time ? `${clock(i.time)} ` : ''}{i.title}</span>)}{more.slice(0, 2).map(y => <span class={y.shape}>{y.title}</span>)}{l.length > 3 && <span class="more-n">{l.length - 3} more</span>}</span> : <><span class="mstrip">{monthOf(x) === m && x <= t && <Strip size="tiny" list={dayMarks(x)} now={null} />}</span><span class="mdots" aria-hidden="true">{k > 0 && x > t && <i class="ro" />}{a > 0 && x > t && <i class="sq" />}{[...new Set(more.map(y => y.shape))].map(s => <i class={s} />)}</span></>}</button>; })}</div>
    <p class="tiny muted keyline"><span class="mdots"><i class="ro" /></span>Task <span class="mdots"><i class="sq" /></span>Appointment{kinds.map(([k, s]) => <><span class="mdots"><i class={s} /></span>{k}</>)}</p></Card>{!wide.value && <><DayPlan day={d} title={dateMid(d)} /><Extras day={d} /></>}</div>;
}
export function BacklogCard({ drag }: { drag?: boolean }) {
  const [area, setArea] = useState(''), all = backlog(planData().tasks), list = all.filter(i => !area || i.area === area), used = areas().filter(a => all.some(i => i.area === a.id));
  return <Card title="Backlog" aside={all.length > 0 && String(all.length)}>{used.length > 0 && all.length > 3 && <div class="chips">{[['', 'All'], ...used.map(a => [a.id, a.name])].map(([id, n]) => <button type="button" class="chip" aria-pressed={area === id} onClick={() => setArea(id!)}>{n}</button>)}</div>}
    {drag && all.length > 0 && <p class="tiny muted">Drag one onto a time, or press Plan.</p>}
    {list.length ? <ul class="rows">{list.map(i => <li key={i.id} {...(drag ? dragProps(i) : {})}><Item title={<button type="button" class="asbtn" onClick={() => openEditor(i)}>{i.title}</button>} detail={[i.high ? 'High priority' : '', detail(i) || (i.area ? areaName(i.area) : '')].filter(Boolean).join(' · ') || undefined}><span class="rowx"><Button small onClick={() => void move(i, { day: today.value })}>Today</Button><Button small aria-label={`Plan ${i.title}`} onClick={() => openMove(i, today.value)}>Plan</Button></span></Item></li>)}</ul> : <Empty>{all.length ? 'Nothing in this area.' : 'Tasks without a date wait here.'}</Empty>}
    <div class="actions foot"><Button small icon="plus" onClick={() => openEditor(null, { date: null })}>Add a task</Button>{all.length > 2 && !drag && <Button small onClick={() => openBulk('Change several tasks', () => list.map(i => ({ id: i.id, title: i.title, detail: i.area ? areaName(i.area) : undefined })), [{ label: 'Plan for a day', ask: 'date', ops: (id, date) => editTask(id, { date }) }, { label: 'Area', ask: areas().map(a => [a.id, a.name]), ops: (id, area) => editTask(id, { area }) }, dropAct])}>Choose several</Button>}</div></Card>;
}
export function Backlog() {
  const ready = useTypes(PLAN_TYPES); if (!ready) return <Loading />; const n = backlog(planData().tasks).length;
  return <><Headline date="Backlog" main={n ? `${plural(n, 'task')} without a date.` : 'The backlog is empty.'} second={n ? 'No hurry.' : undefined} actions={<HeadActions />} /><AreaNav /><BacklogCard /></>;
}
