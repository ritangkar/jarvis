// Body: overview and addresses.
import { useEffect } from 'preact/hooks';
import { Button, Card, DateField, Empty, Item, Loading } from '../../design/ui';
import { store, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { addDays } from '../../rules/dates';
import { dateMid, duration, group, kg, litres, plural } from '../../rules/format';
import { sayTotal, setsDone } from '../../rules/body';
import { waterOn } from '../day/service';
import { addWater } from '../day/quick';
import { dayOf } from '../shared/day';
import { useTypes } from '../shared/data';
import { Checkin, hasCheckin, openCheckin, sayCheckin, Trends } from './checkin';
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
function Overview() {
  const t = today.value, k = kcalOn(t), tar = targets(t), w = waterOn(t), d = dayOf(t), last = [...sessions()].sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)[0], weigh = store.all('day').filter(x => x.data.weightG).sort((a, b) => b.day!.localeCompare(a.day!))[0], r = running.value;
  return <BodyPage at="body" main={k ? `${sayTotal(k, tar?.kcal ? '' : 'kcal')}${tar?.kcal ? ` of ${group(tar.kcal)} kcal` : ''} today.` : 'Nothing eaten yet, says the log.'} second={w === null ? undefined : `${litres(w)} of water.`}><BodyFigure /><div class="cols even gap"><Card title="Food and water"><div class="rows"><Item href={href('body/food')} icon="utensils" colour="orange" title="Food" value={k ? sayTotal(k, 'kcal') : '–'} valueNote={k ? undefined : 'nothing logged'} /><Item href={href('body/food')} icon="droplet" colour="blue" title="Water" value={w === null ? '–' : litres(w)} valueNote={tar?.waterMl ? `of ${litres(tar.waterMl)}` : undefined} /></div><div class="actions foot"><Button small kind="main" icon="plus" onClick={() => openMeal()}>Log a meal</Button><Button small icon="droplet" onClick={() => void addWater()}>Add water</Button></div></Card>
    <Card title="Workout">{r ? <Item href={href('body/workout/now')} icon="dumbbell" title={`${r.name} is running`} detail={`${setsDone(r.items)} sets done`} /> : last ? <Item href={href(`body/sessions/${last.id}`)} icon="dumbbell" title={store.find('session', last.id)?.data.name ?? 'Workout'} detail={`${dateMid(last.day)} · ${plural(setsDone(last.items), 'set')}`} /> : <Empty>No workout yet.</Empty>}<div class="actions foot"><a class="btn small" href={href('body/workout')}>Routines</a></div></Card>
    <Card title="Check-in">{hasCheckin(d) ? <p>{sentenceOf(sayCheckin(d))}.</p> : <p class="muted">Sleep, mood, energy and weight, all optional.</p>}<div class="rows">{d.sleep?.minutes !== undefined && <Item icon="bed" title="Sleep" value={duration(d.sleep.minutes)} />}{weigh && <Item icon="scale" title="Weight" value={kg(weigh.data.weightG!)} valueNote={weigh.day === t ? 'today' : dateMid(weigh.day!)} />}</div><div class="actions foot"><Button small onClick={() => openCheckin()}>{hasCheckin(d) ? 'Change' : 'Check in'}</Button></div></Card>
    <MedsCard day={t} /><Card title="Log for another day"><DateField label="Day" past today={t} value={null} onValue={x => x && go(`day/${x}`)} /></Card><Card title="More"><nav aria-label="Body" class="rows"><Item href={href('body/trends')} icon="chart-line" title="Trends" /><Item href={href('body/medical/visits')} icon="stethoscope" title="Doctor visits" /><Item href={href('body/medical/results')} icon="flask-conical" title="Test results" /><Item href={href('body/medical/readings')} icon="activity" title="Readings" /><Item href={href('body/targets')} icon="target" title="Food and water targets" /></nav></Card></div></BodyPage>;
}
/** Last night's sleep when it is known, else what was eaten: one figure, and what it means. */
function BodyFigure() {
  const t = today.value, m = dayOf(t).sleep?.minutes, k = kcalOn(t), tar = targets(t);
  if (m !== undefined) { const past = store.all('day').filter(d => d.day! < t && d.day! >= addDays(t, -14) && d.data.sleep?.minutes !== undefined).map(d => d.data.sleep!.minutes!), usual = past.length >= 3 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : null, diff = usual === null ? 0 : m - usual; return <Card hero title="Asleep last night"><div class="big">{duration(m)}</div><p>{usual === null ? 'After three nights Jarvis can compare it with your usual.' : Math.abs(diff) < 15 ? 'About your usual.' : `${duration(Math.abs(diff))} ${diff < 0 ? 'less' : 'more'} than your usual.`}</p></Card>; }
  return k ? <Card hero title="Eaten today"><div class="big">{sayTotal(k)}</div><p>{tar?.kcal ? `of your ${group(tar.kcal)} kcal target.` : 'kcal so far.'}</p></Card> : null;
}
const sentenceOf = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
