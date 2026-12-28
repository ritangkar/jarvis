// Draws the day strip. Tall bars are plans, thinner and lower ones what was logged, grey is still to come, one line is now.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FROM, nearest, place, sayStrip, TO, type Mark } from '../rules/strip';
import { clock } from '../rules/format';
import { fromMinutes } from '../rules/dates';
const HIGH = { plan: 94, pay: 66, eat: 46, water: 26 }, pc = (x: number): string => `${(x * 100).toFixed(2)}%`;
export function Strip({ list, now, size = '', fresh, hot = -1 }: { list: Mark[]; now: number | null; size?: '' | 'tiny' | 'tall'; fresh?: boolean; hot?: number }) {
  const thin = size === 'tiny' ? 1.6 : 3, busy = (m: number): boolean => list.some(x => x.kind === 'plan' && m >= x.at - 12 && m <= x.at + x.len + 8);
  return <svg class={`strip ${size} ${fresh ? 'fresh' : ''}`} aria-hidden="true">
    {size !== 'tiny' && Array.from({ length: 38 }, (_, i) => FROM + i * 30).filter(m => !busy(m)).map(m => <rect class="e" x={pc(place(m))} y="93%" width="2.5" height="7%" rx="1.2" />)}
    {list.map((m, n) => <rect key={`${m.kind}${m.at}${n}`} class={`${n === hot ? 'hot' : m.done ? 'i' : 'n'} ${m.appt ? 'ap' : ''}`} x={pc(place(m.at))} y={`${100 - HIGH[m.kind]}%`} width={m.kind === 'plan' ? pc(Math.max(size === 'tiny' ? 0.07 : 0.016, place(m.at + m.len) - place(m.at))) : thin} height={`${HIGH[m.kind]}%`} rx={size === 'tiny' ? 1 : m.kind === 'plan' ? 2.5 : 1.5} style={fresh ? { animationDelay: `${n * 14}ms` } : undefined} />)}
    {now !== null && now >= FROM && <rect class="g" x={pc(place(now))} y="0" width={thin} height="100%" rx="1.5" />}</svg>;
}
const HOURS: [number, string][] = [[6, '6 am'], [9, '9'], [12, 'Noon'], [15, '3'], [18, '6 pm'], [21, '9']];
/** The strip with its hours. A finger, the pointer or the arrow keys say what is there; a press or Enter opens it. On a phone it is wider than the screen and starts near now. */
export function DayStrip({ list, now, fresh, onOpen }: { list: Mark[]; now: number | null; fresh?: boolean; onOpen?: (m: Mark) => void }) {
  const [at, setAt] = useState(-1), box = useRef<HTMLDivElement>(null), roll = useRef<HTMLDivElement>(null), m = list[at];
  useLayoutEffect(() => { const r = roll.current; if (r && now !== null) r.scrollLeft = place(now) * r.scrollWidth - r.clientWidth * 0.42; }, []);
  const near = (e: PointerEvent | MouseEvent): number => { const r = box.current!.getBoundingClientRect(); return nearest(list, FROM + ((e.clientX - r.left) / r.width) * (TO - FROM)); }, find = (e: PointerEvent): void => setAt(near(e));
  const key = (e: KeyboardEvent): void => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (e.key === 'Escape') setAt(-1); if ((e.key === 'Enter' || e.key === ' ') && m && onOpen) { e.preventDefault(); onOpen(m); } if (!d || !list.length) return; e.preventDefault(); const n = Math.max(0, Math.min(list.length - 1, at < 0 ? (d > 0 ? 0 : list.length - 1) : at + d)); setAt(n); const r = roll.current; if (r) r.scrollLeft = place(list[n]!.at) * r.scrollWidth - r.clientWidth / 2; };
  const left = m ? Math.min(0.72, place(m.at)) : 0;
  return <div class="stripbox" ref={roll}><div class={`strip-in ${m && onOpen ? 'can' : ''}`} ref={box} role="group" tabIndex={0} aria-label={`${sayStrip(list)}${list.length ? '. Arrow keys move along it, Enter opens' : ''}`} onPointerMove={find} onPointerDown={find} onPointerLeave={() => setAt(-1)} onClick={e => { const n = near(e); if (n >= 0) onOpen?.(list[n]!); }} onKeyDown={key} onBlur={() => setAt(-1)}>
    <Strip list={list} now={now} fresh={fresh} hot={at} />
    <div class="hrs" aria-live="polite">{m ? <span class="said" style={{ left: pc(left) }}>{clock(fromMinutes(m.at))} {m.label}</span> : HOURS.map(([h, n]) => <span key={h} class="h" style={{ left: pc(place(h * 60)) }}>{n}</span>)}</div></div></div>;
}
