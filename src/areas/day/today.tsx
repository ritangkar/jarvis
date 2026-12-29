// Home (5.0): the river and one sentence, four tiles, what is next, bills, habits, what was eaten, the last seven days. From 18:00 it closes the day.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, FEEL, Feel, IconButton, Loading, NavRow, openForms, ProgressBar, TickRow } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { nowMs, online, store, sync, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { SyncNow } from '../../app/shell';
import { randomId } from '../../data/store';
import { addDays, localTime, minutes, weekStart } from '../../rules/dates';
import { clock, dateMid, dateTitle, dayShort, duration, group, litres, pct, plain, plural, sentence, wholeRupees } from '../../rules/format';
import { foodNames, homeHidden, homeOrder, isEvening, mealNow, mealPic, usualMeal, weekFacts, weekRow, type ByDay } from '../../rules/home';
import { dayHeadline, type DayFacts } from '../../rules/headline';
import { itemsOn, taskItem, type PlanItem } from '../../rules/plan';
import { spendingOf } from '../../rules/money';
import { unpaidBills } from '../../rules/book';
import { itemsOfMeal, MEALS, sayTotal, total, type Meal } from '../../rules/body';
import { questionsFor } from '../../rules/mind';
import { save, settled, useTypes } from '../shared/data';
import { ART } from '../shared/art';
import { here } from '../shared/sheets';
import { dayOf, saveDay } from '../shared/day';
import { areaName, settings } from '../shared/settings';
import { wide } from '../shared/wide';
import { HabitCards } from '../habits/cards';
import { habitCount, habits } from '../habits/service';
import { openDayCard } from './evening';
import { openEditor, openMove } from './editor';
import { FOCUS_TYPES } from './focus';
import { openPlanning, worthPlanning } from './planning';
import { planData, toggle, topKeys, waterOn } from './service';
import { addWater } from './quick';
import { AttentionLines } from './attention';
import { FirstSteps, GoneCard } from './first';
import { Scene } from './scene';
import { accounts, book, categoryName, history, view } from '../money/service';
import { openAdd } from '../money/forms';
import { editMeals, kcalOn, mealsOn, restoreRunning, running as workout, sessions, targets } from '../body/service';
import { openMeal } from '../body/food';
import { MedsCard } from '../body/medical';
import { goals, progress } from '../mind/service';

export { attention } from './attention';
const clockNow = (): number => minutes(localTime(new Date(nowMs.value)));
function facts(day: string): DayFacts {
  const p = planData(), items = itemsOn(day, p), tasks = items.filter(i => i.kind !== 'appointment'), h = habitCount(day);
  const any = accounts().length > 0, v = any ? view(day) : null, b = book();
  return { money: v && v.safe.state !== 'missing' ? v.safe : null, overdueBills: any ? unpaidBills(b, addDays(day, -1)) : [], now: localTime(new Date(nowMs.value)), appointments: items.filter(i => i.kind === 'appointment').map(i => ({ title: i.title, time: i.time! })), tasksLeft: tasks.filter(i => !i.done).length, tasksAll: tasks.length, habitsLeft: h.all - h.done, anything: p.tasks.length + p.series.length + p.appointments.length + habits().length > 0 || any };
}

/** The parts of the wide right-hand column, and what each half of the day leaves out. */
const SIDE = new Set(['habits', 'week', 'changed', 'tomorrow']), DAY_ONLY = new Set(['next', 'changed']), EVENING_ONLY = new Set(['feel', 'tomorrow']);
export function Home() {
  const ready = useTypes([...FOCUS_TYPES, 'path']), day = today.value, offered = useRef('');
  // Another device may have planned already, so the question waits for the first sync. It never covers something being typed.
  const offer = ready && settled() && !dayOf(day).planned && worthPlanning(day);
  useEffect(() => { if (!offer || here() !== '' || offered.current === day || openForms.value || document.activeElement?.matches('input,textarea')) return; offered.current = day; openPlanning(); }, [offer, day]);
  // The rules look once a day and after changes, well after the page is there.
  const ok = ready && settled(); useEffect(() => { if (!ok) return; const t = setTimeout(() => void import('../insights/service').then(m => m.look()).catch(() => {}), 4000); return () => clearTimeout(t); }, [ok, day]);
  useEffect(() => { if (!workout.value) void restoreRunning(); }, []);
  if (!ready) return <><h1 class="vh">Today</h1><Loading /></>;
  // On a new device the first sync decides whether this is a first day or records are on their way.
  const now = clockNow(), evening = isEvening(now), off = homeHidden(settings().prefs?.hide), f = facts(day), early = !f.anything && !settled(), first = !early && !f.anything && !settings().setupDone, line = early ? { main: 'Today.' } : dayHeadline(f, evening);
  const date = <><span>{dateTitle(day)}{evening ? `, ${clock(localTime(new Date(nowMs.value)))}` : ''}</span><SyncNow quiet /></>, acts = <span class="phone-only rowx"><IconButton label="Search" icon="search" onClick={() => go('search')} /><IconButton label="Settings" icon="circle-user" onClick={() => go('settings')} /></span>;
  const show = homeOrder(settings().prefs?.order).filter(k => !off.includes(k) && !(evening ? DAY_ONLY : EVENING_ONLY).has(k) && !(first && k === 'next')), part = (k: string) => <Part key={k} k={k} day={day} evening={evening} off={off} />;
  const top = !off.includes('tiles') && (evening ? <YourDay day={day} f={f} /> : <Tiles day={day} />);
  return <div class={`home ${off.includes('scene') ? 'noscene' : ''}`}>{off.includes('scene') ? <header class="scene plainhead"><div class="scene-top"><div class="date">{date}</div><div class="acts">{acts}</div></div><h1 tabIndex={-1}>{line.main}{line.second && <> <span>{line.second}</span></>}</h1></header> : <Scene minute={now} date={date} main={line.main} second={line.second} actions={acts} />}
    <Notices />{first && <FirstSteps />}
    {wide.value ? <div class="home-cols">{top && <div class="col-top">{top}</div>}<div class="hstack col-main">{show.filter(k => !SIDE.has(k)).map(part)}</div><div class="hstack col-side">{show.filter(k => SIDE.has(k)).map(part)}</div></div> : <>{top}{show.map(part)}</>}</div>;
}
function Notices() {
  const gap = Math.abs(sync?.clockGap.value ?? 0), phase = sync?.phase.value ?? '';
  return <>{!online.value && <p class="note-line">You're offline. Everything you log is saved here and will sync later.</p>}{gap > 300_000 && <p class="note-line">The clock of this device is about {plural(Math.round(gap / 60000), 'minute')} off. Correct it, so entries land on the right day.</p>}{['deleting', 'gone'].includes(phase) && <GoneCard />}{online.value && phase === 'quota' && <p class="note-line">Google's free daily limit is used up. Your entries are saved on this device and will sync after it resets.</p>}</>;
}
function Part({ k, day, evening, off }: { k: string; day: string; evening: boolean; off: string[] }) {
  switch (k) {
    case 'next': return <Next day={day} />; case 'attention': return <AttentionLines day={day} />; case 'habits': return <><HabitCards day={day} open={evening} />{!off.includes('meds') && <MedsCard day={day} />}</>;
    case 'eaten': return evening ? <Dinner day={day} /> : <Eaten day={day} />; case 'feel': return <HowWasIt day={day} journal={!off.includes('journal')} />; case 'tomorrow': return <Tomorrow day={day} />;
    case 'week': return <><Week day={day} />{!off.includes('goal') && <TopGoal />}</>; default: return <Changed day={day} />;
  }
}
/** A card with its heading inside, as home has them. */
const Box = ({ title, aside, children }: { title: string; aside?: ComponentChildren; children: ComponentChildren }) => <section class="hcard" aria-label={title}><div class="hhead"><h2>{title}</h2>{aside && <span>{aside}</span>}</div>{children}</section>;

// ---------- the four tiles ----------
interface Spent { spent: string; figure: string; under: string; over: boolean; any: boolean }
/** The same figures as safe to spend: what today's allowance counts as spent, and nothing else. */
function spentToday(day: string): Spent | null {
  if (!accounts().length) return null; const s = view(day).safe, all = history().filter(e => e.date === day && spendingOf(e) > 0), any = all.length > 0;
  const sum = s.state === 'ok' || s.state === 'over' || s.state === 'short' ? s.parts.spentToday : all.reduce((n, e) => n + spendingOf(e), 0), spent = wholeRupees(sum, true);
  if (s.state === 'ok' || s.state === 'over') return { spent, figure: s.state === 'over' ? `${wholeRupees(s.over, true)} over` : spent, under: `of today's ${wholeRupees(s.allowance)}`, over: s.state === 'over', any };
  return { spent, figure: spent, under: 'today', over: false, any };
}
/** How many workouts a week the owner set out to do, from a habit about training. A goal that only counts to a total gives no weekly number. */
const weeklyWorkouts = (): number | null => { const h = habits().find(x => /\b(gym|workouts?|exercise|strength|training|lift(ing)?)\b/i.test(x.data.name) || x.data.icon === 'dumbbell'); return h ? (h.data.cadence === 'daily' ? 7 : h.data.target ?? null) : null; };
function Tile({ to, name, figure, under, icon, press, act, art, empty, warn, level }: { to: string; name: string; figure: string; under: string; icon: IconName; press: string; act: () => void; art?: string; empty?: boolean; warn?: boolean; level?: number | null }) {
  const fill = useRef<HTMLSpanElement>(null); useEffect(() => { fill.current?.style.setProperty('--level', String(level ?? 0)); }, [level]);
  return <div class={`htile ${level === undefined ? '' : 'wet'}`}>{typeof level === 'number' && <span class="lvl" ref={fill} aria-hidden="true"><svg viewBox="0 0 174 12" preserveAspectRatio="none"><path d="M0 12V7c22-9 44-9 66-2s44 7 66 0 30-5 42-1v8z" /></svg></span>}{art && <img class={`tileart ${art}`} src={`${ART}tiles/${art}.svg`} alt="" width={104} height={art === 'food' ? 104 : 84} draggable={false} />}
    <a class="tl-in" href={href(to)}><span class="nm">{name}</span><span class={`fig ${empty ? 'none' : ''}`}>{warn && <Icon name="triangle-alert" small />}{figure}</span><span class="un">{under}</span></a><button type="button" class="tilebtn" aria-label={press} title={press} onClick={act}><Icon name={icon} /></button></div>;
}
function Tiles({ day }: { day: string }) {
  const k = kcalOn(day), tar = targets(day), w = waterOn(day), sp = spentToday(day), r = workout.value, n = sessions().filter(s => s.day >= weekStart(day) && s.day <= day).length, of = weeklyWorkouts();
  return <section class="tiles4" aria-label="Today so far">
    <Tile to="body/food" name="Food" art="food" figure={k ? sayTotal(k) : 'Not logged'} empty={!k} under={tar?.kcal ? `of ${group(tar.kcal)} kcal` : k ? 'kcal' : ''} icon="plus" press="Log a meal" act={() => void store.load(['food', 'recipe']).then(() => openMeal())} />
    <Tile to="body/food" name="Water" figure={w === null ? 'Not logged' : litres(w)} empty={w === null} under={tar?.waterMl ? `of ${litres(tar.waterMl)}` : ''} level={tar?.waterMl ? Math.min(1, (w ?? 0) / tar.waterMl) : null} icon="plus" press={`Add ${litres(settings().glassMl ?? 250)} of water`} act={() => void addWater(day)} />
    {sp ? <Tile to="money" name="Spent" art="spent" figure={sp.any || sp.over ? sp.figure : 'Not logged'} empty={!sp.any && !sp.over} warn={sp.over} under={sp.any || sp.under !== 'today' ? sp.under : ''} icon="plus" press="Add an expense" act={() => openAdd()} /> : <Tile to="money" name="Spent" art="spent" figure="Add an account" empty under="" icon="plus" press="Add an account" act={() => go('money')} />}
    <Tile to="body/workout" name="Workout" art="workout" figure={of ? `${n} of ${of}` : n ? String(n) : 'Not logged'} empty={!of && !n} under={r ? `${r.name} is running` : 'this week'} icon="play" press={r ? 'Go on with the workout' : 'Start a workout'} act={() => go(r ? 'body/workout/now' : 'body/workout')} />
  </section>;
}

// ---------- next ----------
const same = (a: PlanItem, b: PlanItem): boolean => a.id === b.id && a.occ === b.occ;
/** Appointments by time, then the priorities chosen for today, then the other tasks, timed ones first. */
function openItems(day: string, now: number): PlanItem[] {
  const all = itemsOn(day, planData()), at = (i: PlanItem): number => (i.time ? minutes(i.time) : 1441), appts = all.filter(i => i.kind === 'appointment' && at(i) + (i.duration ?? 30) >= now).sort((a, b) => at(a) - at(b)), top = topKeys(day).flatMap(k => { const t = store.find('task', k); return all.find(i => i.id === k) ?? (t && t.deletedAt === null && (t.data.status ?? 'open') !== 'dropped' ? [taskItem(t)] : []); });
  return [...appts, ...top, ...all.filter(i => i.kind !== 'appointment' && !top.some(x => same(x, i))).sort((a, b) => at(a) - at(b))].filter(i => !i.done);
}
function whenSaid(i: PlanItem, now: number): string {
  const steps = i.steps.length ? `${i.steps.filter(s => s.done).length} of ${plural(i.steps.length, 'step')}` : ''; if (!i.time) return [areaName(i.area), steps, i.part ? `in the ${i.part}` : 'any time today'].filter(Boolean).map((x, k) => (k ? x : sentence(x))).join(', ');
  const n = minutes(i.time) - now; return [clock(i.time), n > 0 && n <= 180 ? `in ${n < 60 ? plural(n, 'minute') : duration(n)}` : n <= 0 && i.kind === 'appointment' && n + (i.duration ?? 30) > 0 ? 'now' : '', i.place ?? '', steps].filter(Boolean).join(', ');
}
function Next({ day }: { day: string }) {
  // A row that was ticked here stays until the page is opened again, so the tick can be seen and taken back.
  const now = clockNow(), kept = useRef<PlanItem[]>([]), open = openItems(day, now).slice(0, 3), all = itemsOn(day, planData()), fresh = (i: PlanItem): PlanItem | null => { const t = store.find('task', i.id); return all.find(x => same(x, i)) ?? (t && t.deletedAt === null && i.kind === 'task' ? taskItem(t) : null); };
  const done = kept.current.map(fresh).filter((i): i is PlanItem => Boolean(i?.done)), rows = [...kept.current.flatMap(i => done.find(d => same(d, i)) ?? open.find(o => same(o, i)) ?? []), ...open.filter(o => !kept.current.some(i => same(i, o)))]; kept.current = rows;
  const tasks = all.filter(i => i.kind !== 'appointment');
  return <Box title="Next" aside={tasks.length > 0 && `${tasks.filter(i => i.done).length} of ${tasks.length} done`}>{rows.length ? <div class="nextrows">{rows.map(i => (i.kind === 'appointment' ? <button type="button" class="nextappt" key={i.id} onClick={() => openEditor(i)}><Icon name="calendar" /><span>{i.title}<small>{whenSaid(i, now)}</small></span></button> : <TickRow key={i.id + (i.occ ?? '')} done={i.done} title={i.title} detail={whenSaid(i, now)} onToggle={() => void toggle(i)} right={<IconButton label={`Move or open ${i.title}`} icon="ellipsis" onClick={() => openMove(i, day)} />} />))}</div> : <p class="muted">{all.length ? 'Nothing left for today.' : 'Nothing planned.'}</p>}
    <div class="nextfoot">{!rows.length && <Button small icon="plus" onClick={() => openEditor(null, { date: day })}>Add a task</Button>}<a class="link" href={href('plan')}>Whole plan<Icon name="chevron-right" small /></a></div></Box>;
}

// ---------- eaten ----------
const Plate = ({ names, dim }: { names: string[]; dim?: boolean }) => <img class={`plate ${dim ? 'dim' : ''}`} src={`${ART}meals/${mealPic(names)}.svg`} alt="" width={52} height={52} draggable={false} />;
const mealDays = () => store.all('mealDay').map(d => ({ day: d.day!, items: d.data.items ?? {} }));
/** The owner's own meal once more, with the portions of the last time. Never a suggestion of what to eat. */
function UsualRow({ day, meal }: { day: string; meal: Meal }) {
  const u = usualMeal(mealDays(), meal, day); if (!u) return null; const names = u.items.map(i => i.name), k = total(u.items, 'kcal'), said = foodNames(u.items);
  return <div class="mealrow"><Plate names={names} dim /><span class="t">{said}<small>Usual, {sayTotal(k, 'kcal')}</small></span><Button small onClick={() => { const at = Date.now(); void save(store.commit([editMeals(day, m => ({ ...m, ...Object.fromEntries(u.items.map((i, n) => [`m${randomId(8)}`, { ...i, at: at + n }])) }))]), `${MEALS.find(x => x[0] === meal)![1]} logged.`); }}>Log it<span class="vh">: {said}</span></Button></div>;
}
function Eaten({ day }: { day: string }) {
  const items = mealsOn(day), all = Object.values(items), tar = targets(day), prot = total(all, 'protein'), meal = mealNow(clockNow()) as Meal | null, offer = meal && !all.some(i => i.meal === meal) ? usualMeal(mealDays(), meal, day) : null, rows = MEALS.map(([m, name]) => ({ m, name: m === 'snacks' ? 'Snack' : name, l: itemsOfMeal(items, m).map(x => x[1]) })).filter(r => r.l.length);
  return <Box title="Eaten today" aside={all.length > 0 && !(prot.none && prot.atLeast) && `Protein ${plain(prot.sum, 0)}${tar?.protein ? ` of ${tar.protein}` : ''} g`}>{rows.map(r => <a class="mealrow" key={r.m} href={href('body/food')}><Plate names={r.l.map(i => i.name)} /><span class="t">{foodNames(r.l)}<small>{r.name}</small></span><span class="amt">{sayTotal(total(r.l, 'kcal'))}<span class="vh"> kcal</span></span></a>)}
    {meal && offer && <div class={rows.length ? 'usual' : ''}><UsualRow day={day} meal={meal} /></div>}{!rows.length && !offer && <div class="nextfoot"><p class="muted">Not logged</p><Button small icon="plus" onClick={() => void store.load(['food', 'recipe']).then(() => openMeal())}>Log a meal</Button></div>}</Box>;
}
/** In the evening only dinner is still to come. */
function Dinner({ day }: { day: string }) {
  const now = clockNow(); if (Object.values(mealsOn(day)).some(i => i.meal === 'dinner') || now < 240) return null; const u = now >= 1080 && usualMeal(mealDays(), 'dinner', day);
  return <Box title="Dinner">{u ? <UsualRow day={day} meal="dinner" /> : <div class="nextfoot"><p class="muted">Not logged</p><Button small icon="plus" onClick={() => void store.load(['food', 'recipe']).then(() => openMeal(day, 'dinner'))}>Log dinner</Button></div>}</Box>;
}

// ---------- the last seven days, and what changed ----------
const perDay = (pick: (d: ReturnType<typeof dayOf>) => number | null | undefined): ByDay => Object.fromEntries(store.all('day').flatMap(d => { const v = pick(d.data); return v === null || v === undefined ? [] : [[d.day!, v]]; }));
const waterBy = (): ByDay => perDay(d => { const w = Object.values(d.water ?? {}); return w.length ? w.reduce((a, b) => a + b, 0) : null; }), sleepBy = (): ByDay => perDay(d => d.sleep?.minutes);
const foodBy = (): ByDay => Object.fromEntries(store.all('mealDay').flatMap(d => { const t = total(Object.values(d.data.items ?? {}), 'kcal'); return t.sum > 0 ? [[d.day!, t.sum]] : []; }));
const spentBy = (): ByDay => { const o: ByDay = {}; for (const e of history()) { const n = spendingOf(e); if (n) o[e.date] = (o[e.date] ?? 0) + n; } return o; };
function Bars({ days, kind }: { days: { day: string; value: number | null }[]; kind: string }) {
  const max = Math.max(1, ...days.map(d => d.value ?? 0)); return <svg class={`bars7 b-${kind}`} viewBox="0 0 108 36" width={108} height={36} aria-hidden="true">{days.map((d, i) => { const h = d.value === null ? 0 : Math.max(3, (Math.max(0, d.value) / max) * 36); return d.value === null ? <rect key={d.day} class="gap" x={Math.round(i * 16.3)} y={34} width={10} height={2} rx={1} /> : <rect key={d.day} class={i === 6 ? 'now' : ''} x={Math.round(i * 16.3)} y={36 - h} width={10} height={h} rx={3} />; })}</svg>;
}
function Week({ day }: { day: string }) {
  const rows: [kind: string, name: string, to: string, all: ByDay, say: (n: number) => string, withToday?: boolean][] = [['food', 'Food', 'body/trends', foodBy(), n => `${group(Math.round(n))} kcal`], ['water', 'Water', 'body/trends', waterBy(), n => (n < 1000 ? `${Math.round(n)} ml` : `${plain(n / 1000, 1)} L`)], ['sleep', 'Sleep', 'body/trends', sleepBy(), n => duration(Math.round(n)), true], ['spent', 'Spending', 'money/list', spentBy(), n => wholeRupees(n)], ['steps', 'Steps', 'body/trends', perDay(d => d.steps), n => group(Math.round(n))]];
  const list = rows.flatMap(([kind, name, to, all, say, withToday]) => { const r = weekRow(all, day, withToday); return r ? [{ kind, name, to, r, say }] : []; }); if (!list.length) return null;
  return <Box title="Last 7 days" aside="Average to yesterday">{list.map(({ kind, name, to, r, say }) => <a class="weekrow" key={kind} href={href(to)}><span class="n">{name}</span><b class={r.average === null ? 'few' : ''}>{r.average === null ? 'Not enough yet' : say(r.average)}</b><Bars days={r.days} kind={kind} /><span class="vh">. {r.days.map(d => `${d.day === day ? 'Today' : dayShort(d.day)} ${d.value === null ? 'not logged' : say(d.value)}`).join(', ')}</span></a>)}</Box>;
}
function TopGoal() {
  const g = goals().filter(x => x.data.status === 'active'), top = g.find(x => x.id === settings().topGoalId) ?? g[0]; if (!top) return null; const p = progress(top);
  return <div class="hcard tight"><NavRow href={href(`mind/goals/${top.id}`)} icon="target" name={top.data.title} status={p === null ? 'Open' : pct(p)} />{p !== null && <ProgressBar label={top.data.title} value={p} max={1} />}</div>;
}
function Changed({ day }: { day: string }) {
  const l = weekFacts({ spent: history().filter(e => spendingOf(e) !== 0).map(e => ({ day: e.date, category: e.category ?? '', amount: spendingOf(e) })), sleep: sleepBy(), water: waterBy(), food: foodBy(), workouts: sessions().map(s => s.day) }, day, c => (c ? categoryName(c) : 'Spending without a category')); if (!l.length) return null;
  return <section class="changed" aria-label="Changed this week"><h2>Changed this week</h2>{l.map(t => <p key={t}>{t}</p>)}</section>;
}

// ---------- the evening ----------
function YourDay({ day, f }: { day: string; f: DayFacts }) {
  const k = kcalOn(day), tar = targets(day), w = waterOn(day), sp = spentToday(day), s = accounts().length ? view(day).safe : null, done = f.tasksAll - f.tasksLeft, box = (to: string, figure: string, under: string, none = false) => <a href={href(to)}><span class={`fig ${none ? 'none' : ''}`}>{figure}</span><span class="un">{under}</span></a>;
  return <Box title="Your day" aside={<button type="button" class="link" onClick={() => openDayCard(day)}>See it whole</button>}><div class="dayfigs">{box('body/food', k ? sayTotal(k) : 'Not logged', `${tar?.kcal ? `of ${group(tar.kcal)} ` : ''}kcal eaten`, !k)}{box('body/food', w === null ? 'Not logged' : litres(w), `${tar?.waterMl ? `of ${litres(tar.waterMl)} ` : ''}water`, w === null)}
    {sp ? box('money', sp.over || sp.any ? sp.spent : 'Not logged', `spent${s?.state === 'ok' ? `, ${wholeRupees(s.safe)} left` : s?.state === 'over' ? `, ${wholeRupees(s.over, true)} over` : ''}`, !sp.any && !sp.over) : box('money', 'Add an account', 'to see spending', true)}{box('plan', f.tasksAll ? `${done} of ${f.tasksAll}` : 'Nothing', f.tasksAll ? 'tasks done' : 'was planned', !f.tasksAll)}</div></Box>;
}
const FEELS: ['mood' | 'energy', string][] = [['mood', 'Mood'], ['energy', 'Energy']];
/** The same records as the check-in under Body and the journal under Mind. */
function HowWasIt({ day, journal }: { day: string; journal: boolean }) {
  const d = dayOf(day), q = questionsFor(day)[0]!, was = d.journal?.[q.id]?.text ?? '', [text, setText] = useState(was), seen = useRef(was); if (was !== seen.current) { seen.current = was; if (text !== was) setText(was); }
  const set = (f: 'mood' | 'energy', v: number | null): void => void save(saveDay(day, x => { const o = { ...x }; if (v === null) delete o[f]; else o[f] = v; return o; }), v === null ? 'Taken back.' : `${f === 'mood' ? 'Mood' : 'Energy'}: ${FEEL[v - 1]!.toLowerCase()}.`);
  const keep = (): void => { const t = text.trim(); if (t === was) return; void save(saveDay(day, x => { const j = { ...x.journal }; if (t) j[q.id] = { q: j[q.id]?.q ?? q.q, text: t }; else delete j[q.id]; return { ...x, journal: j }; }), 'Written down.'); };
  return <Box title="How was today?"><div class="howday">{FEELS.map(([f, name]) => <Feel key={f} said name={name} value={d[f] ?? null} onValue={v => set(f, v)} />)}{journal && <div class="field"><label for="day-line">{d.journal?.[q.id]?.q ?? q.q}</label><textarea id="day-line" class="in" rows={2} placeholder="A line is enough" maxLength={20000} value={text} onInput={e => setText(e.currentTarget.value)} onBlur={keep} />{text.trim() !== was && <div><Button small onClick={keep}>Keep it</Button></div>}</div>}</div></Box>;
}
function Tomorrow({ day }: { day: string }) {
  const tom = addDays(day, 1), l = itemsOn(tom, planData()).filter(i => !i.done).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
  return <Box title="Tomorrow" aside={l.length > 0 && <a class="link" href={href(`day/${tom}`)}>{l.length} planned<span class="vh"> on {dateMid(tom)}</span></a>}>{l.length ? <div class="tomrows">{l.slice(0, 4).map(i => <button type="button" key={i.id + (i.occ ?? '')} onClick={() => openEditor(i)}><span>{i.time ? clock(i.time) : 'Any time'}</span><span>{i.title}</span></button>)}</div> : <div class="nextfoot"><p class="muted">Nothing planned.</p><Button small icon="plus" onClick={() => openEditor(null, { date: tom })}>Add a task</Button></div>}</Box>;
}
