import { MODULES } from '../../app/map';
import { Doors, PicTile } from '../shared/pictile';
import { settings } from '../shared/settings';
// Body: overview and addresses.
import { useEffect, useState } from 'preact/hooks';
import { Card, Item, Loading, Period } from '../../design/ui';
import { store, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { addDays, FIRST_DAY, weekStart } from '../../rules/dates';
import { dateMid, duration, group, kg, litres, plural } from '../../rules/format';
import { sayTotal, setsDone } from '../../rules/body';
import { waterOn } from '../day/service';
import { addWater } from '../day/quick';
import { dayOf } from '../shared/day';
import { useTypes } from '../shared/data';
import { Checkin, hasCheckin, openCheckin, Trends } from './checkin';
import { FoodDay, Foods, openMeal, Recipes, Targets } from './food';
import { Medical, MedsCard } from './medical';
import { Active, RoutinePage, SessionPage, Workouts } from './workout';
import { BODY_TYPES, kcalOn, MEDICAL_TYPES, restoreRunning, running, sessions, targets } from './service';
import { BodyPage } from './tabs';
import { Progress, Recovery } from './progress';

export function Body({ parts }: { parts: string[] }) {
  const [p, id] = parts, ready = useTypes([...new Set([...BODY_TYPES, ...(p === 'medical' ? MEDICAL_TYPES : [])])]); useEffect(() => { if (!running.value) void restoreRunning(); }, []);
  if (!ready) return <Loading />;
  switch (p) {
    case 'food': return <FoodDay day={id} />; case 'foods': return <Foods id={id} />; case 'recipes': return <Recipes id={id} />; case 'targets': return <Targets />; case 'workout': return id === 'now' ? <Active /> : <Workouts />; case 'routines': return <RoutinePage id={id ?? ''} />; case 'sessions': return <SessionPage id={id ?? ''} />;
    case 'checkin': return <Checkin key={id} day={id} />; case 'trends': return <Trends />; case 'progress': return <Progress />; case 'recovery': return <Recovery />; case 'medical': return <Medical tab={id} sub={parts[2]} />; default: return <Overview />;
  }
}
/** The sections of Body, with how they stand. */
const STATUS: Record<string, () => string> = {
  'body/workout': () => { const n = sessions().filter(s => s.day >= weekStart(today.value)).length; return n ? `${plural(n, 'workout')} this week` : ''; }, 'body/checkin': () => (hasCheckin(dayOf(today.value)) ? 'Done today' : ''), 'body/medical/medicines': () => { const n = store.all('medicine').filter(m => !m.data.paused && (!m.data.end || m.data.end >= today.value)).length; return n ? `${n} current` : ''; }, 'body/medical/visits': () => { const f = store.all('visit').map(v => v.data.followUp).filter((d): d is string => Boolean(d && d >= today.value)).sort()[0]; return f ? `Follow-up ${dateMid(f)}` : ''; },
};
function Overview() {
  const t = today.value, [day, setDay] = useState(t), now = day === t, first = addDays(day, -1) >= FIRST_DAY, weigh = store.all('day').filter(x => x.data.weightG && x.day! <= day).sort((a, b) => b.day!.localeCompare(a.day!))[0];
  return <BodyPage at="body" main=""><Period label={now ? 'Today' : dateMid(day)} back="Day before" next="Day after" onBack={first ? () => setDay(addDays(day, -1)) : null} onNext={now ? null : () => setDay(addDays(day, 1))} now={now ? null : { name: 'Today', go: () => setDay(t) }} />
    <DailyProgress day={day} /><div class="cols two gap"><div class="stack"><MedsCard day={day} />{weigh && <Card title="Weight"><Item href={href('body/trends')} icon="scale" title={kg(weigh.data.weightG!)} detail={weigh.day === t ? 'Today' : dateMid(weigh.day!)} /></Card>}</div><nav class="sec" aria-label="In Body"><div class="card-h"><h2>In Body</h2></div><Doors groups={MODULES[2]!.groups.slice(1)} say={STATUS} /></nav></div></BodyPage>;
}
/** Body's own picture: the day in four lines, as progress where the owner set a target, else as what was logged. */
function DailyProgress({ day }: { day: string }) {
  const k = kcalOn(day), tar = targets(day), w = waterOn(day), d = dayOf(day), r = day === today.value ? running.value : null, trained = sessions().filter(s => s.day === day), glass = litres(settings().glassMl ?? 250), past = store.all('day').filter(x => x.day! < day && x.day! >= addDays(day, -14) && x.data.sleep?.minutes !== undefined).map(x => x.data.sleep!.minutes!), usual = past.length >= 3 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : null, m = d.sleep?.minutes;
  const sets = trained.reduce((n, x) => n + setsDone(x.items), 0), at = r ? 'body/workout/now' : trained[0] ? `body/sessions/${trained[0].id}` : 'body/workout', off = m !== undefined && usual !== null ? m - usual : null;
  return <section class="sec" aria-label="Daily progress"><div class="tilebox"><div class="tiles4">
    <PicTile to={`body/food/${day}`} name="Food" art="food" figure={k ? sayTotal(k) : 'Not logged'} empty={!k} under={tar?.kcal ? `of ${group(tar.kcal)} kcal` : k ? 'kcal' : ''} icon="plus" press="Log a meal" act={() => openMeal(day)} />
    <PicTile to={`body/food/${day}`} name="Water" figure={w === null ? 'Not logged' : litres(w)} empty={w === null} under={tar?.waterMl ? `of ${litres(tar.waterMl)}` : ''} level={tar?.waterMl ? Math.min(1, (w ?? 0) / tar.waterMl) : null} icon="plus" press={`Add ${glass} of water`} act={() => void addWater(day)} />
    <PicTile to={at} name="Movement" art="workout" figure={r ? plural(setsDone(r.items), 'set') : trained.length ? plural(sets, 'set') : d.steps !== undefined ? group(d.steps) : 'Not logged'} empty={!r && !trained.length && d.steps === undefined} under={r ? `${r.name} is running` : trained.length ? trained.map(x => store.find('session', x.id)?.data.name ?? 'Workout').join(', ') : d.steps !== undefined ? 'steps' : ''} icon={trained.length && !r ? 'chevron-right' : 'play'} press={r ? 'Go on with the workout' : trained[0] ? 'Open the workout' : 'Start a workout'} act={() => go(at)} />
    <PicTile to="body/checkin" name="Sleep" thing="bed" figure={m === undefined ? 'Not logged' : duration(m)} empty={m === undefined} under={off === null ? '' : Math.abs(off) < 15 ? 'About your usual' : `${duration(Math.abs(off))} ${off < 0 ? 'less' : 'more'} than usual`} icon={hasCheckin(d) ? 'pen-line' : 'plus'} press={hasCheckin(d) ? 'Change the check-in' : 'Check in'} act={() => openCheckin(day)} />
  </div></div></section>;
}
