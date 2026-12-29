// Water, sleep, steps and mood as things to press and drag (5.4.1). They write the same fields as before and never say what would be healthy.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Faces, MOODS, NumberField, Sheet } from '../../design/ui';
import { Icon } from '../../design/icon';
import { Ring } from '../../design/ring';
import { store, today } from '../../app/boot';
import { addDays } from '../../rules/dates';
import { clockFull, dateTitle, dayShort, duration, group, litres } from '../../rules/format';
import { hoursAt, jugOf, marks, moonAt, nudge, sayHours } from '../../rules/dials';
import { weekRow } from '../../rules/home';
import type { DayData } from '../../data/schema.gen';
import { dayOf, saveDay } from '../shared/day';
import { save, trySave } from '../shared/data';
import { setPrefs } from '../shared/parts';
import { settings } from '../shared/settings';
import { closeSheet, openSheet } from '../shared/sheets';
import { addWater, takeWater } from '../day/quick';
import { sleepOn } from '../day/home-tiles';
import { waterOn } from '../day/service';
import { targets } from './service';

const LIP = 66, FLOOR = 276;
export function Jug({ day }: { day: string }) {
  const w = waterOn(day), ml = w ?? 0, glass = settings().glassMl ?? 250, target = targets(day)?.waterMl, j = jugOf(ml, target, glass), n = Object.keys(dayOf(day).water ?? {}).length, [pour, setPour] = useState(0), stop = useRef(0); useEffect(() => () => clearTimeout(stop.current), []);
  // Each press is a glass at once. A press while one is being poured starts the picture again and counts as well.
  const add = (): void => { void addWater(day); clearTimeout(stop.current); setPour(x => x + 1); stop.current = window.setTimeout(() => setPour(0), 1750); }, take = (): void => { clearTimeout(stop.current); setPour(0); void takeWater(day); };
  const y = (share: number): number => FLOOR - 4 - share * (FLOOR - LIP - 22), say = `A jug with ${litres(ml)} of ${litres(j.capacity)}`;
  return <section class="card jug" aria-label="Water"><div class="card-h"><h2>Water</h2><span>{w === null ? 'Not logged' : `${n} ${n === 1 ? 'glass' : 'glasses'}`}</span></div>
    <svg viewBox="0 0 326 282" role="img" aria-label={say}><defs><clipPath id="jin"><path d="M74 66h132l-8 196a14 14 0 0 1-14 13H96a14 14 0 0 1-14-13z" /></clipPath><clipPath id="gin"><path d="M4 4h48l-6 60a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" /></clipPath></defs>
      <path d="M203 104c44-6 58 18 54 58-3 34-22 54-58 52" fill="none" class="j-line" stroke-width={13} stroke-linecap="round" /><path d="M203 104c44-6 58 18 54 58-3 34-22 54-58 52" fill="none" class="j-glass-s" stroke-width={7} stroke-linecap="round" /><path d="M74 66h132l-8 196a14 14 0 0 1-14 13H96a14 14 0 0 1-14-13z" class="j-glass" />
      <g clip-path="url(#jin)"><g class={`level ${pour ? 'late' : ''}`} ref={e => { e?.style.setProperty('transform', `translateY(${ml > 0 ? (y(j.share) - 90).toFixed(1) : 196}px)`); }}><path d="M40 90q25-9 50 0t50 0 50 0 50 0v240H40z" fill="#6FB1C4" /><path d="M40 90q25 9 50 0t50 0 50 0 50 0v12H40z" fill="#A5D2DD" /></g></g>
      {marks(j.capacity).map(m => <g key={m.ml}><path d={`M84 ${y(m.share).toFixed(1)}h${m.long ? 16 : 10}`} stroke="#55777C" stroke-width={2} />{m.long && <text x={106} y={y(m.share) + 5} font-size={13} fill="#2F4D52">{litres(m.ml)}</text>}</g>)}
      <path d="M74 66h132l-8 196a14 14 0 0 1-14 13H96a14 14 0 0 1-14-13z" fill="none" class="j-line" stroke-width={3.5} /><path d="M74 66l-20-10 24-2" class="j-glass j-line" stroke-width={3.5} stroke-linejoin="round" /><path d="M190 84l-6 150" stroke="#FFF" stroke-width={6} stroke-linecap="round" opacity={0.7} />
      {pour > 0 && <path key={`p${pour}`} class="stream" d={`M196 38q-8 4-9 24V${Math.max(80, y(j.share)).toFixed(0)}`} fill="none" stroke="#6FB1C4" stroke-width={7} stroke-linecap="round" />}
      <g transform="translate(214 4)"><g key={`g${pour}`} class={pour ? 'tip' : ''}><path d="M4 4h48l-6 60a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" class="j-glass" /><g clip-path="url(#gin)"><rect class={pour ? 'drain' : ''} x={0} y={22} width={60} height={60} fill="#6FB1C4" /></g><path d="M4 4h48l-6 60a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="none" class="j-line" stroke-width={3} /></g></g></svg>
    <div class="jug-n"><b>{w === null ? 'Not logged' : litres(ml)}</b>{j.more !== null && <span>{j.more ? `${j.more} more to fill it` : 'The jug is full'}</span>}</div>
    <div class="jug-b"><button type="button" class="btn" aria-label="Take back the last glass" title="Take back the last glass" disabled={!n} onClick={take}><Icon name="minus" /></button><button type="button" class="btn dark" onClick={add}>Pour a glass<span class="vh"> of {litres(glass)}</span></button></div></section>;
}

const CX = 161, CY = 176, R = 120, SKY = Array.from({ length: 34 }, (_, i) => { const r = (n: number): number => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }; return [Math.round(8 + r(1) * 306), Math.round(8 + r(2) * 160), +(0.9 + r(3) * 0.8).toFixed(1), r(4) > 0.6 ? 0.9 : 0.45] as const; }).filter(([x, y]) => Math.abs(x - CX) > 92 || y < 84 || y > 158);
export function SleepMoon({ day }: { day: string }) {
  const s = dayOf(day).sleep, m = s?.minutes, usual = sleepOn(day), past = m === undefined ? store.all('day').filter(x => x.day! < day && x.day! >= addDays(day, -14) && x.data.sleep?.minutes !== undefined).map(x => x.data.sleep!.minutes!) : [], start = past.length >= 3 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length / 15) * 15 : 420;
  const [mine, setMine] = useState<number | null>(null), [ask, setAsk] = useState<number | null>(null), wait = useRef(0), box = useRef<HTMLDivElement>(null), grab = useRef(false), last = useRef(0), shown = mine ?? m ?? start, known = mine !== null || m !== undefined, at = moonAt(shown, CX, CY, R), off = usual?.off ?? null;
  const write = async (v: number): Promise<void> => { setAsk(null); await save(saveDay(day, x => { const { bed: _b, wake: _w, ...rest } = x.sleep ?? {}; void _b; void _w; return { ...x, sleep: { ...rest, minutes: v } } as DayData; }), `Sleep: ${duration(v)}.`); setMine(null); };
  // Hours that come from bed and wake times are never replaced without a question.
  const timed = useRef(false); timed.current = Boolean(s?.bed && s.wake); const done = (v: number): void => { clearTimeout(wait.current); wait.current = 0; if (v === m) { setMine(null); return; } if (s?.bed && s.wake) setAsk(v); else void write(v); }, soon = (v: number): void => { last.current = v; setMine(v); clearTimeout(wait.current); wait.current = window.setTimeout(() => done(v), 900); }, latest = useRef(done); latest.current = done;
  // Leaving the page while a change by button or key still waits saves it too. (The parent gives each day a card of its own.)
  useEffect(() => () => { if (wait.current && !timed.current) latest.current(last.current); }, []);
  const from = (e: PointerEvent): number => { const b = box.current!.getBoundingClientRect(), k = b.width / 322; return hoursAt((e.clientX - b.left) / k - CX, (e.clientY - b.top) / k - CY); }, drop = (): void => { if (!grab.current) return; grab.current = false; done(last.current); };
  const key = (e: KeyboardEvent): void => { const v = ['ArrowRight', 'ArrowUp'].includes(e.key) ? nudge(shown, 1) : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? nudge(shown, -1) : e.key === 'PageUp' ? nudge(nudge(nudge(nudge(shown, 1), 1), 1), 1) : e.key === 'PageDown' ? nudge(nudge(nudge(nudge(shown, -1), -1), -1), -1) : e.key === 'Home' ? 0 : e.key === 'End' ? 720 : null; if (v === null) return; e.preventDefault(); soon(v); };
  const nights = Array.from({ length: 7 }, (_, i) => { const d = addDays(day, i - 6); return { d, v: d === day ? (mine ?? m) : dayOf(d).sleep?.minutes }; });
  return <><section class="moon" aria-label="Sleep"><div class="moon-h"><h2>Sleep</h2><span>{off === null || mine !== null ? '' : Math.abs(off) < 15 ? 'About your usual' : `${duration(Math.abs(off))} ${off < 0 ? 'less' : 'more'} than usual`}</span></div>
    <div class={`sky ${known ? '' : 'unset'}`} ref={box}><svg viewBox="0 0 322 200" aria-hidden="true">{SKY.map(([x, y, r, o]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="#FFF" opacity={o} />)}<path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke="#FFF" stroke-opacity={0.2} stroke-width={16} stroke-linecap="round" />{known && shown > 0 && <path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${at.x.toFixed(1)} ${at.y.toFixed(1)}`} fill="none" stroke="#C9B8F2" stroke-width={16} stroke-linecap="round" />}</svg>
      <div class="sky-n"><b>{known ? duration(shown) : 'Not logged'}</b><span>{s?.bed && s.wake && mine === null ? `${clockFull(s.bed)} to ${clockFull(s.wake)}` : 'Drag the moon'}</span></div>
      <div class="luna" role="slider" tabIndex={0} aria-label="Hours of sleep" aria-valuemin={0} aria-valuemax={720} aria-valuenow={shown} aria-valuetext={known ? sayHours(shown) : 'Not logged'} ref={e => { if (e) { e.style.left = `${(at.x / 322) * 100}%`; e.style.top = `${(at.y / 200) * 100}%`; } }} onKeyDown={key} onKeyUp={e => { if (e.key === 'Enter') done(shown); }}
        onPointerDown={e => { if (e.button) return; e.preventDefault(); (e.currentTarget as HTMLElement).focus({ preventScroll: true }); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); grab.current = true; last.current = shown; clearTimeout(wait.current); wait.current = 0; }} onPointerMove={e => { if (!grab.current) return; const v = from(e); if (v !== last.current || mine !== null) { last.current = v; setMine(v); } }} onPointerUp={drop} onPointerCancel={() => { grab.current = false; setMine(null); }}><svg viewBox="0 0 68 68" aria-hidden="true"><circle cx={34} cy={34} r={34} fill="#FFF" opacity={0.14} /><circle cx={34} cy={34} r={22} fill="#FBF3DC" /><circle cx={28} cy={29} r={5} fill="#E6DBBC" /><circle cx={41} cy={40} r={3.5} fill="#E6DBBC" /></svg></div></div>
    <div class="moon-b"><button type="button" onClick={() => soon(nudge(shown, -1))}><span aria-hidden="true">− </span><span class="vh">Less: </span>15 min</button><button type="button" onClick={() => soon(nudge(shown, 1))}><span aria-hidden="true">+ </span><span class="vh">More: </span>15 min</button></div>
    <ul class="nights" aria-label="Last seven nights">{nights.map(({ d, v }) => <li key={d} class={`${v === undefined ? 'no' : ''} ${d === day ? 'now' : ''}`}><i aria-hidden="true" ref={e => { e?.style.setProperty('height', v === undefined ? '' : `${Math.max(6, Math.round((Math.min(720, v) / 720) * 68))}px`); }} /><span aria-hidden="true">{d === today.value ? 'Today' : dayShort(d)}</span><span class="vh">{dateTitle(d)}: {v === undefined ? 'not logged' : sayHours(v)}</span></li>)}</ul></section>
    {ask !== null && <Sheet title="Replace the times?" onClose={() => { setAsk(null); setMine(null); }}><p>You went to bed at {clockFull(s!.bed!)} and woke up at {clockFull(s!.wake!)}. Only the hours can be kept with {duration(ask)}.</p><div class="actions foot"><Button onClick={() => { setAsk(null); setMine(null); }}>Keep the times</Button><Button kind="main" onClick={() => void write(ask)}>Use {duration(ask)}</Button></div></Sheet>}</>;
}

const openSteps = (day: string): void => openSheet(() => <StepsSheet day={day} />), openStepGoal = (): void => openSheet(() => <GoalSheet />);
function StepsSheet({ day }: { day: string }) {
  const was = dayOf(day).steps ?? null, [v, set] = useState<number | null>(was);
  return <Sheet title="Steps" onClose={closeSheet} dirty={v !== was} footer={<Button kind="main" onClick={() => void trySave(saveDay(day, d => { const o = { ...d }; if (v === null) delete o.steps; else o.steps = Math.round(v); return o; }), v === null ? 'Steps taken back.' : `${group(Math.round(v))} steps.`).then(e => { if (!e) closeSheet(); })}>Save</Button>}><NumberField label="Steps on this day" step={500} min={0} max={200000} value={v} onValue={set} /></Sheet>;
}
function GoalSheet() {
  const was = settings().prefs?.stepGoal ?? null, [v, set] = useState<number | null>(was);
  return <Sheet title="Step goal" onClose={closeSheet} dirty={v !== was} footer={<Button kind="main" onClick={() => void trySave(setPrefs(p => { const o = { ...p }; if (!v) delete o.stepGoal; else o.stepGoal = Math.round(v); return o; }), v ? `Step goal: ${group(Math.round(v))}.` : 'No step goal.').then(e => { if (!e) closeSheet(); })}>Save</Button>}><p class="muted">Your own number. Without one only what you walked is shown.</p><NumberField label="Steps a day" step={500} min={0} max={100000} value={v} onValue={set} /></Sheet>;
}
/** The ring, for Body and for home on a laptop. Without a goal there is no ring to fill. */
export function StepsRing({ day }: { day: string }) {
  const n = dayOf(day).steps, goal = settings().prefs?.stepGoal, left = goal && n !== undefined ? goal - n : null;
  return <section class="deep steps1" aria-label="Steps"><h2>Steps</h2>{goal ? <Ring share={(n ?? 0) / goal} size={138} w={14} colour="r-deep"><span class="mid"><b class={n === undefined ? 'none' : ''}>{n === undefined ? 'Not logged' : group(n)}</b><span>of {group(goal)}</span></span></Ring> : <p class="deep-big"><b class={n === undefined ? 'none' : ''}>{n === undefined ? 'Not logged' : group(n)}</b></p>}
    <span class="togo">{left === null ? '' : left > 0 ? `${group(left)} to go` : 'Goal reached'}</span><span class="deep-b"><button type="button" onClick={() => openSteps(day)}>{n === undefined ? 'Log steps' : 'Change'}<span class="vh">{n === undefined ? '' : ' the steps'}</span></button><button type="button" onClick={openStepGoal}>{goal ? 'Goal' : 'Set a goal'}<span class="vh">{goal ? ' for steps, change it' : ' for steps'}</span></button></span></section>;
}
export function StepsWeek({ day }: { day: string }) {
  const goal = settings().prefs?.stepGoal, all = Object.fromEntries(store.all('day').filter(x => x.data.steps !== undefined).map(x => [x.day!, x.data.steps!])), row = weekRow(all, day); if (!row || !row.days.some(d => d.value !== null)) return null;
  const top = Math.max(goal ?? 0, ...row.days.map(d => d.value ?? 0), 1), most = Math.max(...row.days.map(d => d.value ?? 0)), h = (v: number): string => `calc((100% - 24px) * ${Math.max(0.03, v / top).toFixed(4)})`;
  return <section class="card week7" aria-label="Steps, last 7 days"><div class="card-h"><h2>Steps, last 7 days</h2></div><p class="small muted">{row.average !== null ? `${group(Math.round(row.average))} a day up to yesterday.` : 'Not enough days yet for an average.'}{goal ? ' The line is your goal.' : ''}</p>
    <div class="bars">{goal && <span class="goal" aria-hidden="true" ref={e => { e?.style.setProperty('bottom', `calc(24px + (100% - 48px) * ${(goal / top).toFixed(4)})`); }} />}<ul>{row.days.map(d => <li key={d.day} class={`${d.value === null ? 'no' : ''} ${d.day === day ? 'now' : ''}`}><span class="col" aria-hidden="true"><span class="n">{d.value !== null && (d.value === most || d.day === day) ? group(d.value) : ''}</span><i ref={e => { e?.style.setProperty('height', d.value === null ? '' : h(d.value)); }} /></span><span class="d" aria-hidden="true">{d.day === today.value ? 'Today' : dayShort(d.day)}</span><span class="vh">{dateTitle(d.day)}: {d.value === null ? 'not logged' : `${group(d.value)} steps`}</span></li>)}</ul></div></section>;
}
export function MoodCard({ day }: { day: string }) {
  const v = dayOf(day).mood ?? null; return <section class="card" aria-label="How was today?"><div class="card-h"><h2>{day === today.value ? 'How was today?' : 'How was this day?'}</h2></div><Faces value={v} onValue={n => void save(saveDay(day, x => { const o = { ...x }; if (n === null) delete o.mood; else o.mood = n; return o; }), n === null ? 'Taken back.' : `Mood: ${MOODS[n - 1]!.toLowerCase()}.`)} /></section>;
}
