// Breathe, and the tree that grows with the habits (5.4.2).
import { useEffect, useRef, useState } from 'preact/hooks';
import { toast } from '../../design/ui';
import { Icon } from '../../design/icon';
import { store, sync, today } from '../../app/boot';
import { go, href, replace, route } from '../../app/router';
import { AreaPage } from '../../app/nav';
import { dateMonth, dateYear } from '../../rules/format';
import { drawTree } from '../../rules/blossom';
import { breathAt, CALM_HABIT, FULL, plant, sayClock, stageOf, treeState, water, waterings } from '../../rules/tree';
import type { TreeData } from '../../data/shapes';
import { habitsToday } from '../habits/cards';
import { mark } from '../habits/service';
import { save } from '../shared/data';
import { setPrefs } from '../shared/parts';
import { settings } from '../shared/settings';

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Moving things stop when they are out of sight. */
export function useSeen() { const ref = useRef<HTMLElement>(null), [seen, set] = useState(true); useEffect(() => { const e = ref.current; if (!e) return; const o = new IntersectionObserver(([x]) => set(x!.isIntersecting)); o.observe(e); return () => o.disconnect(); }, []); return [ref, seen] as const; }

// ---------- breathe ----------
const PETALS = Array.from({ length: 8 }, (_, i) => <circle key={i} cx={161} cy={74} r={46} fill={i % 2 ? '#9FD3C7' : '#B9BDE8'} opacity={0.36} transform={`rotate(${i * 45} 161 120)`} />);
/** The screen stays on while it runs, where the browser allows it. */
interface Lock { release(): Promise<void> }
function useAwake(on: boolean): void {
  useEffect(() => {
    if (!on) return; let lock: Lock | null = null, off = false; const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<Lock> } };
    const hold = (): void => { if (off || document.hidden) return; nav.wakeLock?.request('screen').then(l => { if (off) void l.release().catch(() => {}); else lock = l; }, () => { /* not allowed here: the screen may go dark */ }); }; hold(); document.addEventListener('visibilitychange', hold);
    return () => { off = true; document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => {}); };
  }, [on]);
}
export function Breathe({ begin }: { begin?: number }) {
  const day = today.value, [min, setMin] = useState(begin ?? 1), [from, setFrom] = useState<number | null>(null), [now, setNow] = useState(0), [done, setDone] = useState(false), all = min * 60, t = from === null ? 0 : Math.min(all, Math.floor((now - from) / 1000)), on = from !== null, phase = breathAt(t);
  const start = (m = min): void => { const n = Date.now(); setMin(m); setDone(false); setNow(n); setFrom(n); }, stop = (): void => { setFrom(null); setDone(false); }; useAwake(on);
  useEffect(() => { if (begin) { replace('mind/breathe'); start(begin); } }, []);
  // The time comes from the clock, so a slow phone does not make the minute longer.
  useEffect(() => { if (from === null) return; const i = setInterval(() => { const n = Date.now(); setNow(n); if (n - from >= all * 1000) { setFrom(null); setDone(true); } }, 200); return () => clearInterval(i); }, [from, all]);
  const habit = done ? habitsToday(day).find(x => !x.done && CALM_HABIT.test(x.h.data.name)) : undefined, word = done ? 'Well done' : !on ? 'Ready' : phase === 'in' ? 'Breathe in' : 'Breathe out';
  return <section class="breathe" aria-label="Breathe"><div class="moon-h"><h2>Breathe</h2><span role="timer" aria-label="Time left">{sayClock(done ? 0 : all - t)}</span></div>
    <div class="petals"><svg viewBox="0 0 322 240" aria-hidden="true"><g class={on ? phase : 'still'}>{PETALS}</g></svg><div role="status"><span>{word}</span></div></div>
    {habit && <div class="offer"><span>Tick "{habit.h.data.name}" for today?</span><button type="button" onClick={() => void mark(habit.h, day, true)}>Tick it</button></div>}
    <div class="mins" role="group" aria-label="How long">{[1, 3, 5, 10].map(m => <button type="button" key={m} aria-pressed={min === m} disabled={on} onClick={() => { setMin(m); setDone(false); }}>{m} min</button>)}</div>
    <button type="button" class="light" onClick={() => (on ? stop() : start())}>{on ? 'Stop' : done ? 'Once more' : 'Begin'}</button>
    <details class="howcalm"><summary>How this works</summary><p>In for 4 seconds, out for 6, with the flower. Breathe normally again if you feel dizzy. Nothing is saved.</p></details></section>;
}
/** For home: a press begins at once. */
export const BreatheCard = () => <section class="breathe small" aria-label="Breathe"><h2>Breathe</h2><svg viewBox="40 4 242 232" aria-hidden="true">{PETALS}</svg><button type="button" class="light" onClick={() => go('mind/breathe', { begin: '1' })}>Begin, 1 min</button></section>;

// ---------- the tree ----------
/** null until the settings of this account are here: a new device never starts a second tree. */
export function useTree(): { tree: TreeData | null; total: number } {
  const day = today.value, saved = settings().prefs?.tree, ready = Boolean(store.find('settings', 'settings') || sync?.lastDone.value); useEffect(() => { if (!saved && ready) void setPrefs(p => (p.tree ? p : { ...p, tree: { since: day, used: 0, grove: [] } })).catch(() => { /* the next opening tries again */ }); }, [Boolean(saved), ready]);
  return { tree: saved ?? null, total: saved ? waterings(store.all('day').map(d => ({ day: d.day!, habits: d.data.habits as Record<string, boolean> | undefined })), saved.since, day) : 0 };
}
const Ground = () => <><path d="M-60 284c100-34 330-38 442-4v40H-60z" fill="#5E9670" /><path d="M-60 294c140-22 320-20 442-4v30H-60z" fill="#4C8160" /></>;
function Drawing({ g, fall, box = '0 0 322 300' }: { g: number; fall?: boolean; box?: string }) {
  const t = drawTree(g); return <svg viewBox={box} aria-hidden="true"><circle cx={248} cy={56} r={26} fill="#F0CF8E" opacity={0.9} /><Ground />{g <= 0.03 && <><ellipse cx={161} cy={265} rx={26} ry={7} fill="#6B4A35" /><ellipse cx={161} cy={258} rx={7} ry={9} fill="#B9845A" transform="rotate(18 161 258)" /></>}<g fill="none" stroke="#8A6350" stroke-linecap="round" stroke-linejoin="round">{t.wood.map((w, i) => <path key={i} d={w.d} stroke-width={w.w} />)}</g>{t.leaves.map((l, i) => <path key={i} d={l.d} fill={l.c} />)}{fall && <g fill="#F2AFC0" class="falling">{[[110, 110], [170, 90], [220, 120], [140, 130], [250, 140], [90, 140]].map(([x, y], i) => <ellipse key={i} class={`f${i}`} cx={x} cy={y} rx={4} ry={2.6} />)}</g>}</svg>;
}
/** Grows softly from what was shown to what is there. */
function useGrowth(to: number, ms = 700): number { const [g, set] = useState(to), at = useRef(to), f = useRef(0); useEffect(() => { cancelAnimationFrame(f.current); if (calm() || at.current === to) { at.current = to; set(to); return; } const a = at.current, t0 = performance.now(), step = (t: number): void => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); at.current = a + (to - a) * k; set(at.current); if (k < 1) f.current = requestAnimationFrame(step); }; f.current = requestAnimationFrame(step); return () => cancelAnimationFrame(f.current); }, [to]); return g; }
const Drops = ({ n }: { n: number }) => (n > 0 ? <span class="drops" aria-hidden="true">{Array.from({ length: Math.min(5, n) }, (_, i) => <svg key={i} viewBox="0 0 24 24" width={18} height={18}><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#8CCBDC" /></svg>)}{n > 5 && <b>+{n - 5}</b>}</span> : null);
const sayWaiting = (n: number): string => (n ? `${n} ${n === 1 ? 'watering waits' : 'waterings wait'}` : 'Nothing to water with yet');
export function useWatering() {
  const { tree, total } = useTree(), s = tree ? treeState(tree, total) : { grown: 0, waiting: 0, full: false }, g = useGrowth(s.grown / FULL);
  const give = (): void => { if (!tree) return; if (s.full) { toast('In full blossom. Plant a new one when you like.'); return; } if (!s.waiting) { toast('Finish a habit to water it.'); return; } const n = Math.min(s.waiting, FULL - s.grown); void save(setPrefs(p => (p.tree ? { ...p, tree: water(p.tree, total) } : p)), n === 1 ? 'Watered once.' : `Watered ${n} times.`); };
  return { tree, s, g, give };
}
export function Tree() {
  const { tree, s, g, give } = useWatering(), [ref, seen] = useSeen(); if (!tree) return null;
  return <><section class="deep blossom" aria-label="Your tree" ref={ref as never}><div class="moon-h"><h2>Your tree</h2><span>{s.grown} of {FULL} habits</span></div><p>{stageOf(s.grown)}</p>
    <button type="button" class="treebtn" aria-label={`Water the tree. ${sayWaiting(s.waiting)}`} onClick={give}><Drawing g={g} fall={s.full && seen && !calm()} /><Drops n={s.waiting} /></button>
    <div class="tree-b">{s.full ? <button type="button" class="light" onClick={() => void save(setPrefs(p => (p.tree ? { ...p, tree: plant(p.tree, today.value) } : p)), 'Planted. The old one stands in your grove.')}>Plant a new one</button> : <button type="button" class="light" onClick={give}>Water it</button>}</div>
    <p class="treeline" role="status">{s.full && !s.waiting ? 'It keeps its blossom.' : s.waiting ? `${sayWaiting(s.waiting)}.` : 'Finish a habit to water it.'}</p></section>{tree.grove.length > 0 && <Grove tree={tree} />}</>;
}
function Grove({ tree }: { tree: TreeData }) { return <section class="card" aria-label="Your grove"><div class="card-h"><h2>Your grove</h2><span>{tree.grove.length} {tree.grove.length === 1 ? 'tree' : 'trees'}</span></div><ul class="grove">{tree.grove.map((x, i) => <Old key={`${x.from}${i}`} from={x.from} to={x.to} />)}</ul></section>; }
/** A press shows once how it grew. */
function Old({ from, to }: { from: string; to: string }) {
  const [g, set] = useState(1), f = useRef(0); useEffect(() => () => cancelAnimationFrame(f.current), []);
  const play = (): void => { cancelAnimationFrame(f.current); if (calm()) return; const t0 = performance.now(), step = (t: number): void => { const k = Math.min(1, Math.max(0, (t - t0) / 7000)); set(k); if (k < 1) f.current = requestAnimationFrame(step); }; f.current = requestAnimationFrame(step); };
  return <li><button type="button" onClick={play}><Drawing g={g} /><span>{dateMonth(from)} to {dateYear(to)}<span class="vh">. Show how this tree grew</span></span></button></li>;
}
export function TreeCard() {
  const { tree, s, g, give } = useWatering(), [ref, seen] = useSeen(); if (!tree) return null;
  return <section class="deep blossom small" aria-label="Your tree" ref={ref as never}><div class="moon-h"><h2>Your tree</h2><span>{s.grown} of {FULL}</span></div><button type="button" class="treebtn" aria-label={`Water the tree. ${sayWaiting(s.waiting)}`} onClick={give}><Drawing g={g} fall={s.full && seen && !calm()} box="22 34 278 266" /><Drops n={s.waiting} /></button><a href={href('mind/breathe')}>Open<span class="vh"> your tree</span><Icon name="chevron-right" small /></a></section>;
}
export function CalmPage() { const b = Number(route.value.query.get('begin')) || undefined; return <AreaPage at="mind/breathe" main=""><div class="cols two even calm"><Breathe begin={b} /><div class="stack"><Tree /></div></div></AreaPage>; }
