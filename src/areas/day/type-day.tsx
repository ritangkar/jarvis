// The box on home (5.3): a day in ordinary words becomes tasks, appointments and notes. Nothing is saved before Add. Rules only, no AI.
import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DateField, Err, IconButton, TimeField, toast } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { Op } from '../../data/store';
import { nowMs, store, today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, localTime, minutes } from '../../rules/dates';
import { clockFull, dateShort, plural, duration, sentence } from '../../rules/format';
import { carry, readDay, swapHalf, thingOf, type Choice, type DayKind, type Known, type Row, type Thing } from '../../rules/day';
import { backlog, itemsOn, leftovers, taskItem, type PlanItem } from '../../rules/plan';
import { dueToday } from '../../rules/streaks';
import { MicButton } from '../shared/form';
import { sayError } from '../shared/data';
import { editDay } from '../shared/day';
import { settings } from '../shared/settings';
import { doneDays, habits, NONE, ruleOf } from '../habits/service';
import { planData, toggleOp } from './service';

/** What was added last, so the plan can let it fade in. */
export const justAdded = signal<ReadonlySet<string>>(new Set());
const DRAFT = 'type-day', KIND: Record<DayKind, string> = { task: 'Task', appointment: 'Appointment', note: 'Note' };
interface Draft { text: string; rows: Row[] }
const keyOf = (i: PlanItem): string => `${i.id}${i.occ ? `@${i.occ}` : ''}`;
/** Every open task there is, one row for a repeating one: today's, what is left over, what is planned, and the backlog. */
function openTasks(day: string): PlanItem[] {
  const p = planData(), seen = new Set<string>(); return [...itemsOn(day, p), ...leftovers(day, p), ...p.tasks.filter(t => t.data.date && (t.data.status ?? 'open') === 'open').map(taskItem), ...backlog(p.tasks)].filter(i => { if (i.kind === 'appointment' || i.done || seen.has(i.id)) return false; seen.add(i.id); return true; });
}
const dueHabits = (day: string) => { const m = doneDays(); return habits().filter(h => dueToday(ruleOf(h.data), m.get(h.id) ?? NONE, day) && !m.get(h.id)?.has(day)); };
function known(day: string): Known { return { today: day, now: minutes(localTime(new Date(nowMs.value))), tasks: openTasks(day).map(i => ({ id: keyOf(i), title: i.title })), habits: dueHabits(day).map(h => ({ id: h.id, title: h.data.name })), own: settings().prefs?.dayWords ?? {} }; }
/** One save for everything. Two rows that mean the same task or habit tick it once. */
function opsOf(things: Thing[], day: string): Op[] {
  const open = openTasks(day), ticked = new Set<string>(), marks: string[] = [], ops = things.flatMap((t): Op[] => {
    if (t.kind === 'note') return [{ put: { type: 'note', data: { text: t.title, kind: 'note' } } }];
    if (t.kind === 'done') { if (ticked.has(t.id)) return []; ticked.add(t.id); if (t.of === 'habit') { marks.push(t.id); return []; } const i = open.find(x => keyOf(x) === t.id); return i ? [toggleOp(i, true)] : []; }
    if (t.kind === 'appointment') return [{ put: { type: 'appointment', data: { title: t.title.slice(0, 200), date: t.date, time: t.time!, ...(t.long ? { duration: t.long } : {}) } } }];
    return [{ put: { type: 'task', data: { title: t.title.slice(0, 200), date: t.date, ...(t.time ? { time: t.time } : t.part ? { part: t.part } : {}), ...(t.time && t.long ? { duration: t.long } : {}), ...(t.high ? { priority: 1 } : {}), ...(t.done ? { status: 'done', doneAt: Date.now() } : { status: 'open' }) } } }];
  }); return marks.length ? [...ops, editDay(day, d => ({ ...d, habits: { ...d.habits, ...Object.fromEntries(marks.map(id => [id, true])) } }))] : ops;
}
const sayDay = (d: string, t: string): string => (d === t ? 'Today' : d === addDays(t, 1) ? 'Tomorrow' : dateShort(d));

/** Everything behind the box and the panel: the text, what was read from it, the choices, the draft of this device, and one save with one Undo. */
export function useDayText(day: string, onAdded: (said: string, undo: () => void) => void) {
  const [text, setText] = useState(''), [rows, setRows] = useState<Row[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const now = useRef<Draft>({ text: '', rows: [] }), wait = useRef(0), last = useRef(0), loaded = useRef(false);
  const keep = (): void => { if (loaded.current) void store.setDraft(DRAFT, now.current.text ? now.current : undefined); };
  const put = (l: Row[]): void => { now.current = { ...now.current, rows: l }; setRows(l); };
  const look = (): void => { clearTimeout(wait.current); wait.current = 0; put(now.current.text.trim() ? carry(now.current.rows, readDay(now.current.text, known(today.value)), () => ++last.current) : []); };
  const type = (t: string, at = 150): void => { now.current = { ...now.current, text: t }; setText(t); setErr(''); keep(); clearTimeout(wait.current); wait.current = window.setTimeout(() => { look(); keep(); }, at); };
  // The text of last time comes back. It never takes the focus. What was typed before it was there stands after it, so neither is lost.
  useEffect(() => { let on = true; void store.draft<Draft>(DRAFT).then(d => {
    if (!on) return; loaded.current = true; const mine = now.current.text; if (!d?.text) { keep(); return; }
    const old = d.rows ?? []; last.current = Math.max(last.current, ...old.map(r => r.id)); now.current = { text: mine.trim() ? `${d.text.trimEnd()}\n${mine.trimStart()}` : d.text, rows: old }; setText(now.current.text); look(); keep();
  }).finally(() => { if (on) setReady(true); }); return () => { on = false; clearTimeout(wait.current); }; }, []);
  const set = (id: number, c: Choice): void => { put(now.current.rows.map(r => (r.id === id ? { ...r, choice: { ...r.choice, ...c } } : r))); setErr(''); keep(); };
  const list = rows.filter(r => !r.choice.out).map(r => ({ r, t: thingOf(r, day) })), out = rows.length - list.length, bringBack = (): void => { put(now.current.rows.map(r => ({ ...r, choice: { ...r.choice, out: undefined } }))); keep(); };
  const add = async (): Promise<boolean> => {
    if (busy) return false; look(); const was = now.current, things = was.rows.filter(r => !r.choice.out).map(r => thingOf(r, day)), ops = opsOf(things, day); if (!things.length || !ops.length) return false; setBusy(true);
    try {
      const d = await store.commit(ops, { atomic: ops.length > 1 }); justAdded.value = new Set(d.ids); now.current = { text: '', rows: [] }; setText(''); setRows([]); keep();
      // Undo brings the text back too, as the draft, wherever the box is by then.
      onAdded(`Added ${plural(things.length, 'thing')}.`, () => void d.undo().then(() => { if (now.current.text) return; now.current = was; setText(was.text); setRows(was.rows); void store.setDraft(DRAFT, was); }, e => toast(sayError(e)))); return true;
    } catch (e) { setErr(sayError(e)); return false; } finally { setBusy(false); }
  };
  return { text, type, list, out, bringBack, set, add, err, busy, ready, latest: () => now.current.text };
}
export type DayText = ReturnType<typeof useDayText>;
const nextKind = (r: Row, t: Thing): DayKind => (t.kind === 'note' ? (r.read.kind === 'appointment' ? 'appointment' : 'task') : t.kind === 'appointment' ? 'task' : 'note');
/** A press on a chip leaves the keyboard open. */
export const holdKeyboard = (e: MouseEvent): void => { if (!(e.target as Element).closest('input,textarea')) e.preventDefault(); };
/** What was read, each with its chips. */
export function DayRows({ d, day }: { d: DayText; day: string }) {
  const { list, set } = d, [edit, setEdit] = useState<{ id: number; what: 'day' | 'time' } | null>(null); if (!list.length) return null;
  return <ul class="typed">{list.map(({ r, t }) => { const plan = t.kind === 'task' || t.kind === 'appointment' ? t : null, is = (what: 'day' | 'time'): boolean => edit?.id === r.id && edit.what === what, flip = (what: 'day' | 'time'): void => setEdit(is(what) ? null : { id: r.id, what }); return <li key={r.id}>
      <div class="typed-h"><b>{t.title}</b>{plan?.high && <span title="High priority"><Icon name="flag" small /><span class="vh">High priority</span></span>}<IconButton label={`Leave out ${t.title}`} icon="x" onClick={() => { set(r.id, { out: true }); setEdit(null); }} /></div>
      <div class="chips" role="group" aria-label={t.title}>{t.kind === 'done' ? <span class="chip still">Marks as done</span> : <button type="button" class="chip" title="Change the kind" onClick={() => { set(r.id, { kind: nextKind(r, t) }); setEdit(null); }}>{KIND[t.kind]}<span class="vh">, press for {KIND[nextKind(r, t)].toLowerCase()}</span></button>}
        {plan?.done && <span class="chip still">Done already</span>}
        {plan && !plan.done && <><button type="button" class="chip" aria-expanded={is('day')} onClick={() => flip('day')}><span class="vh">Day: </span>{sayDay(plan.date, day)}</button>
          {plan.guess && plan.time ? <button type="button" class="chip guess" onClick={() => set(r.id, { time: swapHalf(plan.time!) })}>{clockFull(plan.time)}?<span class="vh"> A guess, press for {clockFull(swapHalf(plan.time))}</span></button> : <button type="button" class={`chip ${plan.time || plan.part ? '' : 'none'}`} aria-expanded={is('time')} onClick={() => flip('time')}>{plan.time ? <><span class="vh">Time: </span>{clockFull(plan.time)}</> : plan.part ? <><span class="vh">Part of the day: </span>{sentence(plan.part)}</> : 'Add time'}</button>}{plan.time && plan.long ? <span class="chip still">{duration(plan.long)}</span> : null}</>}</div>
      {plan && is('day') && <div class="typed-edit"><DateField label="Day" today={day} value={plan.date} onValue={d => { if (d) set(r.id, { date: d }); if (d === day || d === addDays(day, 1)) setEdit(null); }} /></div>}
      {plan && is('time') && <div class="typed-edit"><TimeField label="Time" value={plan.time ?? ''} onValue={v => set(r.id, { time: v || null })} /></div>}</li>; })}</ul>;
}
/** One line on a laptop, above everything else on home. */
export function TypeDay({ day }: { day: string }) {
  const [open, setOpen] = useState(false), [added, setAdded] = useState<{ said: string; undo: () => void } | null>(null), field = useRef<HTMLTextAreaElement>(null), box = useRef<HTMLElement>(null), d = useDayText(day, (said, undo) => setAdded({ said, undo })), { text, list, out } = d, wide = open || text !== '';
  const type = (t: string, at?: number): void => { if (t) setAdded(null); d.type(t, at); };
  useLayoutEffect(() => { const e = field.current; if (!e) return; const fit = (): void => { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 2}px`; }; fit(); let w = e.clientWidth; const o = new ResizeObserver(() => { if (e.clientWidth !== w) { w = e.clientWidth; requestAnimationFrame(fit); } }); o.observe(e); return () => o.disconnect(); }, [text, open]);
  // The button that was pressed is gone after adding: the keyboard goes on at Undo.
  useEffect(() => { if (added && (document.activeElement === document.body || !document.activeElement)) box.current?.querySelector<HTMLElement>('.typed-undo')?.focus({ preventScroll: true }); }, [added]);
  return <section class={`hcard typebox ${wide ? 'open' : ''}`} aria-label="Type your day" ref={box} onMouseDown={holdKeyboard} onFocusIn={() => setOpen(true)} onFocusOut={e => { if (!box.current?.contains(e.relatedTarget as Node | null)) setOpen(false); }}>
    <div class="typeline"><textarea ref={field} class="in" rows={1} aria-label="What's on your mind?" placeholder="What's on your mind?" autocomplete="off" maxLength={5000} value={text} onInput={e => type(e.currentTarget.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void d.add(); } }} /><MicButton inside reminder={wide} onText={t => type(d.latest().trim() ? `${d.latest().trimEnd()}\n${t}` : t, 0)} /></div>
    <p class="vh" role="status">{added ? added.said : text.trim() ? `${plural(list.length, 'thing')} found` : ''}</p>
    {added && <div class="typed-added"><span aria-hidden="true">{added.said}</span><button type="button" class="link typed-undo" onClick={() => { added.undo(); setAdded(null); field.current?.focus(); }}>Undo<span class="vh"> what was added</span></button></div>}
    <DayRows d={d} day={day} />
    {d.err && <Err>{d.err}</Err>}
    {list.length > 0 && <button type="button" class="btn typed-add" disabled={d.busy} onClick={() => void d.add()}>Add {plural(list.length, 'thing')}</button>}
    {wide && <div class="typed-foot">{out > 0 ? <button type="button" class="link" onClick={d.bringBack}>{out} left out, bring back</button> : <span />}<a class="link" href={href('settings/words')}>How this works</a></div>}
  </section>;
}
