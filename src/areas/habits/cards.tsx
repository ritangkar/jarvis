// The habits of home (5.4, 2.5): a press ticks, holding or the small menu opens the habit.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Menu, ShowMore } from '../../design/ui';
import { Icon } from '../../design/icon';
import { go, href } from '../../app/router';
import { HABIT_PICS, habitPic } from '../../rules/home';
import { dueToday, sayStreak, streak, weekCount } from '../../rules/streaks';
import { weekStart } from '../../rules/dates';
import { KINDS, placeOfHabit } from '../../rules/bloom';
import { store } from '../../app/boot';
import { HabitMark } from '../day/picture';
import { drawn } from '../shared/art';
import { useFiles } from '../shared/parts';
import { settings } from '../shared/settings';
import { openHabit } from './index';
import { doneDays, habits, mark, NONE, ruleOf, type Habit } from './service';

/** The owner's own photo, the picture they chose, or the one that fits the name. A photo that is not on this device falls back to the drawing. */
export function HabitPicture({ id, name }: { id: string; name: string }) {
  const own = settings().prefs?.habitPics?.[id], file = useFiles(own?.image ? [own.image] : []), photo = own?.image ? file?.[0] : undefined, pic = own?.pic && HABIT_PICS.some(p => p[0] === own.pic) ? own.pic : habitPic(name);
  return <img class="pic" width={173} height={108} alt="" decoding="async" draggable={false} src={photo ? `data:${photo.data.mime};base64,${photo.data.b64}` : drawn(pic)} />;
}
/** Under the name: how long in a row, how far this week is, or that it is still open. */
export function sayHabit(h: Habit, done: ReadonlySet<string>, day: string): string {
  const r = ruleOf(h.data), on = done.has(day); if (r.cadence === 'daily') return on ? (streak(r, done, day).n > 1 ? sayStreak(r, done, day) : 'Done today') : 'Not yet';
  const n = weekCount(done, weekStart(day)); return n ? `${n} of ${r.target ?? 1} this week` : 'Not yet';
}
/** What the round tick, the flame and the words say. The flower or lamp is decoration beside them. */
function HabitTile({ h, done, day, kind, evening }: { h: Habit; done: ReadonlySet<string>; day: string; kind: number; evening: boolean }) {
  const on = done.has(day), name = h.data.name, run = streak(ruleOf(h.data), done, day), own = settings().prefs?.habitPics?.[h.id], state = h.data.cadence === 'daily' ? (on ? 'Done' : 'Not yet') : sayHabit(h, done, day) === 'Not yet' && on ? 'Done' : sayHabit(h, done, day), box = useRef<HTMLDivElement>(null), hold = useRef(0), held = useRef(false), /* A phone shows its own menu for a long press, over a photo for example: not here. */ finger = useRef(false);
  // Holding it opens the habit, as the menu does. The press that ends the holding is not a tick.
  const down = (e: PointerEvent): void => { if (e.button) return; held.current = false; finger.current = e.pointerType !== 'mouse'; clearTimeout(hold.current); hold.current = window.setTimeout(() => { held.current = true; go(`habits/${h.id}`); }, 550); }, up = (): void => clearTimeout(hold.current); useEffect(() => up, []);
  return <div class={`hcard2 k${kind % KINDS} ${on ? 'on' : ''}`} ref={box}><button type="button" class="press" aria-pressed={on} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onPointerMove={e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) up(); }} onContextMenu={e => { if (finger.current || held.current) e.preventDefault(); }} onClick={() => { if (held.current) { held.current = false; return; } void mark(h, day, !on); }}>
    <span class="txt"><b>{name}</b><small>{state}</small></span><span class="top"><span class="mark"><Icon name="check" /></span>{run.n > 0 && <span class="run"><Icon name="flame" small />{run.n}<span class="vh"> {run.unit === 'day' ? (run.n === 1 ? 'day' : 'days') : run.n === 1 ? 'week' : 'weeks'} in a row.</span></span>}</span>{own ? <HabitPicture id={h.id} name={name} /> : <HabitMark kind={kind} open={on} evening={evening} />}</button>
    <Menu small label={`More for ${name}`} items={[{ label: 'Open', note: 'History, pause and streaks', onClick: () => go(`habits/${h.id}`) }, { label: 'Edit', note: 'Name, days and picture', onClick: () => openHabit(h) }]} /></div>;
}
/** The habits of today, for home: due ones with their place in the picture. */
export function habitsToday(day: string): { h: Habit; done: boolean; place: number; days: ReadonlySet<string> }[] {
  const m = doneDays(), places = placeOfHabit(store.all('habit')); return habits().flatMap(h => { const days = m.get(h.id) ?? NONE; return dueToday(ruleOf(h.data), days, day) ? [{ h, done: days.has(day), place: places.get(h.id) ?? 0, days }] : []; });
}
const VIEWS = ['All', 'To do', 'Done'] as const;
export function HabitCards({ day, evening }: { day: string; evening: boolean }) {
  // What was in the list when it was chosen stays in it, so a tick can be seen and taken back.
  const [view, setView] = useState<{ name: (typeof VIEWS)[number]; ids: string[] }>({ name: 'All', ids: [] }), [all, setAll] = useState(false), due = habitsToday(day), n = due.filter(x => x.done).length, fits = (x: (typeof due)[number], v: string): boolean => v === 'All' || (v === 'Done') === x.done, show = due.filter(x => fits(x, view.name) || view.ids.includes(x.h.id)), first = all ? show : show.slice(0, 6);
  if (!habits().length) return <section class="hstack" aria-label="Habits"><div class="hcard"><div class="hhead"><h2>Habits</h2></div><p class="muted">Something small you want to do again and again. Each one is a flower in the picture.</p><div class="actions start foot"><Button small icon="plus" onClick={() => openHabit()}>Add a habit</Button></div></div></section>;
  if (!due.length) return null; const count = { All: due.length, 'To do': due.length - n, Done: n };
  return <section class="hstack" aria-label="Habits"><h2 class="vh">Habits</h2><div class="hviews" role="group" aria-label="Which habits">{VIEWS.map(v => <button type="button" key={v} aria-pressed={view.name === v} onClick={() => setView({ name: v, ids: due.filter(x => v !== 'All' && fits(x, v)).map(x => x.h.id) })}>{v} <span>{count[v]}</span></button>)}<a class="link" href={href('habits')}>All habits<Icon name="chevron-right" small /></a></div>
    {show.length ? <div class="habits2">{first.map(x => <HabitTile key={x.h.id} h={x.h} done={x.days} day={day} kind={x.place} evening={evening} />)}</div> : <p class="muted hnone">{view.name === 'Done' ? 'Nothing done yet.' : 'All done for today.'}</p>}{show.length > 6 && <ShowMore n={show.length - 6} open={all} onToggle={() => setAll(!all)} />}</section>;
}
