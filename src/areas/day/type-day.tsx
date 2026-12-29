// The box on home (5.3): a day in ordinary words becomes tasks, appointments and notes. Nothing is saved before Add. Rules only, no AI.
import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DateField, Err, IconButton, TimeField, toast } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { Op } from '../../data/store';
import { nowMs, store, today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, localTime, minutes } from '../../rules/dates';
import { clockFull, dateMid, dateShort, plural } from '../../rules/format';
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
    if (t.kind === 'appointment') return [{ put: { type: 'appointment', data: { title: t.title.slice(0, 200), date: t.date, time: t.time! } } }];
    return [{ put: { type: 'task', data: { title: t.title.slice(0, 200), date: t.date, ...(t.time ? { time: t.time } : {}), ...(t.high ? { priority: 1 } : {}), ...(t.done ? { status: 'done', doneAt: Date.now() } : { status: 'open' }) } } }];
  }); return marks.length ? [...ops, editDay(day, d => ({ ...d, habits: { ...d.habits, ...Object.fromEntries(marks.map(id => [id, true])) } }))] : ops;
}
const sayDay = (d: string, t: string): string => (d === t ? 'Today' : d === addDays(t, 1) ? 'Tomorrow' : dateShort(d));

export function TypeDay({ day }: { day: string }) {
  const [text, setText] = useState(''), [open, setOpen] = useState(false), [rows, setRows] = useState<Row[]>([]), [edit, setEdit] = useState<{ id: number; what: 'day' | 'time' } | null>(null), [added, setAdded] = useState<{ said: string; undo: () => void } | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null), box = useRef<HTMLElement>(null), now = useRef<Draft>({ text: '', rows: [] }), wait = useRef(0), last = useRef(0), typed = useRef(false);
  const keep = (): void => { void store.setDraft(DRAFT, now.current.text ? now.current : undefined); };
  const put = (l: Row[]): void => { now.current = { ...now.current, rows: l }; setRows(l); };
  const look = (): void => { clearTimeout(wait.current); wait.current = 0; put(now.current.text.trim() ? carry(now.current.rows, readDay(now.current.text, known(today.value)), () => ++last.current) : []); };
  const type = (t: string, at = 150): void => { typed.current = true; now.current = { ...now.current, text: t }; setText(t); setErr(''); if (t) setAdded(null); keep(); clearTimeout(wait.current); wait.current = window.setTimeout(() => { look(); keep(); }, at); };
  // The text of last time comes back, unless something is being typed already. It never takes the focus.
  useEffect(() => { let on = true; void store.draft<Draft>(DRAFT).then(d => { if (!on || typed.current || !d?.text) return; now.current = { text: d.text, rows: d.rows ?? [] }; last.current = Math.max(0, ...now.current.rows.map(r => r.id)); setText(d.text); look(); }); return () => { on = false; clearTimeout(wait.current); }; }, []);
  useLayoutEffect(() => { const e = field.current; if (!e) return; const fit = (): void => { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 2}px`; }; fit(); let w = e.clientWidth; const o = new ResizeObserver(() => { if (e.clientWidth !== w) { w = e.clientWidth; requestAnimationFrame(fit); } }); o.observe(e); return () => o.disconnect(); }, [text, open]);
  const set = (id: number, c: Choice): void => { put(now.current.rows.map(r => (r.id === id ? { ...r, choice: { ...r.choice, ...c } } : r))); setErr(''); keep(); };
  const list = rows.filter(r => !r.choice.out).map(r => ({ r, t: thingOf(r, day) })), out = rows.length - list.length, wide = open || text !== '';
  const add = async (): Promise<void> => {
    if (busy) return; look(); const was = now.current, things = was.rows.filter(r => !r.choice.out).map(r => thingOf(r, day)), ops = opsOf(things, day); if (!things.length || !ops.length) return; setBusy(true);
    try {
      const d = await store.commit(ops, { atomic: ops.length > 1 }); justAdded.value = new Set(d.ids); now.current = { text: '', rows: [] }; setText(''); setRows([]); setEdit(null); keep();
      setAdded({ said: `Added ${plural(things.length, 'thing')}.`, undo: () => void d.undo().then(() => { setAdded(null); if (now.current.text) return; now.current = was; setText(was.text); setRows(was.rows); keep(); field.current?.focus(); }, e => toast(sayError(e))) });
    } catch (e) { setErr(sayError(e)); } finally { setBusy(false); }
  };
  // The button that was pressed is gone after adding: the keyboard goes on at Undo.
  useEffect(() => { if (added && (document.activeElement === document.body || !document.activeElement)) box.current?.querySelector<HTMLElement>('.typed-undo')?.focus({ preventScroll: true }); }, [added]);
  const hold = (e: MouseEvent): void => { if (!(e.target as Element).closest('input,textarea')) e.preventDefault(); }; // a press on a chip leaves the keyboard open
  const nextKind = (r: Row, t: Thing): DayKind => (t.kind === 'note' ? (r.read.kind === 'appointment' ? 'appointment' : 'task') : t.kind === 'appointment' ? 'task' : 'note');
  return <section class={`hcard typebox ${wide ? 'open' : ''}`} aria-label="Type your day" ref={box} onMouseDown={hold} onFocusIn={() => setOpen(true)} onFocusOut={e => { if (!box.current?.contains(e.relatedTarget as Node | null)) setOpen(false); }}>
    <div class="typeline"><textarea ref={field} class="in" rows={1} aria-label="What's on your mind?" placeholder="What's on your mind?" autocomplete="off" maxLength={5000} value={text} onInput={e => type(e.currentTarget.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void add(); } }} /><MicButton inside reminder={wide} onText={t => type(now.current.text.trim() ? `${now.current.text.trimEnd()}\n${t}` : t, 0)} /></div>
    <p class="vh" role="status">{added ? added.said : text.trim() ? `${plural(list.length, 'thing')} found` : ''}</p>
    {added && <div class="typed-added"><span aria-hidden="true">{added.said}</span><button type="button" class="link typed-undo" onClick={added.undo}>Undo<span class="vh"> what was added</span></button></div>}
    {list.length > 0 && <ul class="typed">{list.map(({ r, t }) => { const plan = t.kind === 'task' || t.kind === 'appointment' ? t : null, is = (what: 'day' | 'time'): boolean => edit?.id === r.id && edit.what === what, flip = (what: 'day' | 'time'): void => setEdit(is(what) ? null : { id: r.id, what }); return <li key={r.id}>
      <div class="typed-h"><b>{t.title}</b>{plan?.high && <span title="High priority"><Icon name="flag" small /><span class="vh">High priority</span></span>}<IconButton label={`Leave out ${t.title}`} icon="x" onClick={() => { set(r.id, { out: true }); setEdit(null); }} /></div>
      <div class="chips" role="group" aria-label={t.title}>{t.kind === 'done' ? <span class="chip still">Marks as done</span> : <button type="button" class="chip" title="Change the kind" onClick={() => { set(r.id, { kind: nextKind(r, t) }); setEdit(null); }}>{KIND[t.kind]}<span class="vh">, press for {KIND[nextKind(r, t)].toLowerCase()}</span></button>}
        {plan?.done && <span class="chip still">Done already</span>}
        {plan && !plan.done && <><button type="button" class="chip" aria-expanded={is('day')} onClick={() => flip('day')}><span class="vh">Day: </span>{sayDay(plan.date, day)}</button>
          {plan.guess && plan.time ? <button type="button" class="chip guess" onClick={() => set(r.id, { time: swapHalf(plan.time!) })}>{clockFull(plan.time)}?<span class="vh"> A guess, press for {clockFull(swapHalf(plan.time))}</span></button> : <button type="button" class={`chip ${plan.time ? '' : 'none'}`} aria-expanded={is('time')} onClick={() => flip('time')}>{plan.time ? <><span class="vh">Time: </span>{clockFull(plan.time)}</> : 'Add time'}</button>}</>}</div>
      {plan && is('day') && <div class="typed-edit"><div class="chips">{[day, addDays(day, 1)].map(d => <button type="button" key={d} class="chip" aria-pressed={plan.date === d} onClick={() => { set(r.id, { date: d }); setEdit(null); }}>{sayDay(d, day)}<span class="vh">, {dateMid(d)}</span></button>)}</div><DateField label="Another day" today={day} value={plan.date} onValue={d => { if (d) set(r.id, { date: d }); }} /></div>}
      {plan && is('time') && <div class="typed-edit"><TimeField label="Time" value={plan.time ?? ''} onValue={v => set(r.id, { time: v || null })} /></div>}</li>; })}</ul>}
    {err && <Err>{err}</Err>}
    {list.length > 0 && <button type="button" class="btn typed-add" disabled={busy} onClick={() => void add()}>Add {plural(list.length, 'thing')}</button>}
    {wide && <div class="typed-foot">{out > 0 ? <button type="button" class="link" onClick={() => { put(now.current.rows.map(r => ({ ...r, choice: { ...r.choice, out: undefined } }))); keep(); }}>{out} left out, bring back</button> : <span />}<a class="link" href={href('settings/words')}>How this works</a></div>}
  </section>;
}
