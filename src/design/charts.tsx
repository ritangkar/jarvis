// Charts (15-Design-System, section 5): a question, a sentence with the answer, gaps, a table, keyboard points. No smoothed curves, one axis.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Card, colourVar } from './ui';
import { Icon } from './icon';
import { dateMid, monthName } from '../rules/format';
import { lastDay } from '../rules/dates';

export interface Point { key: string; label: string; value: number | null; short?: string }
export interface Part { id: string; label: string; value: number; colour?: string }
type Fmt = (n: number) => string;

function useWidth(): [preact.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(320);
  useEffect(() => { const el = ref.current!; const read = (): void => set(Math.max(200, Math.round(el.clientWidth))); let f = 0; read();
    const o = new ResizeObserver(() => { cancelAnimationFrame(f); f = requestAnimationFrame(read); }); o.observe(el); return () => { cancelAnimationFrame(f); o.disconnect(); }; }, []);
  return [ref, w];
}
/** Three to five round steps that hold all values. */
export function ticks(min: number, max: number, zero: boolean): number[] {
  let lo = zero ? Math.min(0, min) : min, hi = zero ? Math.max(0, max) : max; if (hi === lo) { hi += Math.abs(hi) * 0.1 || 1; if (!zero) lo -= Math.abs(lo) * 0.1 || 1; }
  const raw = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw * 0.999)!;
  const a = Math.floor(lo / step + 1e-9), b = Math.ceil(hi / step - 1e-9); return Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * step).toPrecision(12));
}
export function ChartCard({ question, answer, head, rows, few, children, filters }: { question: string; answer: ComponentChildren; head: string[]; rows: string[][]; few?: string | false; children: ComponentChildren; filters?: ComponentChildren }) {
  const [table, set] = useState(false);
  return <Card title={question}>{filters}<div class="chart"><p>{few || answer}</p>{!few && <>
    {table ? <div class="scrollx" tabIndex={0} role="region" aria-label={`${question} Table`}><table class="data"><thead><tr>{head.map(h => <th scope="col">{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr>{r.map(c => <td>{c}</td>)}</tr>)}</tbody></table></div> : children}
    <div><button type="button" class="link" aria-pressed={table} onClick={() => set(!table)}>{table ? 'Show as chart' : 'Show as table'}</button></div></>}</div></Card>;
}

function useCursor(points: Point[], fmt: Fmt, what: string) {
  const [at, set] = useState<number | null>(null), last = points.length - 1, i = at === null ? null : Math.min(at, last), p = i === null ? null : points[i]!;
  const text = p ? `${p.label}: ${p.value === null ? 'no entry' : fmt(p.value)}` : `${points.length} points. Use the arrow keys.`;
  const near = (e: PointerEvent, x: (i: number) => number): void => { const b = (e.currentTarget as Element).getBoundingClientRect(), px = e.clientX - b.left; let best = 0; points.forEach((_, k) => { if (Math.abs(x(k) - px) < Math.abs(x(best) - px)) best = k; }); set(best); };
  const props = {
    tabindex: 0, role: 'slider' as const, 'aria-label': what, 'aria-valuemin': 1, 'aria-valuemax': points.length, 'aria-valuenow': (i ?? last) + 1, 'aria-valuetext': text,
    onFocus: () => { if (at === null) set(last); }, onBlur: () => set(null), onPointerLeave: () => set(null),
    onKeyDown: (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; const n = e.key === 'Home' ? 0 : e.key === 'End' ? last : d ? Math.max(0, Math.min(last, (i ?? last) + d)) : null; if (n !== null) { e.preventDefault(); set(n); } },
  };
  return { i, p, props, near, text };
}
const Tip = ({ x, y, w, text }: { x: number; y: number; w: number; text: string }) => <div class="tip" aria-hidden="true" ref={e => { if (!e) return; const half = e.offsetWidth / 2; e.style.left = `${Math.max(half, Math.min(w - half, x))}px`; e.style.top = `${Math.max(e.offsetHeight, y - 10)}px`; }}>{text}</div>;

interface XY { points: Point[]; fmt: Fmt; axis?: Fmt; what: string; colour?: string; target?: { value: number; label: string }; height?: number; /** From this point on it is worked out, not logged: the line is dashed and the chart says so. */ expectedFrom?: number }
const PAD = { t: 14, b: 26, l: 2 };
function frame(points: Point[], w: number, h: number, zero: boolean, axis: Fmt, target?: { value: number }) {
  const v = points.flatMap(p => (p.value === null ? [] : [p.value])).concat(target ? [target.value] : []), t = ticks(Math.min(...v), Math.max(...v), zero);
  const right = Math.min(w * 0.3, Math.max(...t.map(n => axis(n).length)) * 7.6 + 10), lo = t[0]!, hi = t[t.length - 1]!;
  return { t, plotW: w - PAD.l - right, y: (n: number) => PAD.t + (h - PAD.t - PAD.b) * (1 - (n - lo) / (hi - lo)) };
}
const Axis = ({ t, y, w, axis, plotW }: { t: number[]; y: Fmt2; w: number; axis: Fmt; plotW: number }) => <g aria-hidden="true">{t.map(n => <><line class="grid-l" x1={0} x2={plotW} y1={y(n)} y2={y(n)} /><text x={w} y={y(n) + 4} text-anchor="end">{axis(n)}</text></>)}</g>;
type Fmt2 = (n: number) => number;
function XLabels({ points, x, h, plotW }: { points: Point[]; x: Fmt2; h: number; plotW: number }) {
  const n = points.length, fit = Math.max(2, Math.floor(plotW / 62)), step = Math.max(1, Math.ceil(n / fit)); const shown = points.map((_, i) => i).filter(i => (n - 1 - i) % step === 0);
  return <g aria-hidden="true">{shown.map(i => { const t = points[i]!.short ?? points[i]!.label, half = t.length * 3.4; return <text x={Math.max(half, Math.min(plotW - half + 14, x(i)))} y={h - 6} text-anchor="middle">{t}</text>; })}</g>;
}
export function LineChart({ points, fmt, axis = fmt, what, colour = 'var(--accent)', target, height = 190, expectedFrom }: XY) {
  const [ref, w] = useWidth(), c = useCursor(points, fmt, what), h = height, f = useMemo(() => frame(points, w, h, false, axis, target), [points, w, target?.value]);
  const x = (i: number): number => PAD.l + 6 + (points.length < 2 ? (f.plotW - 12) / 2 : (i * (f.plotW - 12)) / (points.length - 1));
  const runs: number[][] = []; points.forEach((p, i) => { if (p.value === null) return; const l = runs[runs.length - 1]; if (l && l[l.length - 1] === i - 1) l.push(i); else runs.push([i]); });
  const last = runs[runs.length - 1]?.slice(-1)[0];
  const far = expectedFrom ?? points.length, draw = (r: number[], dash: boolean) => (r.length > 1 ? <path d={r.map((i, k) => `${k ? 'L' : 'M'}${x(i)} ${f.y(points[i]!.value!)}`).join('')} fill="none" stroke={colour} stroke-width={2} stroke-linejoin="round" stroke-linecap="round" stroke-dasharray={dash ? '1 6' : undefined} /> : null);
  return <div class="plot" ref={ref}><svg {...c.props} width={w} height={h} viewBox={`0 0 ${w} ${h}`} onPointerMove={e => c.near(e, x)} onPointerDown={e => c.near(e, x)}>
    <Axis t={f.t} y={f.y} w={w} axis={axis} plotW={f.plotW} />{target && <Target {...target} y={f.y(target.value)} w={f.plotW} />}
    {runs.map(r => <>{draw(r.filter(i => i <= far), false)}{draw(r.filter(i => i >= far), true)}</>)}
    {points.map((p, i) => (p.value !== null && (points.length <= 31 || i === last || runs.some(r => r.length === 1 && r[0] === i)) ? <circle cx={x(i)} cy={f.y(p.value)} r={i === last ? 4.5 : points.length <= 31 ? 3.5 : 2.5} fill={colour} stroke="var(--card)" stroke-width={2} /> : null))}
    <XLabels points={points} x={x} h={h} plotW={f.plotW} />
    {c.i !== null && <g aria-hidden="true"><line x1={x(c.i)} x2={x(c.i)} y1={PAD.t} y2={h - PAD.b} stroke="var(--control)" />{c.p!.value !== null && <circle cx={x(c.i)} cy={f.y(c.p!.value)} r={6} fill={colour} stroke="var(--card)" stroke-width={2} />}</g>}</svg>
    {c.i !== null && <Tip x={x(c.i)} y={c.p!.value === null ? h / 2 : f.y(c.p!.value)} w={w} text={c.text} />}{expectedFrom !== undefined && <p class="tiny muted expect"><i aria-hidden="true" />Expected, not logged</p>}</div>;
}
export function BarChart({ points, fmt, axis = fmt, what, colour = 'var(--accent)', target, height = 190 }: XY) {
  const [ref, w] = useWidth(), c = useCursor(points, fmt, what), h = height, f = useMemo(() => frame(points, w, h, true, axis, target), [points, w, target?.value]);
  const slot = f.plotW / points.length, bw = Math.max(2, Math.min(24, slot - 2)), x = (i: number): number => slot * (i + 0.5), y0 = f.y(0);
  const bar = (v: number, i: number): string => { const y = f.y(v), r = Math.min(4, bw / 2, Math.abs(y - y0)), l = x(i) - bw / 2, e = l + bw, s = v >= 0 ? 1 : -1; return `M${l} ${y0}V${y + s * r}Q${l} ${y} ${l + r} ${y}H${e - r}Q${e} ${y} ${e} ${y + s * r}V${y0}Z`; };
  return <div class="plot" ref={ref}><svg {...c.props} width={w} height={h} viewBox={`0 0 ${w} ${h}`} onPointerMove={e => c.near(e, x)} onPointerDown={e => c.near(e, x)}>
    <Axis t={f.t} y={f.y} w={w} axis={axis} plotW={f.plotW} />
    {points.map((p, i) => (p.value ? <path d={bar(p.value, i)} fill={colour} opacity={c.i === null || c.i === i ? 1 : 0.55} /> : null))}
    <line x1={0} x2={f.plotW} y1={y0} y2={y0} stroke="var(--control)" />{target && <Target {...target} y={f.y(target.value)} w={f.plotW} />}<XLabels points={points} x={x} h={h} plotW={f.plotW} />
    {c.i !== null && points[c.i]!.value === null && <circle cx={x(c.i)} cy={y0 - 6} r={4} fill="none" stroke="var(--control)" />}</svg>
    {c.i !== null && <Tip x={x(c.i)} y={c.p!.value === null ? y0 - 10 : Math.min(y0, f.y(c.p!.value))} w={w} text={c.text} />}</div>;
}
const Target = ({ y, w, label }: { y: number; w: number; label: string }) => <g aria-hidden="true"><line x1={0} x2={w} y1={y} y2={y} stroke="var(--ink)" stroke-width={1.5} stroke-dasharray="4 4" /><text class="v halo" x={2} y={y - 5}>{label}</text></g>;

const arc = (cx: number, cy: number, r: number, a: number, b: number, move = true): string => { const p = (t: number): string => `${cx + r * Math.sin(t)} ${cy - r * Math.cos(t)}`; return `${move ? 'M' : 'L'}${p(a)}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 1 : 0} ${p(b)}`; };
/** Parts of a whole. The list beside it carries names, figures and the filter; the ring alone is never needed. */
export function RingChart({ parts, fmt, total, under, picked, onPick, what }: { /** A word below the figure in the middle. */ under?: string; parts: Part[]; fmt: Fmt; total: string; picked?: string | null; onPick?: (id: string | null) => void; what: string }) {
  const sum = parts.reduce((s, p) => s + p.value, 0), S = 180, R = 74; let at = 0; const gap = parts.length > 1 ? 2.5 / R : 0;
  const list = parts.map(p => { const a = at, b = at += sum ? (p.value / sum) * 2 * Math.PI : 0; return { ...p, a: a + gap / 2, b: Math.max(a + gap / 2 + 0.01, b - gap / 2) }; });
  return <div class="ringy"><svg viewBox={`0 0 ${S} ${S}`} width={S} height={S} aria-hidden="true">{list.map(p => <path d={arc(S / 2, S / 2, R, p.a, Math.min(p.b, p.a + 6.27))} fill="none" stroke={colourVar(p.colour)} stroke-width={picked === p.id ? 24 : 18} opacity={picked && picked !== p.id ? 0.35 : 1} onClick={() => onPick?.(picked === p.id ? null : p.id)} />)}
    <text class="v" x={S / 2} y={S / 2 + (under ? 1 : 6)} text-anchor="middle" font-size={18}>{total}</text>{under && <text class="u" x={S / 2} y={S / 2 + 20} text-anchor="middle" font-size={13}>{under.length > 17 ? `${under.slice(0, 16).trimEnd()}…` : under}</text>}</svg>
    <div class="legend" role="group" aria-label={what}>{list.map(p => { const inner = <><i ref={e => { if (e) e.style.background = colourVar(p.colour); }} /><span>{p.label}</span><b>{fmt(p.value)}</b><span class="muted">{sum ? `${Math.round((p.value / sum) * 100)}%` : ''}</span></>; return onPick ? <button type="button" aria-pressed={picked === p.id} onClick={() => onPick(picked === p.id ? null : p.id)}>{inner}</button> : <div>{inner}</div>; })}</div></div>;
}
/** A year in dots: 12 rows of days, size and shade by value 1 to 5, a hollow ring for no entry. */
export function YearDots({ year, values, words, onDay, what, today }: { year: number; values: Record<string, number>; words: string[]; onDay: (day: string) => void; what: string; today: string }) {
  const [at, set] = useState(`${year}-01-01`), S = 24, L = 38, box = useRef<HTMLDivElement>(null);
  const day = (m: number, d: number): string => `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const move = (e: KeyboardEvent): void => { const [m, d] = [+at.slice(5, 7), +at.slice(8)], to = { ArrowRight: [m, d + 1], ArrowLeft: [m, d - 1], ArrowDown: [m + 1, d], ArrowUp: [m - 1, d] }[e.key] as [number, number] | undefined; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(at); return; } if (!to) return; e.preventDefault(); const mm = Math.max(1, Math.min(12, to[0])); set(day(mm, Math.max(1, Math.min(lastDay(year, mm), to[1])))); };
  const say = (d: string): string => `${dateMid(d)}: ${d > today ? 'not yet' : values[d] ? words[values[d]! - 1]! : 'no entry'}`;
  return <div class="scrollx" ref={box}><div class="plot dotsyear"><svg viewBox={`0 0 ${L + 31 * S} ${12 * S + 20}`} width={L + 31 * S} height={12 * S + 20} tabindex={0} role="application" aria-roledescription="calendar of dots" aria-label={`${what}. ${say(at)}. Arrow keys move, Enter opens the day.`} onKeyDown={move}>
    {Array.from({ length: 31 }, (_, i) => (i === 0 || (i + 1) % 5 === 0 ? <text x={L + i * S + S / 2} y={12} text-anchor="middle" aria-hidden="true">{i + 1}</text> : null))}
    {Array.from({ length: 12 }, (_, m) => <g><text x={0} y={20 + m * S + S / 2 + 4} aria-hidden="true">{monthName(day(m + 1, 1)).slice(0, 3)}</text>{Array.from({ length: lastDay(year, m + 1) }, (_, i) => { const d = day(m + 1, i + 1), v = values[d], cx = L + i * S + S / 2, cy = 20 + m * S + S / 2;
      return <g class="daydot" onClick={() => { set(d); onDay(d); }}><title>{say(d)}</title><rect x={cx - S / 2} y={cy - S / 2} width={S} height={S} fill="transparent" />{v ? <circle cx={cx} cy={cy} r={2.5 + v * 1.4} fill="var(--accent)" opacity={0.36 + v * 0.128} /> : <circle cx={cx} cy={cy} r={d > today ? 1.2 : 3.2} fill={d > today ? 'var(--line)' : 'none'} stroke={d > today ? 'none' : 'var(--control)'} />}{d === at && <rect class="cursor" x={cx - S / 2 + 1} y={cy - S / 2 + 1} width={S - 2} height={S - 2} rx={6} fill="none" stroke="var(--accent)" stroke-width={2} />}</g>; })}</g>)}
  </svg></div></div>;
}
export const DotsLegend = ({ words }: { words: string[] }) => <ul class="chips dotlegend" aria-label="What the dots mean"><li><svg width={18} height={18} aria-hidden="true"><circle cx={9} cy={9} r={3.2} fill="none" stroke="var(--control)" /></svg>No entry</li>{words.map((w, i) => <li><svg width={22} height={22} aria-hidden="true"><circle cx={11} cy={11} r={2.5 + (i + 1) * 1.4} fill="var(--accent)" opacity={0.36 + (i + 1) * 0.128} /></svg>{w}</li>)}</ul>;

/** One equal part per area; how far it fills is its figure. null is only an outline: nothing to work it out from. */
export function Wheel({ parts, what }: { parts: { id: string; label: string; value: number | null }[]; what: string }) {
  const S = 400, C = S / 2, R = 108, n = parts.length, step = (2 * Math.PI) / Math.max(1, n);
  return <svg class="wheel" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`${what}: ${parts.map(p => `${p.label} ${p.value === null ? 'no figure yet' : Math.round(p.value * 100) + '%'}`).join(', ')}`}>
    {[0.25, 0.5, 0.75, 1].map(k => <circle cx={C} cy={C} r={R * k} fill="none" class="grid-l" />)}
    {parts.map((p, i) => { const a = i * step + 0.015, b = (i + 1) * step - 0.015, r = R * Math.max(0.03, p.value ?? 1), mid = (a + b) / 2, tx = C + (R + 16) * Math.sin(mid), ty = C - (R + 16) * Math.cos(mid), side = Math.sin(mid); const wedge = n === 1 ? `M${C} ${C - r}A${r} ${r} 0 1 1 ${C - 0.01} ${C - r}Z` : `${arc(C, C, r, a, b)}L${C} ${C}Z`;
      return <><path d={wedge} fill={p.value === null ? 'none' : 'var(--accent)'} opacity={p.value === null ? 1 : 0.85} stroke={p.value === null ? 'var(--control)' : 'none'} stroke-dasharray="3 4" /><text x={tx} y={ty + 2} text-anchor={Math.abs(side) < 0.25 ? 'middle' : side > 0 ? 'start' : 'end'}>{p.label.length > 14 ? p.label.slice(0, 13) + '…' : p.label}</text><text class="v" x={tx} y={ty + 17} text-anchor={Math.abs(side) < 0.25 ? 'middle' : side > 0 ? 'start' : 'end'}>{p.value === null ? '–' : `${Math.round(p.value * 100)}%`}</text></>; })}</svg>;
}

export interface TreeNode { id: string; label: string; note?: string; href?: string; done?: boolean; kids?: TreeNode[] }
interface Placed { node: TreeNode; x: number; y: number; depth: number; parent?: Placed }
/** Pure layout, tested on its own: leaves get their own row, a parent sits in the middle of its children. */
export function layoutTree(roots: TreeNode[], open: ReadonlySet<string>, rowH = 74, colW = 250): { list: Placed[]; w: number; h: number } {
  const list: Placed[] = []; let row = 0;
  const put = (node: TreeNode, depth: number, parent?: Placed): Placed => { const me: Placed = { node, depth, x: depth * colW, y: 0, parent }; list.push(me); const kids = open.has(node.id) ? node.kids ?? [] : []; const k = kids.map(c => put(c, depth + 1, me)); me.y = k.length ? (k[0]!.y + k[k.length - 1]!.y) / 2 : row++ * rowH; return me; };
  roots.forEach(r => put(r, 0)); return { list, w: Math.max(1, ...list.map(p => p.x + colW - 30)), h: Math.max(rowH, row * rowH) };
}
/** Splits a label over two lines of 25 letters. The third value says that some of it did not fit. */
export function twoLines(t: string, n = 25): [string, string, boolean] {
  const l: string[] = ['']; for (const w of t.split(' ')) { const at = l.length - 1, next = l[at] ? `${l[at]} ${w}` : w; if (next.length <= n || !l[at]) l[at] = next; else l.push(w); }
  const fits = l.length <= 2 && l.every(x => x.length <= n); return [l[0]!.slice(0, n), fits ? l[1] ?? '' : `${(l[1] ?? l[0]!.slice(n)).slice(0, n - 1)}…`, !fits];
}
export function Tree({ roots, what }: { roots: TreeNode[]; what: string }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(roots.map(r => r.id))), [fit, setFit] = useState(false), { list, w, h } = layoutTree(roots, open), W = 218;
  const flip = (id: string): void => { const n = new Set(open); if (!n.delete(id)) n.add(id); setOpen(n); };
  return <div class="stack-s"><div><button type="button" class="chip" aria-pressed={fit} onClick={() => setFit(!fit)}>Fit</button></div><div class={fit ? '' : 'scrollx'} tabIndex={fit ? undefined : 0} role="region" aria-label={what}>
    <svg viewBox={`0 0 ${w} ${h}`} width={fit ? undefined : w} height={fit ? undefined : h} class={`tree ${fit ? 'fit' : ''}`}>
      {list.map(p => p.parent && <path d={`M${p.parent.x + W} ${p.parent.y + 32}C${p.parent.x + W + 18} ${p.parent.y + 32} ${p.x - 18} ${p.y + 32} ${p.x} ${p.y + 32}`} fill="none" stroke="var(--control)" />)}
      {list.map(p => { const kids = p.node.kids?.length ?? 0, [l1, l2, cut] = twoLines(p.node.label), ink = p.depth === 0 ? 'root' : 'v', act = (): void => { if (kids) flip(p.node.id); else if (p.node.href) location.hash = p.node.href.slice(1); }, top = l2 ? (p.node.note ? 20 : 28) : p.node.note ? 28 : 37;
        return <g class="tnode" role="button" tabindex={0} aria-expanded={kids ? open.has(p.node.id) : undefined} aria-label={cut ? p.node.label : undefined} transform={`translate(${p.x} ${p.y})`} onClick={act} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }}>
          <rect width={W} height={64} rx={14} fill={p.depth === 0 ? 'var(--btn)' : 'var(--sunk)'} /><text x={14} y={top} class={ink}>{l1} </text>{l2 && <text x={14} y={top + 17} class={ink}>{l2} </text>}{p.node.note && <text x={14} y={top + (l2 ? 34 : 18)} class={p.depth === 0 ? 'root' : ''}>{p.node.note}</text>}{kids > 0 && <text aria-hidden="true" x={W - 12} y={37} text-anchor="end" class={p.depth === 0 ? 'root' : ''}>{open.has(p.node.id) ? '−' : `+${kids}`}</text>}</g>; })}
    </svg></div></div>;
}
/** The same data for phones, keyboards and screen readers. */
export const Outline = ({ nodes }: { nodes: TreeNode[] }) => <ul class="outline">{nodes.map(n => <li>{n.kids?.length ? <details open={nodes.length < 8}><summary><span>{n.label}{n.note && <small>{n.note}</small>}</span></summary>{n.href && <a class="link" href={n.href}>Open</a>}<Outline nodes={n.kids} /></details> : n.href ? <a class="item" href={n.href}><span class="body">{n.label}{n.note && <small>{n.note}</small>}</span><Icon name="chevron-right" small /></a> : <span class="item"><span class="body">{n.label}{n.note && <small>{n.note}</small>}</span></span>}</li>)}</ul>;
