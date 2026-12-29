// Calendar and backlog (FR-DAY-06, FR-DAY-11, FR-DAY-14).
import { Button, Card, Empty, Headline, Item, Loading, Period, Segmented } from '../../design/ui';
import { today } from '../../app/boot';
import { href, replace, route } from '../../app/router';
import { AreaNav } from '../../app/nav';
import { HeadActions } from '../../app/shell';
import { addDays, addMonths, isDate, monthOf, weekStart } from '../../rules/dates';
import { clock, dateLong, dateMid, dateMonth, dateShort, dayName, dayShort, monthLong, plural } from '../../rules/format';
import { backlog, itemsOn, monthGrid } from '../../rules/plan';
import { useState } from 'preact/hooks';
import { useTypes } from '../shared/data';
import { wide } from '../shared/wide';
import { openEditor, openMove } from './editor';
import { DayPlan, detail, PlanRow } from './plan-view';
import { BillGroups } from '../money/due';
import { duesUntil } from '../money/service';
import type { DueItem } from '../../rules/book';
import { dragProps, Timeline } from './timeline';
import { WeekList } from './week-list';
import { Icon } from '../../design/icon';
import { ExtraRows, extrasBetween } from './extras';
import { editTask, move, PLAN_TYPES, planData } from './service';
import { AddHere, dropAct, openBulk } from '../shared/parts';
import { areas, areaName } from '../shared/settings';

/** week is the list on a laptop and the agenda on a phone; hours, the lines of the day, only a laptop has. */
type View = 'day' | 'week' | 'hours' | 'month';
const dayMonths = (a: string, b: string): string => `${dateMonth(a)} to ${dateMonth(b)}`;
export function Calendar() {
  const ready = useTypes(PLAN_TYPES), q = route.value.query, t = today.value, v = (['day', 'month', ...(wide.value ? ['hours'] : [])].includes(q.get('v') ?? '') ? q.get('v') : 'week') as View, weekly = v === 'week' || v === 'hours', asked = q.get('d'), d = isDate(asked) ? asked : t; if (!ready) return <Loading />;
  const to = (view: View, day: string): void => replace('calendar', { v: view, d: day }), by = (n: number): void => to(v, v === 'month' ? addMonths(`${monthOf(d)}-01`, n) : addDays(d, n * (weekly ? 7 : 1)));
  const mon = weekStart(d), week = Array.from({ length: 7 }, (_, i) => addDays(mon, i)), name = v === 'day' ? dateMid(d) : weekly ? (v === 'week' && wide.value ? dayMonths : (a: string, b: string) => `${dateShort(a)} to ${dateShort(b)}`)(mon, week[6]!) : monthLong(monthOf(d));
  const here = v === 'day' ? [d] : weekly ? week : monthGrid(monthOf(d)).filter(x => monthOf(x) === monthOf(d)), first = here[0]!, last = here[here.length - 1]!, extra = others(first, last), dues = duesBetween(first, last), n = here.reduce((s, x) => s + itemsOn(x, planData()).length, 0) + extra.length, away = !here.includes(t);
  const said = [n ? `${plural(n, 'thing')} planned` : '', dues.length ? `${plural(dues.length, 'bill')} due` : ''].filter(Boolean).join(', ');
  return <><Headline date="Calendar" main={said ? `${said}.` : 'Nothing planned.'} actions={<HeadActions />} /><AreaNav />
    <AddHere items={[{ label: 'Add to this day', icon: 'calendar-plus', run: () => openEditor(null, { date: here.includes(t) && v !== 'day' ? t : d }) }]} />
    <div class="calbar"><Segmented label="View" value={v} onValue={x => to(x, d)} options={wide.value ? [['week', 'List'], ['hours', 'Hours'], ['month', 'Month']] : [['day', 'Day'], ['week', 'Week'], ['month', 'Month']]} />{wide.value && v === 'day' && <a class="link" href={href('calendar', { v: 'week', d })}><Icon name="arrow-left" small />Back to the week</a>}<Period label={name} back="Back" next="Next" onBack={() => by(-1)} onNext={() => by(1)} now={away ? { name: 'Today', go: () => to(v, t) } : null} /></div>
    {v === 'month' ? <Month d={d} pick={x => (wide.value ? to('day', x) : to('month', x))} /> : wide.value
      ? <div class="stack">{v === 'week' && <WeekList days={week} dues={duesBetween} />}{v === 'hours' && <><div class="backdrag"><BacklogCard drag /></div><Card><Timeline days={here} /></Card></>}<div class={v === 'day' ? 'cols two' : 'cols even'}>{(v !== 'week' || extra.length > 0) && <div class="stack">{v === 'day' && <Card title={dayName(d)}><Timeline days={here} /></Card>}{v !== 'week' && dues.length > 0 && <Card title="Bills"><BillGroups list={dues} first={8} /></Card>}{extra.length > 0 && <Card title="Also in this time"><div class="rows">{extra.map(x => <Item key={x.key} href={x.href} icon={x.icon} title={x.title} detail={`${dateMid(x.day)}, ${x.detail}`} />)}</div></Card>}</div>}<div class="stack">{v === 'day' && <DayPlan day={d} title="List" />}{(v === 'day' || v === 'week') && <BacklogCard drag />}</div></div></div>
      : v === 'day' ? <DayAll day={d} /> : <Card><div class="agenda">{week.map(x => <Agenda key={x} day={x} open={() => to('day', x)} />)}</div></Card>}</>;
}
/** Bills stand in their own groups, so they are not said twice. */
const others = (from: string, to: string) => extrasBetween(from, to).filter(x => !['Bill', 'Loan payment'].includes(x.kind));
const duesBetween = (from: string, to: string): DueItem[] => duesUntil(to).filter(d => d.due >= from);
function DayAll({ day }: { day: string }) { const dues = duesBetween(day, day), more = others(day, day); return <div class="stack"><DayPlan day={day} title={dateMid(day)} />{dues.length > 0 && <Card title="Bills"><BillGroups list={dues} first={8} /></Card>}{more.length > 0 && <Card title="Also on this day"><ExtraRows list={more} /></Card>}</div>; }
/** One day of the week: its date at the left, what is on it at the right. A day with nothing is one quiet line. */
function Agenda({ day, open }: { day: string; open: () => void }) {
  const l = itemsOn(day, planData()), dues = duesBetween(day, day), more = others(day, day), t = day === today.value;
  return <section class={`agday ${t ? 'is-today' : ''}`} aria-label={dateLong(day)}><button type="button" class="agdate" onClick={open}><span>{dayShort(day)} </span><b>{+day.slice(8)}</b><span class="vh"> Open {dateLong(day)}</span></button><div>{l.map(i => <div key={i.id + (i.occ ?? '')}><PlanRow i={i} day={day} /></div>)}{dues.length > 0 && <BillGroups list={dues} first={8} />}<ExtraRows list={more} />{!l.length && !dues.length && !more.length && <p class="muted none">Nothing planned</p>}</div></section>;
}
function Month({ d, pick }: { d: string; pick: (d: string) => void }) {
  const m = monthOf(d), t = today.value, data = planData(), grid = monthGrid(m), extra = extrasBetween(grid[0]!, grid[grid.length - 1]!);
  return <div class="stack"><Card><div class="month" role="group" aria-label={monthLong(m)}>{Array.from({ length: 7 }, (_, i) => <span class="mhead">{dayShort(addDays('2027-01-04', i))}</span>)}
    {grid.map(x => { const l = itemsOn(x, data), more = extra.filter(y => y.day === x), a = l.filter(i => i.kind === 'appointment').length, k = l.length - a, marks = [...l.map(i => (i.kind === 'appointment' ? 'sq' : 'ro')), ...more.map(y => y.shape as string)]; return <button type="button" key={x} class={`${monthOf(x) !== m ? 'other' : ''} ${x === t ? 'is-today' : ''}`} aria-pressed={x === d} aria-current={x === t ? 'date' : undefined} onClick={() => pick(x)}><b>{+x.slice(8)}</b><span class="vh">, {dateLong(x)}: {marks.length ? [k && plural(k, 'task'), a && plural(a, 'appointment'), ...more.map(y => `${y.kind.toLowerCase()} ${y.title}`)].filter(Boolean).join(', ') : 'nothing planned'}. </span>
      {wide.value ? <span class="mitems">{l.slice(0, 3).map(i => <span class={`${i.kind === 'appointment' ? 'sq' : 'ro'} ${i.done ? 'done' : ''}`}>{i.time ? `${clock(i.time)} ` : ''}{i.title}</span>)}{more.slice(0, Math.max(1, 3 - l.length)).map(y => <span class={y.shape}>{y.title}</span>)}{marks.length > 4 && <span class="more-n">{marks.length - 4} more</span>}</span> : <span class="mdots" aria-hidden="true">{marks.length > 3 ? <em>{marks.length}</em> : marks.map((c, n) => <i key={n} class={c} />)}</span>}</button>; })}</div></Card>{!wide.value && <DayAll day={d} />}</div>;
}
export function BacklogCard({ drag }: { drag?: boolean }) {
  const [area, setArea] = useState(''), all = backlog(planData().tasks), list = all.filter(i => !area || i.area === area), used = areas().filter(a => all.some(i => i.area === a.id));
  return <Card title={drag ? 'Backlog' : undefined}>{used.length > 0 && all.length > 3 && <div class="chips">{[['', 'All'], ...used.map(a => [a.id, a.name])].map(([id, n]) => <button type="button" class="chip" aria-pressed={area === id} onClick={() => setArea(id!)}>{n}</button>)}</div>}
    {drag && all.length > 0 && <p class="tiny muted">Drag one onto a day or a time, or pick a date.</p>}
    {list.length ? <ul class="rows">{list.map(i => <li key={i.id} class="backrow" {...(drag ? dragProps(i) : {})}><Item onClick={() => openEditor(i)} title={i.title} detail={[i.high ? 'High priority' : '', detail(i) || (i.area ? areaName(i.area) : '')].filter(Boolean).join(', ') || undefined} /><div class="actions start"><Button small onClick={() => void move(i, { day: today.value })}>Do today<span class="vh">: {i.title}</span></Button><Button small onClick={() => openMove(i, today.value)}>Pick a date<span class="vh"> for {i.title}</span></Button></div></li>)}</ul> : <Empty>{all.length ? 'Nothing in this area.' : 'Tasks without a date wait here.'}</Empty>}
    {all.length > 2 && !drag && <div class="actions start foot"><Button small onClick={() => openBulk('Change several tasks', () => list.map(i => ({ id: i.id, title: i.title, detail: i.area ? areaName(i.area) : undefined })), [{ label: 'Plan for a day', ask: 'date', ops: (id, date) => editTask(id, { date }) }, { label: 'Area', ask: areas().map(a => [a.id, a.name]), ops: (id, area) => editTask(id, { area }) }, dropAct])}>Choose several</Button></div>}</Card>;
}
export function Backlog() {
  const ready = useTypes(PLAN_TYPES); if (!ready) return <Loading />; const n = backlog(planData().tasks).length;
  return <><Headline date="Backlog" main={n ? `${plural(n, 'task')} without a date. No hurry.` : ''} actions={<HeadActions />} /><AreaNav /><AddHere items={[{ label: 'Add a task to the backlog', run: () => openEditor(null, { date: null }) }]} empty={!n} /><BacklogCard /></>;
}
