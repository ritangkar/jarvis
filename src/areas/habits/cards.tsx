// Habits as picture cards (5.0, 2.5): a press ticks, the small menu opens the habit. The picture is decoration; tick, words and state say the same without it.
import { useState } from 'preact/hooks';
import { Button, Menu, ShowMore } from '../../design/ui';
import { Icon } from '../../design/icon';
import { go, href } from '../../app/router';
import { HABIT_PICS, habitPic } from '../../rules/home';
import { dueToday, sayStreak, streak, weekCount } from '../../rules/streaks';
import { weekStart } from '../../rules/dates';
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
function HabitTile({ h, done, day }: { h: Habit; done: ReadonlySet<string>; day: string }) {
  const on = done.has(day), name = h.data.name;
  return <div class={`habitcard ${on ? 'on' : ''}`}><button type="button" class="press" aria-pressed={on} onClick={() => void mark(h, day, !on)}><HabitPicture id={h.id} name={name} /><span class="mark"><Icon name="check" /></span><span class="txt"><b>{name}</b><small>{sayHabit(h, done, day)}</small></span></button>
    <Menu small label={`More for ${name}`} items={[{ label: 'Open', note: 'History, pause and streaks', onClick: () => go(`habits/${h.id}`) }, { label: 'Edit', note: 'Name, days and picture', onClick: () => openHabit(h) }]} /></div>;
}
/** open: in the evening only what is left, and nothing at all when all is done. */
export function HabitCards({ day, open }: { day: string; open?: boolean }) {
  const [all, setAll] = useState(false), [kept, setKept] = useState<string[]>([]), list = habits(), m = doneDays(), of = (h: Habit): ReadonlySet<string> => m.get(h.id) ?? NONE, due = list.filter(h => dueToday(ruleOf(h.data), of(h), day)), n = due.filter(h => of(h).has(day)).length;
  // What was open when the evening began stays on the page once it is ticked, so the tick can be seen and taken back.
  const left = due.filter(h => !of(h).has(day)).map(h => h.id); if (open && left.some(id => !kept.includes(id))) setKept([...new Set([...kept, ...left])]);
  const show = open ? due.filter(h => kept.includes(h.id) || left.includes(h.id)) : due, first = all ? show : show.slice(0, 6);
  if (!list.length) return open ? null : <section class="hstack" aria-label="Habits"><div class="hhead"><h2>Habits</h2></div><div class="hcard"><p class="muted">Something small you want to do again and again.</p><div class="actions start foot"><Button small icon="plus" onClick={() => openHabit()}>Add a habit</Button></div></div></section>;
  if (!show.length) return null;
  return <section class="hstack" aria-label={open ? 'Still open' : 'Habits'}><div class="hhead"><h2>{open ? 'Still open' : 'Habits'}</h2><a class="link" href={href('habits')}>{n} of {due.length}</a></div><div class="habitgrid">{first.map(h => <HabitTile key={h.id} h={h} done={of(h)} day={day} />)}</div>{show.length > 6 && <ShowMore n={show.length - 6} open={all} onToggle={() => setAll(!all)} />}</section>;
}
