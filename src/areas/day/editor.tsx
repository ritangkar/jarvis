// Add or change a task, a repeating task or an appointment, and the small "move" menu.
import { useState } from 'preact/hooks';
import { Button, DateField, Err, IconButton, NumberField, Segmented, Select, Sheet, Switch, TextField, TimeField, toast } from '../../design/ui';
import type { TaskData, TaskSeriesData } from '../../data/schema.gen';
import type { Link, Rule, Step } from '../../data/shapes';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { addDays, weekday, type Part } from '../../rules/dates';
import { appointmentItem, occurrence, sayRule, taskItem, type PlanItem } from '../../rules/plan';
import { dateMid } from '../../rules/format';
import { closeSheet, openSheet } from '../shared/sheets';
import { badLink, cleanLinks, LinksEditor, MicButton, More, stepId, useForm } from '../shared/form';
import { areas } from '../shared/settings';
import { save, trySave } from '../shared/data';
import { drop, editOccurrence, futureOps, move, setHigh, setTop, toggle, topKeys } from './service';

type Repeat = 'none' | Rule['freq'];
interface F { kind: 'task' | 'appointment'; title: string; date: string | null; time: string; part: '' | Part; duration: number | null; area: string; high: boolean; notes: string; links: Link[]; steps: Step[]; repeat: Repeat; days: number[]; place: string; goalId: string }
const PARTS: ['' | Part, string][] = [['', 'Any time'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const blank = (p: Partial<F>): F => ({ kind: 'task', title: '', date: null, time: '', part: '', duration: null, area: '', high: false, notes: '', links: [], steps: [], repeat: 'none', days: [], place: '', goalId: '', ...p });
const undef = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null)) as T;
const taskOf = (f: F): TaskData => undef({ title: f.title.trim(), date: f.date ?? undefined, time: f.date ? f.time : undefined, part: f.time && f.date ? undefined : f.part || undefined, duration: f.duration ?? undefined, area: f.area, priority: f.high ? 1 : undefined, notes: f.notes.trim(), links: cleanLinks(f.links), goalId: f.goalId || undefined, steps: f.steps.some(s => s.text.trim()) ? f.steps.filter(s => s.text.trim()).map(s => ({ ...s, text: s.text.trim() })) : undefined });
const ruleFrom = (f: F, start: string): Rule => (f.repeat === 'weekly' ? { freq: 'weekly', days: [...(f.days.length ? f.days : [weekday(start)])].sort((a, b) => a - b) } : f.repeat === 'daily' ? { freq: 'daily' } : { freq: f.repeat as 'monthly', dayOfMonth: +start.slice(8) });

/** From a button: a new one, or the one that is open in the plan. */
export function openEditor(item?: PlanItem | null, preset: Partial<F> = {}): void { openSheet(() => <Editor item={item ?? null} preset={preset} />); }
function Editor({ item, preset }: { item: PlanItem | null; preset: Partial<F> }) {
  const series = item?.kind === 'series' ? store.find('taskSeries', item.id)?.data : undefined, task = item?.kind === 'task' ? store.find('task', item.id)?.data : undefined, appt = item?.kind === 'appointment' ? store.find('appointment', item.id)?.data : undefined;
  const now = series && item?.occ ? { ...series, ...(series.exceptions?.[item.occ]?.override as Partial<TaskSeriesData> | undefined) } : undefined, src = task ?? now;
  const first = item ? blank({ kind: appt ? 'appointment' : 'task', title: item.title, date: item.day, time: item.time ?? '', part: item.part ?? '', duration: item.duration ?? null, area: item.area ?? '', high: item.high, notes: (appt ?? src)?.notes ?? '', links: (appt ?? src)?.links ?? [], steps: item.steps, repeat: series?.rule.freq ?? 'none', days: series?.rule.days ?? [], place: appt?.place ?? '', goalId: (task ?? series)?.goalId ?? '' }) : blank(preset);
  const form = useForm<F>(first, item ? undefined : 'new-task'), { v: f, set } = form, [scope, setScope] = useState<'one' | 'all'>('one'), [err, setErr] = useState<string | null>(null), [sure, setSure] = useState(false), [step, setStep] = useState('');
  if (!form.ready) return null;
  const isTask = f.kind === 'task', one = series && scope === 'one', close = (): void => { form.clear(); closeSheet(); };
  const submit = async (): Promise<void> => {
    if (!f.title.trim()) { setErr('Type what it is.'); return; } const bad = badLink(f.links); if (bad) { setErr(bad); return; }
    const typed = step.trim() ? { ...f, steps: [...f.steps, { id: stepId(), text: step.trim() }] } : f, t = taskOf(typed), said = item ? 'Saved.' : isTask ? (t.date ? 'Task added.' : 'Task added to the backlog.') : 'Appointment added.'; let ops: Op[];
    if (!isTask) {
      if (!f.date) { setErr('Choose a day for the appointment.'); return; } if (!f.time) { setErr('Choose a time for the appointment.'); return; }
      const data = undef({ title: t.title, date: f.date, time: f.time, duration: f.duration ?? undefined, place: f.place.trim(), notes: t.notes, links: t.links, sourceRef: appt?.sourceRef });
      ops = [{ put: { type: 'appointment', id: appt ? item!.id : undefined, data } }]; if (item && !appt) ops.push(...(series ? futureOps(item.id, item.occ!, null) : [{ bin: item.id }]));
    } else if (one) {
      const { date, steps, goalId: _g, ...rest } = t, same = (k: keyof typeof rest, val: unknown): boolean => JSON.stringify(series[k as keyof TaskSeriesData]) === JSON.stringify(val), o: Record<string, unknown> = {};
      for (const [k, val] of Object.entries({ title: rest.title, time: rest.time ?? '', part: rest.part ?? '', duration: rest.duration, area: rest.area ?? '', priority: f.high ? 1 : 2, notes: rest.notes ?? '', links: rest.links ?? [] })) if (val !== undefined && !same(k as 'title', val) && !(series[k as 'title'] === undefined && (val === '' || val === 2 || (Array.isArray(val) && !val.length)))) o[k] = val;
      if (steps && JSON.stringify(steps.map(s => [s.id, s.text, !!s.done])) !== JSON.stringify((series.steps ?? []).map(s => [s.id, s.text, false]))) o.steps = steps;
      ops = [editOccurrence(item!.id, item!.occ!, x => ({ ...x, override: o, movedTo: date && date !== item!.occ ? date : undefined }))];
    } else if (f.repeat !== 'none') {
      const start = f.date ?? today.value, { date: _d, steps, ...rest } = t, data: TaskSeriesData = { ...rest, steps: steps?.map(s => ({ id: s.id, text: s.text })), rule: ruleFrom(f, start), start } as TaskSeriesData;
      if (series) { const keep = { notes: undefined, links: undefined, time: undefined, part: undefined, duration: undefined, area: undefined, priority: undefined, steps: undefined, goalId: undefined }; ops = futureOps(item!.id, item!.occ!, { ...keep, ...data, start: start > item!.occ! ? start : undefined }); }
      else ops = [{ put: { type: 'taskSeries', data: undef(data) } }, ...(item ? [{ bin: item.id }] : [])];
    } else if (series) ops = [...futureOps(item!.id, item!.occ!, null), { put: { type: 'task', data: { ...t, status: 'open' } } }];
    else ops = task ? [{ edit: item!.id, change: ((d: TaskData) => undef({ ...t, status: d.status, doneAt: d.doneAt, sourceRef: d.sourceRef })) as never }] : [{ put: { type: 'task', data: { ...t, status: 'open' } } }, ...(item ? [{ bin: item.id } as Op] : [])];
    const e = await trySave(store.commit(ops, { atomic: ops.length > 1 }), said); if (e) setErr(e); else close();
  };
  const del = async (): Promise<void> => { const ok = !series ? await drop(item!) : scope === 'one' ? await drop(item!) : await save(store.commit(futureOps(item!.id, item!.occ!, null)), 'It stops here. Earlier ones stay.'); if (ok) close(); };
  const start = f.date ?? today.value;
  return <Sheet title={item ? (isTask ? 'Task' : 'Appointment') : isTask ? 'New task' : 'New appointment'} dirty={form.dirty} onClose={close} footer={sure
    ? <><p class="grow strong" role="alert">{series && scope === 'all' ? 'End this and all later ones?' : 'Move it to the bin?'}</p><Button onClick={() => setSure(false)}>Keep it</Button><Button kind="danger" onClick={() => void del()}>{series && scope === 'all' ? 'End it' : 'Yes, drop it'}</Button></>
    : <>{item && <Button kind="danger" onClick={() => setSure(true)}>Drop</Button>}<Button kind="main" onClick={() => void submit()}>{item ? 'Save' : 'Add'}</Button></>}>
    {!item && <Segmented label="Kind" value={f.kind} onValue={kind => set({ kind })} options={[['task', 'Task'], ['appointment', 'Appointment']]} />}
    {form.restored && !item && <p class="small muted" role="status">This is what you were typing last time.</p>}
    {series && <Segmented label="Change" showLabel value={scope} onValue={setScope} options={[['one', 'This one'], ['all', 'All future ones']]} />}
    <TextField label={isTask ? 'What needs doing?' : 'What is it?'} auto value={f.title} onValue={title => { set({ title }); setErr(null); }} onEnter={() => void submit()} error={err} />
    {isTask && f.area !== 'work' && <MicButton onText={t => set({ title: f.title ? `${f.title} ${t}` : t })} />}
    <DateField label={series && scope === 'all' ? 'Starting' : 'Day'} today={today.value} value={f.date} clearable={isTask && !series && f.repeat === 'none'} hint={isTask && !f.date && f.repeat === 'none' ? 'With no date it waits in the backlog.' : undefined} onValue={date => set({ date })} />
    {(f.date || !isTask || f.repeat !== 'none') && <div class="g2"><TimeField label={isTask ? 'Time (optional)' : 'Time'} value={f.time} onValue={time => set({ time })} /><NumberField label="Length" unit="minutes" step={15} min={0} max={1440} value={f.duration} onValue={duration => set({ duration })} /></div>}
    {isTask && !f.time && <Segmented label="Part of the day" showLabel value={f.part} onValue={part => set({ part })} options={PARTS} />}
    {!isTask && <TextField label="Place (optional)" value={f.place} onValue={place => set({ place })} />}
    {isTask && <div class="g2"><Select label="Area" none="None" value={f.area} onValue={area => set({ area })} options={areas().map(a => [a.id, a.name])} /><Switch label="High priority" value={f.high} onValue={high => set({ high })} /></div>}
    <More open={Boolean(item && (f.notes || f.links.length || f.steps.length || series))}>
      {isTask && !one && <><Select label="Repeats" value={f.repeat} onValue={r => set({ repeat: r as Repeat, days: r === 'weekly' && !f.days.length ? [weekday(start)] : f.days })} options={[['none', "Doesn't repeat"], ['daily', 'Every day'], ['weekly', 'On chosen days'], ['monthly', 'Every month']]} />
        {f.repeat === 'weekly' && <div class="chips" role="group" aria-label="Days">{DAYS.map((d, i) => <button type="button" class="chip" aria-pressed={f.days.includes(i)} onClick={() => set({ days: f.days.includes(i) ? f.days.filter(x => x !== i) : [...f.days, i] })}>{d}</button>)}</div>}
        {f.repeat !== 'none' && <p class="small muted">{sayRule(ruleFrom(f, start), start)}, from {dateMid(start)}.</p>}</>}
      {isTask && <div class="field"><span class="lab">Steps</span><ul class="stack-s">{f.steps.map((s, i) => <li class="rowx" key={s.id}><input class="in grow" aria-label={`Step ${i + 1}`} value={s.text} maxLength={200} onInput={e => set({ steps: f.steps.map(x => (x.id === s.id ? { ...x, text: e.currentTarget.value } : x)) })} /><IconButton label={`Remove step ${i + 1}`} icon="x" onClick={() => set({ steps: f.steps.filter(x => x.id !== s.id) })} /></li>)}</ul>
        <div class="rowx"><input class="in grow" aria-label="New step" placeholder="Add a step" value={step} maxLength={200} onInput={e => setStep(e.currentTarget.value)} onKeyDown={e => { if (e.key === 'Enter' && step.trim()) { e.preventDefault(); set({ steps: [...f.steps, { id: stepId(), text: step.trim() }] }); setStep(''); } }} /><Button small disabled={!step.trim()} onClick={() => { set({ steps: [...f.steps, { id: stepId(), text: step.trim() }] }); setStep(''); }}>Add step</Button></div></div>}
      {isTask && !one && store.all('goal').length > 0 && <Select label="Goal" none="None" value={f.goalId} onValue={goalId => set({ goalId })} options={store.all('goal').filter(g => g.data.status === 'active' || g.id === f.goalId).map(g => [g.id, g.data.title])} />}
      <TextField label="Notes" area value={f.notes} onValue={notes => set({ notes })} /><LinksEditor links={f.links} onLinks={links => set({ links })} /></More>
    {item && <a class="link" href={href(`history/${item.id}`)} onClick={closeSheet}>Earlier versions</a>}</Sheet>;
}

/** Everything a drag can do, by pressing (15-Design-System, section 5). */
export const openMove = (i: PlanItem, day: string): void => openSheet(() => <MoveMenu i={i} day={day} />);
function MoveMenu({ i, day }: { i: PlanItem; day: string }) {
  const [time, setTime] = useState(i.time ?? ''), [date, setDate] = useState<string | null>(i.day), [err, setErr] = useState(''), done = (p: Promise<unknown>): void => { closeSheet(); void p; }, t = today.value, key = i.id, top = topKeys(day), isTop = top.includes(key);
  const appt = i.kind === 'appointment';
  return <Sheet title={i.title} onClose={closeSheet} footer={<><Button onClick={() => { closeSheet(); openEditor(i); }} icon="pen-line">Open</Button>{!appt && <Button kind="main" onClick={() => done(toggle(i))}>{i.done ? 'Open again' : 'Done'}</Button>}</>}>
    {!appt && <div class="field"><span class="lab">Part of the day</span><div class="chips">{PARTS.slice(1).map(([p, n]) => <button type="button" class="chip" aria-pressed={!i.time && i.part === p} onClick={() => done(move(i, { part: p as Part, time: null }, `Moved to the ${n.toLowerCase()}.`))}>{n}</button>)}</div></div>}
    <div class="field"><span class="lab">Day</span><div class="chips">{i.day !== t && <button type="button" class="chip" onClick={() => done(move(i, { day: t }))}>Today</button>}<button type="button" class="chip" onClick={() => done(move(i, { day: addDays(t, 1) }))}>Tomorrow</button>{!appt && i.day !== null && <button type="button" class="chip" onClick={() => done(move(i, { day: null }))}>Later, no date</button>}</div></div>
    <div class="g2"><DateField label="Another day" today={t} value={date} onValue={setDate} /><TimeField label="Time" value={time} onValue={setTime} /></div>{err && <Err>{err}</Err>}
    <Button onClick={() => { if (!date) { setErr('Choose a day.'); return; } if (appt && !time) { setErr('Choose a time.'); return; } done(move(i, { day: date, time: time || null })); }}>Move to this day and time</Button>
    {!appt && <div class="rows"><Switch label="High priority" value={i.high} onValue={v => done(setHigh(i, v))} />{i.day === day && <Switch label="One of today's five" detail={isTop || top.length < 5 ? undefined : 'You already have five. Take one away first.'} value={isTop} onValue={v => { if (v && top.length >= 5) toast('You already have five for this day.'); else done(save(store.commit([setTop(day, v ? [key] : [], v ? [] : [key])]), v ? 'Added to your five.' : 'Taken off your five.')); }} />}</div>}</Sheet>;
}

/** The page behind an address such as #/task/…, used by search and links. */
export function openRecord(kind: 'task' | 'appointment', id: string): boolean {
  const t = store.find('task', id), s = store.find('taskSeries', id), a = store.find('appointment', id), i = kind === 'appointment' ? a && appointmentItem(a) : t ? taskItem(t) : s && occurrence(s, today.value >= s.data.start ? today.value : s.data.start);
  if (!i || (t ?? s ?? a)!.deletedAt !== null) return false; go(i.day && kind === 'appointment' ? 'calendar' : ''); openEditor(i); return true;
}
