import { AddHere, useFiles } from '../shared/parts';
// Habits: list, one habit, form (FR-HAB-01 to FR-HAB-03).
import { useState } from 'preact/hooks';
import { Button, Card, DateField, Empty, Err, HabitRow, Headline, Item, Loading, NumberField, Segmented, Select, Sheet, TextField, Tile, COLOURS, Period } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import type { HabitData, SettingsData } from '../../data/schema.gen';
import type { Pause } from '../../data/shapes';
import { store, today } from '../../app/boot';
import { back, go, href } from '../../app/router';
import { AreaNav } from '../../app/nav';
import { HeadActions } from '../../app/shell';
import { addDays, addMonths, FIRST_DAY, monthOf, weekStart } from '../../rules/dates';
import { monthGrid } from '../../rules/plan';
import { bestStreak, dueToday, pausedOn, sayStreak, streak } from '../../rules/streaks';
import { dateMid, dateYear, monthLong, plural, sentence, count } from '../../rules/format';
import { save, sayError, trySave, useTypes } from '../shared/data';
import { closeSheet, openSheet } from '../shared/sheets';
import { useForm } from '../shared/form';
import { areas, areaName, settings } from '../shared/settings';
import { drawn } from '../shared/art';
import { habitPic, HABIT_PICS } from '../../rules/home';
import { newId, type Op } from '../../data/store';
import { smallCopy, type Copy } from '../views/picture';
import { doneDays, habitCount, habits, mark, NONE, ruleOf, type Habit } from './service';

const ICONS: [IconName, string][] = [['repeat', 'Repeat'], ['book-open', 'Read'], ['dumbbell', 'Exercise'], ['footprints', 'Walk'], ['droplet', 'Water'], ['leaf', 'Calm'], ['bed', 'Sleep'], ['pen-line', 'Write'], ['music', 'Music'], ['graduation-cap', 'Study'], ['utensils', 'Food'], ['wallet', 'Money'], ['phone', 'Call'], ['heart-pulse', 'Health'], ['sprout', 'Plants'], ['house', 'Home']];
const iconOf = (d: HabitData): IconName => (ICONS.some(([i]) => i === d.icon) ? d.icon as IconName : 'repeat');
export function HabitLine({ h, done, day = today.value }: { h: Habit; done: ReadonlySet<string>; day?: string }) {
  const r = ruleOf(h.data), mon = weekStart(day), t = today.value;
  return <HabitRow name={h.data.name} detail={sayStreak(r, done, day)} done={done.has(day)} onToggle={() => void mark(h, day, !done.has(day))} onDay={d => void mark(h, d, !done.has(d))}
    days={Array.from({ length: 7 }, (_, i) => { const d = addDays(mon, i); return { day: d, done: done.has(d), today: d === t, rest: pausedOn(h.data.pauses, d), off: d > t || (d < FIRST_DAY && d !== t) }; })} />;
}
export function HabitsCard({ day }: { day: string }) {
  const list = habits(), m = doneDays(), due = list.filter(h => dueToday(ruleOf(h.data), m.get(h.id) ?? NONE, day)), n = due.filter(h => m.get(h.id)?.has(day)).length;
  return <Card title="Habits" aside={list.length > 0 && <a class="link" href={href('habits')}>{due.length ? `${n} of ${due.length}` : 'All'}</a>}>{list.length ? due.length ? <div class="rows">{due.map(h => <HabitLine key={h.id} h={h} done={m.get(h.id) ?? NONE} day={day} />)}</div> : <p class="muted">Nothing is due today.</p> : <Empty action={<Button small icon="plus" onClick={() => openHabit()}>Add a habit</Button>}>No habits yet.</Empty>}</Card>;
}
export function Habits({ parts }: { parts: string[] }) {
  const ready = useTypes(['habit', 'day', 'settings', 'goal']), [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all'); if (!ready) return <Loading />; if (parts[0]) return <OneHabit id={parts[0]} />;
  const t = today.value, m = doneDays(), all = habits(), old = habits(true), c = habitCount(t), show = all.filter(h => { const s = m.get(h.id) ?? NONE; return filter === 'all' || (filter === 'done' ? s.has(t) : !s.has(t) && dueToday(ruleOf(h.data), s, t)); });
  const groups = [...areas().map(a => [a.id, a.name]), ['', 'Other']] as [string, string][], known = new Set(areas().map(a => a.id));
  return <><Headline date="Habits" main={!all.length ? '' : c.all ? `${c.done ? sentence(count(c.done)) : 'None'} of ${count(c.all)} done today.` : 'Nothing is due today.'} actions={<HeadActions />} /><AreaNav />
    {all.length > 0 ? <div class="filters"><Segmented label="Show" value={filter} onValue={setFilter} options={[['all', 'All'], ['todo', 'To do'], ['done', 'Done']]} /></div> : <Card><p>A habit is something small you want to do again and again. Tick it here or on Today, and see how many days in a row.</p><p class="small muted foot">Some to start with. Press one to change it before it is added.</p><div class="chips foot">{STARTERS.map(([n, icon, area]) => <button type="button" class="chip" key={n} onClick={() => openSheet(() => <HabitForm start={{ name: n, icon, area }} />)}><Icon name={icon} small />{n}</button>)}</div></Card>}
    <div class="cols even gap">{groups.map(([id, name]) => { const l = show.filter(h => (id ? h.data.area === id : !known.has(h.data.area))); return l.length > 0 && <Card title={name} key={id}><div class="rows">{l.map(h => <div key={h.id}><HabitLine h={h} done={m.get(h.id) ?? NONE} /><a class="link past" href={href(`habits/${h.id}`)}><span>History<span class="vh"> of {h.data.name}</span></span></a></div>)}</div></Card>; })}</div>
    {all.length > 0 && !show.length && <Empty>{filter === 'done' ? 'Nothing is done yet today.' : 'Nothing is left for today.'}</Empty>}
    <AddHere items={[{ label: 'Add a habit', run: () => openHabit() }]} empty={!all.length} />
    {old.length > 0 && <div class="gap"><Card title="Archived"><div class="rows">{old.map(h => <Item key={h.id} href={href(`habits/${h.id}`)} icon={iconOf(h.data)} title={h.data.name} detail="History kept" />)}</div></Card></div>}</>;
}
function OneHabit({ id }: { id: string }) {
  const h = store.find('habit', id), t = today.value, [month, setMonth] = useState(monthOf(t)); if (!h || h.deletedAt !== null) return <><Headline main="Not found." /><Empty action={<Button onClick={() => back('habits')}>Go back</Button>}>This habit is not here any more.</Empty></>;
  const done = doneDays().get(id) ?? NONE, r = ruleOf(h.data), now = streak(r, done, t), best = bestStreak(r, done, t), paused = pausedOn(h.data.pauses, t), u = (s: typeof now): string => plural(s.n, s.unit), grid = monthGrid(month), inMonth = grid.filter(d => monthOf(d) === month && done.has(d)).length;
  const edit = (change: (d: HabitData) => HabitData, said: string): void => void save(store.edit('habit', id, change), said);
  return <><Headline back={{ href: href('habits'), name: 'Habits' }} date={h.data.name} main={[areaName(h.data.area), store.find('goal', h.data.goalId)?.data.title].filter(Boolean).join(', ')} second={paused ? 'Paused.' : now.n ? `${u(now)} in a row.` : undefined} actions={<HeadActions />} />
    <div class="cols even"><Card title="Streaks"><div class="rowx"><Tile icon={iconOf(h.data)} colour={COLOURS[1]} /><div><p class="strong">Now: {u(now)}</p><p class="muted small">Best: {u(best)}</p></div></div><p class="small muted">{h.data.cadence === 'daily' ? 'Every day.' : `${plural(h.data.target, 'time')} a week. Rest days never break a streak.`} Since {dateYear(h.data.start)}.</p>
        {(h.data.pauses ?? []).length > 0 && <ul class="small gap">{h.data.pauses!.map(p => <li>Paused from {dateYear(p.from)} {p.to ? `to ${dateYear(p.to)}` : 'until you start again'}</li>)}</ul>}</Card>
      <Card title="History" aside={`${inMonth} done`}><Period label={monthLong(month)} onBack={() => setMonth(monthOf(addMonths(`${month}-01`, -1)))} onNext={month >= monthOf(t) ? null : () => setMonth(monthOf(addMonths(`${month}-01`, 1)))} now={month === monthOf(t) ? null : { name: 'This month', go: () => setMonth(monthOf(t)) }} />
        <div class="mgrid" role="group" aria-label={`${h.data.name} in ${monthLong(month)}`}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => <span aria-hidden="true">{d}</span>)}{grid.map(d => (monthOf(d) !== month ? <span /> : <button type="button" key={d} disabled={d > t || (d < FIRST_DAY && d !== t)} aria-pressed={done.has(d)} aria-label={`${dateMid(d)}: ${done.has(d) ? 'done' : pausedOn(h.data.pauses, d) ? 'paused' : 'not done'}`} class={`${done.has(d) ? 'on' : ''} ${pausedOn(h.data.pauses, d) ? 'rest' : ''} ${d === t ? 'is-today' : ''}`} onClick={() => void mark(h, d, !done.has(d))}>{+d.slice(8)}</button>))}</div><p class="tiny muted">Press a day to correct it.</p></Card>
      <Card title="Change"><div class="stack-s"><Button icon="pen-line" onClick={() => openHabit(h)}>Edit</Button>
        {paused ? <Button icon="play" onClick={() => edit(d => ({ ...d, pauses: d.pauses!.map(p => (pausedOn([p], t) ? { ...p, to: addDays(t, -1) } : p)).filter(p => p.to === null || p.to >= p.from) }), 'Started again.')}>Start again</Button> : <Button icon="pause" onClick={() => openSheet(() => <PauseForm h={h} />)}>Pause</Button>}
        <Button icon="archive" onClick={() => edit(d => ({ ...d, archived: !d.archived }), h.data.archived ? 'Back in your habits.' : 'Archived. Its history stays.')}>{h.data.archived ? 'Bring back' : 'Archive'}</Button>
        <Button icon="trash-2" kind="danger" onClick={() => void save(store.remove(id), 'Moved to the bin.').then(d => d && go('habits'))}>Delete</Button><a class="link" href={href(`history/${id}`)}>Earlier versions</a></div></Card></div></>;
}
function PauseForm({ h }: { h: Habit }) {
  const [from, setFrom] = useState<string | null>(today.value), [to, setTo] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  const add = async (): Promise<void> => { if (!from) return; if (to && to < from) { setErr('The last day must be after the first.'); return; } const p: Pause = { from, to }, e = await trySave(store.edit('habit', h.id, d => ({ ...d, pauses: [...(d.pauses ?? []), p] })), 'Paused. The streak is safe.'); if (e) setErr(e); else closeSheet(); };
  return <Sheet title={`Pause ${h.data.name}`} onClose={closeSheet} footer={<Button kind="main" onClick={() => void add()}>Pause</Button>}><p class="muted">Paused days never break a streak.</p><DateField label="From" today={today.value} value={from} onValue={setFrom} /><DateField label="Last day" clearable today={today.value} value={to} onValue={d => { setTo(d); setErr(null); }} hint={to ? undefined : 'With no date it stays paused until you start it again.'} error={err} /></Sheet>;
}
interface F { name: string; icon: IconName; /** '' = the one that fits the name. */ pic: string; area: string; cadence: 'daily' | 'weekly'; target: number | null; start: string | null; goalId: string }
export const openHabit = (h?: Habit): void => openSheet(() => <HabitForm h={h} />);
const STARTERS: [string, IconName, string][] = [['Walk 20 minutes', 'footprints', 'health'], ['Read 10 pages', 'book-open', 'mind'], ['Sleep before 11', 'bed', 'health']];
function HabitForm({ h, start }: { h?: Habit; start?: { name: string; icon: IconName; area: string } }) {
  const form = useForm<F>(h ? { name: h.data.name, pic: settings().prefs?.habitPics?.[h.id]?.pic ?? '', icon: iconOf(h.data), area: h.data.area, cadence: h.data.cadence as 'daily', target: h.data.target, start: h.data.start, goalId: h.data.goalId ?? '' } : { name: start?.name ?? '', pic: '', icon: start?.icon ?? 'repeat', area: areas().find(a => a.id === start?.area)?.id ?? areas()[0]?.id ?? '', cadence: 'daily', target: 3, start: today.value, goalId: '' }, h || start ? undefined : 'new-habit'), { v: f, set } = form, had = h && settings().prefs?.habitPics?.[h.id]?.image, [photo, setPhoto] = useState<Copy | 'kept' | null>(had ? 'kept' : null), [err, setErr] = useState<string | null>(null); if (!form.ready) return null;
  const close = (): void => { form.clear(); closeSheet(); };
  const submit = async (): Promise<void> => {
    const weekly = f.cadence === 'weekly'; if (!f.name.trim()) { setErr('Give the habit a name.'); return; } if (weekly && !(f.target && f.target >= 1 && f.target <= 7)) { setErr('Choose 1 to 7 times a week.'); return; }
    const data: Partial<HabitData> = { name: f.name.trim(), icon: f.icon, area: f.area || 'health', cadence: f.cadence, target: weekly ? f.target! : 1, start: f.start ?? today.value };
    // The habit, its photo and the choice are one save, so an Undo takes back all of it.
    const id = h?.id ?? newId('habit'), image = photo === 'kept' ? had : photo ? newId('image') : undefined, choice = image ? { image } : f.pic ? { pic: f.pic } : null, old = settings().prefs?.habitPics?.[id], ops: Op[] = [h ? { edit: h.id, change: ((d: HabitData) => { const { goalId: _g, ...r } = d; return { ...r, ...data, ...(f.goalId ? { goalId: f.goalId } : {}) }; }) as never } : { put: { type: 'habit', id, data: { ...data, ...(f.goalId ? { goalId: f.goalId } : {}), order: habits().length } as HabitData } }];
    if (photo && photo !== 'kept') ops.push({ put: { type: 'image', id: image!, data: { ...photo, name: 'Habit photo' } } }); if (had && image !== had) ops.push({ bin: had });
    if (JSON.stringify(old ?? null) !== JSON.stringify(choice)) ops.push({ edit: 'settings', type: 'settings', change: ((s: SettingsData) => { const p = { ...s.prefs?.habitPics }; if (choice) p[id] = choice; else delete p[id]; return { ...s, prefs: { ...s.prefs, habitPics: p } }; }) as never });
    const e = await trySave(store.commit(ops, { atomic: ops.length > 1 }), h ? 'Saved.' : 'Habit added.'); if (e) setErr(e); else close();
  };
  return <Sheet title={h ? 'Edit habit' : 'New habit'} dirty={form.dirty} onClose={close} footer={<Button kind="main" onClick={() => void submit()}>{h ? 'Save' : 'Add'}</Button>}>
    <TextField need label="Name" auto value={f.name} onValue={name => { set({ name }); setErr(null); }} onEnter={() => void submit()} error={err} />
    <Segmented label="How often" showLabel value={f.cadence} onValue={cadence => set({ cadence })} options={[['daily', 'Every day'], ['weekly', 'Times a week']]} />{f.cadence === 'weekly' && <NumberField label="Times a week" min={1} max={7} value={f.target} onValue={target => set({ target })} />}
    <Select label="Area" value={f.area} onValue={area => set({ area })} options={areas().map(a => [a.id, a.name])} />
    <PictureField name={f.name} pic={f.pic} onPic={pic => { set({ pic }); setPhoto(null); }} photo={photo} had={had} onPhoto={setPhoto} />
    <div class="field"><span class="lab">Icon</span><div class="chips" role="group" aria-label="Icon">{ICONS.map(([i, n]) => <button type="button" class="ib pickicon" aria-pressed={f.icon === i} aria-label={n} title={n} onClick={() => set({ icon: i })}><Icon name={i} /></button>)}</div></div>
    <DateField label="Since" today={today.value} value={f.start} onValue={start => set({ start })} />{store.all('goal').length > 0 && <Select label="Goal" none="None" value={f.goalId} onValue={goalId => set({ goalId })} options={store.all('goal').filter(g => g.data.status === 'active' || g.id === f.goalId).map(g => [g.id, g.data.title])} />}</Sheet>;
}
/** One of the app's pictures, or a photo of the owner's own. Without a choice the name decides. */
function PictureField({ name, pic, onPic, photo, had, onPhoto }: { name: string; pic: string; onPic: (id: string) => void; photo: Copy | 'kept' | null; had?: string; onPhoto: (p: Copy | null) => void }) {
  const [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false), kept = useFiles(photo === 'kept' && had ? [had] : [])?.[0]?.data, own = photo === 'kept' ? kept : photo, fits = habitPic(name), now = own || photo ? '' : pic || fits;
  const take = async (file?: File): Promise<void> => { if (!file) return; setBusy(true); setErr(null); try { onPhoto(await smallCopy(file)); } catch (e) { setErr(sayError(e)); } setBusy(false); };
  return <div class="field"><span class="lab">Picture</span>{(own || photo) && <div class="ownpic">{own ? <img src={`data:${own.mime};base64,${own.b64}`} alt="Your photo" width={173} height={108} /> : <p class="small muted">Your photo is not on this device yet.</p>}<Button small icon="x" onClick={() => onPhoto(null)}>Remove</Button></div>}
    <div class="picgrid" role="group" aria-label="Picture">{HABIT_PICS.map(([id, n]) => <button type="button" key={id} aria-pressed={now === id} aria-label={n} title={n} onClick={() => onPic(id === fits ? '' : id)}><img src={drawn(id)} alt="" width={173} height={108} loading="lazy" /></button>)}</div>
    <div><label class={`btn small filebtn ${busy ? 'off' : ''}`}><Icon name="image" small />{busy ? 'One moment…' : 'Use my photo'}<input type="file" accept="image/*" class="vh" disabled={busy} onChange={e => { const x = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void take(x); }} /></label></div>{err && <Err>{err}</Err>}<span class="hint">A small copy is saved in Jarvis. Place and camera details are left out.</span></div>;
}
