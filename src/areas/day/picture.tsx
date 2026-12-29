// The picture of home (5.4, 2.1): a flower for each habit by day, a lamp on the river in the evening. It opens or lights up when the habit is done.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { FLOWERS, KINDS, LAMPS, type Spot } from '../../rules/bloom';
import { Icon } from '../../design/icon';
import { setGlance } from '../../app/theme';
import { wide } from '../shared/wide';

/** Six flowers: two rows of petals, or six broad ones. */
const PETALS: { many: boolean; a: string; b: string }[] = [{ many: true, a: '#F2A32B', b: '#E07F1C' }, { many: false, a: '#D8452E', b: '#F6D58A' }, { many: false, a: '#B49ADF', b: '#F6D58A' }, { many: true, a: '#F6C338', b: '#E89A1E' }, { many: false, a: '#E37FA0', b: '#F6D58A' }, { many: true, a: '#EE8A2C', b: '#D96A1A' }];
export function Bloom({ kind }: { kind: number }) {
  const p = PETALS[kind % KINDS]!; return p.many ? <>{Array.from({ length: 14 }, (_, i) => <ellipse key={i} cy={-6.82} rx={4} ry={6.82} fill={p.a} transform={`rotate(${Math.round(i * 25.7)})`} />)}{Array.from({ length: 8 }, (_, i) => <ellipse key={`b${i}`} cy={-4} rx={3} ry={5} fill={p.b} transform={`rotate(${20 + i * 45})`} />)}<circle r={3} fill={p.a} /></>
    : <>{Array.from({ length: 6 }, (_, i) => <ellipse key={i} cy={-8.68} rx={6} ry={8.68} fill={p.a} transform={`rotate(${i * 60})`} />)}<circle r={4} fill={p.b} /></>;
}
const Flame = ({ y = 0 }: { y?: number }) => <g transform={`translate(0 ${y})`}><path d="M0-26c7 9 8 14 0 19-8-5-7-10 0-19z" fill="#FFB23E" /><path d="M0-19c3 5 4 8 0 11-4-3-3-6 0-11z" fill="#FFF1C4" /></g>;
const Bowl = () => <><path d="M-18-8c2 11 9 15 18 15s16-4 18-15c-10 4-26 4-36 0z" fill="#A6563A" /><path d="M-18-8c10 4 26 4 36 0-8-4-28-4-36 0z" fill="#6E3422" /></>;
/** The habit's own flower or lamp on its card. */
export const HabitMark = ({ kind, open, evening }: { kind: number; open: boolean; evening: boolean }) => <svg class={`hmark ${open ? 'open' : ''}`} viewBox="0 0 54 66" width={54} height={66} aria-hidden="true">{evening ? <g transform="translate(27 52)"><g class="glow"><circle cy={-14} r={26} fill="#FFC46B" opacity={0.24} /><Flame y={-3} /></g><Bowl /></g> : <><path d="M27 64C24 50 29 42 27 28" stroke="#4F8456" stroke-width={3.2} fill="none" stroke-linecap="round" /><path d="M27 48c10-2 14-8 15-13-9 0-15 4-15 13zM27 52c-10-2-14-8-15-13 9 0 15 4 15 13z" fill="#5F9A68" /><g transform="translate(27 26)"><g class="bud"><Bloom kind={kind} /></g></g></>}</svg>;

const L = -900, W = 2190;
function Day({ spots, spread }: { spots: Spot[]; spread: number }) {
  return <><rect x={L} y={-400} width={W} height={740} fill="url(#hp-sky)" /><circle cx={318} cy={146} r={40} fill="#F2B95A" opacity={0.25} /><circle cx={318} cy={146} r={22} fill="#F2B95A" />
    <path d="M-900 156C-700 120-520 176-330 150S-90 166 0 150c60-30 120-24 190-8s130-14 200-6c150 16 260-26 420 0s300 0 480-6v80H-900z" fill="#A9C3AE" /><path d="M-900 168c200-20 420 12 620-2S-70 180 0 164c70-16 120-10 200-4s130-10 190-4c160 14 300-14 460 0s300-6 440 0v50H-900z" fill="#7FA183" /><rect x={L} y={172} width={W} height={90} fill="#7DB0AE" />
    <path d="M30 190h50M130 202h40M230 188h60M320 206h40M70 216h40M-60 200h44M-180 188h60M-300 208h46M440 196h54M560 210h40M660 190h60M-430 194h50M790 204h44" stroke="#CFE5DF" stroke-width={2.5} stroke-linecap="round" />
    <path d="M-900 240c220 14 420-26 620-6S-80 258 0 236s150-10 210-4 120-12 180-4c160 20 300-20 460 4s300-4 440 0v108H-900z" fill="#5E8F5D" /><path d="M-900 270c260-24 640 6 900-8s240-12 390-2c260 14 600-24 900 4v76H-900z" fill="#47774B" />
    {spots.map(s => { const f = FLOWERS[s.place]!; return <g key={s.place} class={s.open ? 'open' : ''} data-place={s.place} transform={`translate(${195 + (f.x - 195) * spread} ${f.y}) scale(${f.k})`}><path d={`M0 0C${s.place % 2 ? -5 : 5} ${-f.h * 0.4} ${s.place % 2 ? 4 : -4} ${-f.h * 0.7} 0 ${-f.h}`} stroke="#3F6B46" stroke-width={3.5} fill="none" /><path d={`M0 ${-f.h * 0.35}c12-2 16-10 18-16-10 0-17 5-18 16zM0 ${-f.h * 0.25}c-12-2-16-10-18-16 10 0 17 5 18 16z`} fill="#4F8456" /><g transform={`translate(0 ${-f.h})`}><g class="bud"><Bloom kind={s.place} /></g></g></g>; })}</>;
}
function Evening({ spots, spread }: { spots: Spot[]; spread: number }) {
  return <><rect x={L} y={-400} width={W} height={580} fill="url(#hp-eve)" /><g fill="#FFF" opacity={0.7}>{[[210, 20], [250, 34], [292, 14], [318, 40], [180, 128], [226, 122], [262, 130], [372, 70], [378, 112], [140, 126], [-60, 60], [-140, 30], [-220, 84], [-320, 40], [450, 40], [520, 90], [610, 30], [700, 66], [800, 24], [-420, 70]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.2} />)}</g>
    <path d="M-900 150C-680 120-500 168-320 142S-80 166 0 146c60-26 120-20 190-8s130-14 200-4c160 18 300-22 460 4s300-4 440-6v60H-900z" fill="#2C2F55" /><g fill="#1D2142"><path d="M40 168v-26l12-14 12 14v26zM76 168v-16h30v16zM290 168v-30l16-20 16 20v30zM330 168v-18h34v18zM-140 168v-24l14-16 14 16v24zM-250 168v-16h34v16zM500 168v-28l14-18 14 18v28zM620 168v-16h32v16z" /></g><g fill="#FFC46B"><rect x={49} y={146} width={6} height={9} /><rect x={88} y={156} width={6} height={7} /><rect x={303} y={142} width={7} height={11} /><rect x={344} y={155} width={6} height={7} /><rect x={-129} y={148} width={6} height={9} /><rect x={511} y={144} width={6} height={10} /></g>
    <rect x={L} y={166} width={W} height={174} fill="url(#hp-wat)" /><path d="M20 184h40M110 206h34M170 252h46M240 180h40M40 262h50M300 272h40M-80 200h44M-200 230h50M-340 196h44M450 210h46M570 240h50M700 196h44" stroke="#7D79A8" stroke-width={2} stroke-linecap="round" opacity={0.6} />
    {spots.map(s => { const f = LAMPS[s.place]!; return <g key={s.place} class={s.open ? 'open' : ''} data-place={s.place} transform={`translate(${195 + (f.x - 195) * spread} ${f.y}) scale(${f.k})`}><g class="glow"><circle cy={-10} r={30} fill="#FFC46B" opacity={0.22} /><ellipse cy={26} rx={12} ry={20} fill="#FFC46B" opacity={0.2} /><Flame /></g><Bowl /></g>; })}</>;
}
export interface PictureProps { evening: boolean; spots: Spot[]; done: number; all: number; date: ComponentChildren; main: string; second?: string; actions: ComponentChildren }
const sayPicture = (p: PictureProps): string => (!p.all ? (p.evening ? 'A river in the evening' : 'A river by day') : p.evening ? `A river in the evening with ${p.done} of ${p.all} lamps lit` : `A river by day with ${p.done} of ${p.all} flowers in bloom`);
export function HomePicture(p: PictureProps) {
  const spread = wide.value ? 2.3 : 1;
  return <header class="scene hpic" data-time={p.evening ? 'night' : 'day'}><div class="scene-pic" role="img" aria-label={sayPicture(p)}><svg class="hp" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="hp-sky" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={172}><stop offset="0" stop-color="#BFDCE0" /><stop offset="1" stop-color="#F7E6C6" /></linearGradient><linearGradient id="hp-eve" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={170}><stop offset="0" stop-color="#1B2442" /><stop offset="1" stop-color="#5B4A78" /></linearGradient><linearGradient id="hp-wat" x1={0} y1={0} x2={0} y2={1}><stop offset="0" stop-color="#3F3F6B" /><stop offset="1" stop-color="#161F3A" /></linearGradient></defs>{p.evening ? <Evening spots={p.spots} spread={spread} /> : <Day spots={p.spots} spread={spread} />}</svg></div>
    <div class="scene-top"><div class="date">{p.date}</div><div class="acts">{p.actions}</div></div><h1 tabIndex={-1}>{p.main}{p.second && <> <span>{p.second}</span></>}</h1></header>;
}
/** A share as a ring, from the top. Nothing at all draws no round end. */
export function Ring({ share, size, w, colour, children }: { share: number | null; size: number; w: number; colour: string; children?: ComponentChildren }) {
  const r = 90 - w / 2 - 5, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, share ?? 0));
  return <span class="share"><svg width={size} height={size} viewBox="0 0 180 180" aria-hidden="true"><circle cx={90} cy={90} r={r} fill="none" class="share-t" stroke-width={w} />{v > 0 && <circle cx={90} cy={90} r={r} fill="none" class={colour} stroke-width={w} stroke-linecap="round" stroke-dasharray={`${Math.max(0.1, v * c)} ${c}`} transform="rotate(-90 90 90)" />}</svg>{children}</span>;
}
/** How many habits are done, and the switch between the two halves of the day. The clock decides again when the page is opened the next time. */
export function BloomBar({ evening, done, all, onLook }: { evening: boolean; done: number; all: number; onLook: (evening: boolean) => void }) {
  useEffect(() => () => setGlance(null), []); const pick = (e: boolean): void => { setGlance(e); onLook(e); };
  return <section class="bloombar" aria-label="Habits today"><Ring share={all ? done / all : 0} size={52} w={18} colour="r-lead"><svg class="share-in" viewBox="-30 -30 60 60" aria-hidden="true">{evening ? <g transform="translate(0 8)"><g class="glow on"><Flame /></g><Bowl /></g> : <g transform="scale(1.5)"><Bloom kind={0} /></g>}</svg></Ring>
    <span class="t"><b>{all ? `${done} of ${all}` : evening ? 'Evening' : 'Day'}</b><span>{all ? (evening ? 'lamps lit' : 'in bloom') : 'No habits today'}</span></span>
    <span class="look" role="group" aria-label="Look at">{([[false, 'Day', 'sunrise'], [true, 'Evening', 'moon']] as const).map(([v, n, i]) => <button type="button" key={n} aria-label={n} title={n} aria-pressed={evening === v} onClick={() => pick(v)}><Icon name={i} /></button>)}</span></section>;
}
/** Stays at the top of the phone once the picture has gone. The same words stand on the page, so it is not read out. */
export function TopBar({ date, done, all }: { date: string; done: number; all: number }) {
  const mark = useRef<HTMLSpanElement>(null), [on, setOn] = useState(false);
  useEffect(() => { const e = mark.current!; const o = new IntersectionObserver(([x]) => setOn(!x!.isIntersecting && x!.boundingClientRect.top < 0)); o.observe(e); return () => o.disconnect(); }, []);
  return <><span class="topmark" ref={mark} aria-hidden="true" />{on && <div class="topbar" aria-hidden="true"><span><b>Today</b><span>{date}</span></span>{all > 0 && <span class="tdone"><Ring share={done / all} size={32} w={26} colour="r-lead" />{done} of {all} done</span>}</div>}</>;
}
