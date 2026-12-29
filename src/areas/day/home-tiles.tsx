// The four tiles of home and the card for a workout (5.4, 2.3 and 2.4). A press on the name opens the page, the + logs.
import type { ComponentChildren } from 'preact';
import { Button, Thing } from '../../design/ui';
import { Icon } from '../../design/icon';
import { store } from '../../app/boot';
import { go, href } from '../../app/router';
import { addDays, weekStart } from '../../rules/dates';
import { duration, group, litres, plural, wholeRupees } from '../../rules/format';
import { spendingOf } from '../../rules/money';
import { sayTotal } from '../../rules/body';
import { itemsOn } from '../../rules/plan';
import { dayOf } from '../shared/day';
import { openCheckin } from '../body/checkin';
import { useOneLine } from '../shared/pictile';
import { settings } from '../shared/settings';
import { habits } from '../habits/service';
import { accounts, history, view } from '../money/service';
import { openAdd } from '../money/forms';
import { kcalOn, running as workout, sessions, targets } from '../body/service';
import { openMeal } from '../body/food';
import { addWater } from './quick';
import { planData, waterOn } from './service';
import { Ring } from '../../design/ring';

export interface Spent { figure: string; under: string; over: boolean; any: boolean; share: number | null }
/** The same figures as safe to spend: what today's allowance counts as spent, and nothing else. */
export function spentToday(day: string): Spent | null {
  if (!accounts().length) return null; const s = view(day).safe, all = history().filter(e => e.date === day && spendingOf(e) > 0), any = all.length > 0;
  const sum = s.state === 'ok' || s.state === 'over' || s.state === 'short' ? s.parts.spentToday : all.reduce((n, e) => n + spendingOf(e), 0), spent = wholeRupees(sum, true);
  if (s.state === 'ok' || s.state === 'over') return { figure: s.state === 'over' ? `${wholeRupees(s.over, true)} over` : spent, under: `of ${wholeRupees(s.allowance)}`, over: s.state === 'over', any, share: s.allowance > 0 ? Math.max(0, sum) / s.allowance : s.state === 'over' ? 1 : null };
  return { figure: spent, under: 'today', over: false, any, share: null };
}
function Tile({ to, name, figure, under, empty, warn, press, act, icon = 'plus', children }: { to: string; name: string; figure: string; under: string; empty?: boolean; warn?: boolean; press: string; act: () => void; icon?: 'plus' | 'pen-line'; children: ComponentChildren }) {
  const fig = useOneLine(empty ? undefined : figure);
  return <div class="tile4"><a href={href(to)}><span class="nm">{name}</span><span class="pic">{children}</span><span class="low"><span ref={fig} class={`fig ${empty ? 'none' : ''}`}>{warn && <Icon name="triangle-alert" small />}{figure}</span><span class="un">{under}</span></span></a><button type="button" aria-label={press} title={press} onClick={act}><Icon name={icon} /></button></div>;
}
/** The glass fills with the share of the target. Without a target there is nothing to fill it to. */
const Glass = ({ share }: { share: number | null }) => <svg width={50} height={60} viewBox="0 0 100 120" aria-hidden="true"><defs><clipPath id="glass-c"><path d="M14 8h72l-9 98a8 8 0 0 1-8 7H31a8 8 0 0 1-8-7z" /></clipPath></defs><path class="g-in" d="M14 8h72l-9 98a8 8 0 0 1-8 7H31a8 8 0 0 1-8-7z" /><g clip-path="url(#glass-c)"><g class="g-w" transform={`translate(0 ${Math.round(100 - Math.min(1, share ?? 0) * 88)})`}>{(share ?? 0) > 0 && <path d="M0 8q12-7 25 0t25 0 25 0 25 0v130H0z" fill="#6FB1C4" />}</g></g><path d="M14 8h72l-9 98a8 8 0 0 1-8 7H31a8 8 0 0 1-8-7z" fill="none" stroke="#7FA3A9" stroke-width={4} /></svg>;
const Moon = () => <svg width={58} height={58} viewBox="0 0 86 86" aria-hidden="true"><circle cx={43} cy={43} r={43} fill="#343C72" /><path d="M52 18a26 26 0 1 0 15 38 22 22 0 0 1-15-38z" fill="#FBF3DC" /><g fill="#FFF"><circle cx={64} cy={26} r={2} /><circle cx={72} cy={42} r={1.5} /><circle cx={58} cy={38} r={1.5} /></g></svg>;
/** Against the usual of the last two weeks, as on Body. */
export function sleepOn(day: string): { minutes: number; off: number | null } | null {
  const m = dayOf(day).sleep?.minutes; if (m === undefined) return null; const past = store.all('day').filter(x => x.day! < day && x.day! >= addDays(day, -14) && x.data.sleep?.minutes !== undefined).map(x => x.data.sleep!.minutes!);
  return { minutes: m, off: past.length >= 3 ? m - Math.round(past.reduce((a, b) => a + b, 0) / past.length) : null };
}
export function Tiles({ day }: { day: string }) {
  const k = kcalOn(day), tar = targets(day), w = waterOn(day), sp = spentToday(day), z = sleepOn(day), off = z?.off ?? null;
  return <section class="tilesq" aria-label="Today so far">
    <Tile to="body" name="Water" figure={w === null ? 'Not logged' : litres(w)} empty={w === null} under={tar?.waterMl ? `of ${litres(tar.waterMl)}` : ''} press={`Add ${litres(settings().glassMl ?? 250)} of water`} act={() => void addWater(day)}><Glass share={tar?.waterMl ? (w ?? 0) / tar.waterMl : null} /></Tile>
    <Tile to="body" name="Sleep" figure={z ? duration(z.minutes) : 'Not logged'} empty={!z} under={off === null ? '' : Math.abs(off) < 15 ? 'as usual' : `${duration(Math.abs(off))} ${off < 0 ? 'less' : 'extra'}`} icon={z ? 'pen-line' : 'plus'} press={z ? 'Change sleep' : 'Log sleep'} act={() => openCheckin(day)}><Moon /></Tile>
    <Tile to="body/food" name="Food" figure={k ? sayTotal(k) : 'Not logged'} empty={!k} under={tar?.kcal ? `of ${group(tar.kcal)} kcal` : k ? 'kcal' : ''} press="Log a meal" act={() => void store.load(['food', 'recipe']).then(() => openMeal())}><Ring share={tar?.kcal ? (k?.sum ?? 0) / tar.kcal : null} size={58} w={22} colour="r-food"><Icon name="utensils" /></Ring></Tile>
    {sp ? <Tile to="money" name="Spent" figure={sp.any || sp.over ? sp.figure : 'Not logged'} empty={!sp.any && !sp.over} warn={sp.over} under={sp.any || sp.under !== 'today' ? sp.under : ''} press="Add an expense" act={() => openAdd()}><Ring share={sp.share} size={58} w={22} colour={sp.over ? 'r-over' : 'r-spent'}><Icon name="indian-rupee" /></Ring></Tile> : <Tile to="money" name="Spent" figure="Add an account" empty under="" press="Add an account" act={() => go('money')}><Ring share={null} size={58} w={22} colour="r-spent"><Icon name="indian-rupee" /></Ring></Tile>}
  </section>;
}
/** The same two on a laptop, taller, beside the schedule (5.4.1). */
export function TallTiles({ day }: { day: string }) {
  const tar = targets(day), w = waterOn(day), z = sleepOn(day), off = z?.off ?? null, glass = litres(settings().glassMl ?? 250);
  return <><section class="card talltile" aria-label="Water"><a href={href('body')}><h2>Water</h2><Glass share={tar?.waterMl ? (w ?? 0) / tar.waterMl : null} /><b class={w === null ? 'none' : ''}>{w === null ? 'Not logged' : litres(w)}</b><span>{tar?.waterMl ? `of ${litres(tar.waterMl)}` : ''}</span></a><button type="button" class="btn" aria-label={`Add ${glass} of water`} onClick={() => void addWater(day)}>+ {glass}</button></section>
    <section class="card talltile" aria-label="Sleep"><a href={href('body')}><h2>Sleep</h2><Moon /><b class={z ? '' : 'none'}>{z ? duration(z.minutes) : 'Not logged'}</b><span>{off === null ? '' : Math.abs(off) < 15 ? 'as usual' : `${duration(Math.abs(off))} ${off < 0 ? 'less' : 'extra'}`}</span></a><button type="button" class="btn" onClick={() => openCheckin(day)}>{z ? 'Change' : 'Log sleep'}{z && <span class="vh"> sleep</span>}</button></section></>;
}
const TRAIN = /\b(gym|work ?outs?|exercise|strength|training|lift(ing)?|leg day|push day|pull day)\b/i;
/** How many workouts a week the owner set out to do, from a habit about training. A goal that only counts to a total gives no weekly number. */
export const weeklyWorkouts = (): number | null => { const h = habits().find(x => TRAIN.test(x.data.name) || x.data.icon === 'dumbbell'); return h ? (h.data.cadence === 'daily' ? 7 : h.data.target ?? null) : null; };
/** Only when there is something to say: one is running, one is planned today, or the week is not full yet. */
export function WorkoutCard({ day }: { day: string }) {
  const r = workout.value, n = sessions().filter(s => s.day >= weekStart(day) && s.day <= day).length, of = weeklyWorkouts(), plan = itemsOn(day, planData()).find(i => !i.done && TRAIN.test(i.title)), today = sessions().some(s => s.day === day);
  if (!r && (today || (!plan && (of === null || n >= of)))) return null;
  return <section class="hcard tight wocard" aria-label="Workout"><Thing name="workout" /><a href={href(r ? 'body/workout/now' : 'body/workout')}><b>{r ? r.name : plan ? plan.title : 'Workout'}</b><small>{r ? 'Running' : of ? `${n} of ${of} this week` : plan ? 'Planned today' : plural(n, 'workout')}</small></a><Button small icon="play" onClick={() => go(r ? 'body/workout/now' : 'body/workout')}>{r ? 'Go on' : 'Start'}<span class="vh"> {r ? 'with the workout' : 'a workout'}</span></Button></section>;
}
