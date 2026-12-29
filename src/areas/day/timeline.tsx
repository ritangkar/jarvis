// Hour by hour, for one day or a week (FR-DAY-11). Drag with a pointer, or use the arrow keys.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { nowMs, today } from '../../app/boot';
import { addDays, localTime, minutes } from '../../rules/dates';
import { clock as clockOf, dateMid, dayName, dayShort, duration } from '../../rules/format';
import { itemsOn, placeBlocks, shiftTime, type PlanItem } from '../../rules/plan';
import { areaName } from '../shared/settings';
import { openEditor } from './editor';
import { move, planData } from './service';

const HOUR = 52, STEP = 15; let dragged: PlanItem | null = null;
/** Lets a row from the backlog, or an untimed task, be dropped on a time. */
export const dragProps = (i: PlanItem) => ({ draggable: true, onDragStart: (e: DragEvent) => { dragged = i; e.dataTransfer?.setData('text/plain', i.title); }, onDragEnd: () => { dragged = null; } });
export const dragging = (): boolean => dragged !== null;
export const takeDragged = (): PlanItem | null => { const i = dragged; dragged = null; return i; };
const itemKey = (i: PlanItem): string => i.id + (i.occ ?? '');
const hm = (min: number): string => shiftTime('00:00', Math.round(min / STEP) * STEP);

export function Timeline({ days }: { days: string[] }) {
  const data = planData(), t = today.value, box = useRef<HTMLDivElement>(null), grid = useRef<HTMLDivElement>(null), [ghost, setGhost] = useState<{ key: string; day: string; time: string } | null>(null), [say, setSay] = useState(''), press = useRef<{ x: number; y: number; dy: number; moved: boolean } | null>(null), clock = localTime(new Date(nowMs.value));
  useEffect(() => { const first = Math.min(...days.flatMap(d => itemsOn(d, data).filter(i => i.time).map(i => minutes(i.time!))), days.includes(t) ? minutes(clock) : 540, 540); if (box.current) box.current.scrollTop = Math.max(0, ((first - 45) / 60) * HOUR); }, [days.join()]);
  // A block that changes day is drawn in another column: keep the keyboard on it.
  const keep = useRef<string | null>(null); useLayoutEffect(() => { if (keep.current && document.activeElement?.getAttribute('data-k') !== keep.current && (document.activeElement === document.body || !document.activeElement)) grid.current?.querySelector<HTMLElement>(`[data-k="${keep.current}"]`)?.focus(); });
  const at = (x: number, y: number): { day: string; time: string } => { const r = grid.current!.getBoundingClientRect(), c = Math.max(0, Math.min(days.length - 1, Math.floor(((x - r.left) / r.width) * days.length))); return { day: days[c]!, time: hm(Math.max(0, Math.min(1425, ((y - r.top) / HOUR) * 60))) }; };
  const commit = async (i: PlanItem, to: { day: string; time: string }): Promise<void> => { setGhost(null); if (to.day === i.day && to.time === i.time) return; await move(i, { time: to.time, ...(to.day !== i.day ? { day: to.day } : {}) }, `${i.title}: ${to.day === t ? 'today' : dateMid(to.day)} at ${clockOf(to.time)}.`); };
  const onKey = (e: KeyboardEvent, i: PlanItem): void => {
    const cur = ghost?.key === itemKey(i) ? ghost : { key: itemKey(i), day: i.day!, time: i.time! }, by = { ArrowUp: -STEP, ArrowDown: STEP }[e.key], side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by || side) { e.preventDefault(); keep.current = itemKey(i); const next = { ...cur, time: by ? shiftTime(cur.time, by) : cur.time, day: side ? addDays(cur.day, side) : cur.day }; if (!days.includes(next.day)) { setSay('That day is not in this view. Press Enter to open it and choose a day.'); return; } setGhost(next); setSay(`${dayName(next.day)} at ${clockOf(next.time)}. Enter saves, Escape cancels.`); }
    else if (e.key === 'Escape' && ghost) { e.preventDefault(); setGhost(null); setSay('Not moved.'); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (ghost?.key === itemKey(i)) { setSay('Moved.'); void commit(i, ghost); } else openEditor(i); }
  };
  const drop = (e: DragEvent, untimed?: string): void => { e.preventDefault(); const i = dragged; dragged = null; if (!i) return; if (untimed) void move(i, { day: untimed, time: null }); else { const to = at(e.clientX, e.clientY); void move(i, to, `${i.title}: ${to.day === t ? 'today' : dateMid(to.day)} at ${clockOf(to.time)}.`); } };
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  return <div class={`tgrid ${days.length > 1 ? 'many' : ''}`}><p class="vh" id="tl-help">Arrow keys move a block by 15 minutes or a day. Enter saves or opens. Escape cancels.</p><div class="vh" role="status" aria-live="polite">{say}</div>
    <div class="tdays" style={cols}>{days.map(d => { const loose = itemsOn(d, data).filter(i => !i.time); return <div key={d} class={d === t ? 'is-today' : ''} onDragOver={e => { if (dragged) e.preventDefault(); }} onDrop={e => drop(e, d)}>{days.length > 1 && <a href={`#/calendar?v=day&d=${d}`} aria-label={dateMid(d)}>{dayShort(d)} <b>{+d.slice(8)}</b></a>}{loose.map(i => <button type="button" class={`loose ${i.done ? 'done' : ''}`} key={itemKey(i)} {...dragProps(i)} onClick={() => openEditor(i)}>{i.title}</button>)}</div>; })}</div>
    <div class="tscroll" ref={box} tabIndex={0} role="region" aria-label="Hours of the day"><div class="tinner" style={{ height: `${24 * HOUR}px` }}>{Array.from({ length: 24 }, (_, h) => <div class="hour" style={{ top: `${h * HOUR}px` }}>{h > 0 && <span>{clockOf(`${h}:00`)}</span>}</div>)}
      <div class="tcols" ref={grid} style={cols} onDragOver={e => { if (dragged) e.preventDefault(); }} onDrop={e => drop(e)}>{days.map(d => {
        const list = days.flatMap(x => itemsOn(x, data)).map(i => (ghost?.key === itemKey(i) ? { ...i, day: ghost.day, time: ghost.time, was: i } : { ...i, was: i })).filter(i => i.day === d);
        return <div key={d} role="group" aria-label={dateMid(d)}>{placeBlocks(list).map(b => { const i = b.item, held = ghost?.key === itemKey(i); return <button type="button" key={itemKey(i)} class={`block ${i.done ? 'done' : ''} ${held ? 'drag' : ''} ${i.kind === 'appointment' ? 'appt' : ''} ${b.height < 45 ? 'short' : ''}`} aria-describedby="tl-help"
          style={{ top: `${(b.top / 60) * HOUR}px`, height: `${(b.height / 60) * HOUR - 2}px`, left: `calc(${(b.col / b.cols) * 100}% + 2px)`, width: `calc(${100 / b.cols}% - 4px)` }}
          onKeyDown={e => onKey(e, i.was)} onBlur={() => { const g = ghost; if (g?.key === itemKey(i) && !press.current) setTimeout(() => { if (document.activeElement?.getAttribute('data-k') === g.key) return; keep.current = null; void commit(i.was, g); }, 30); else if (keep.current === itemKey(i)) setTimeout(() => { if (document.activeElement !== document.body && document.activeElement?.getAttribute('data-k') !== keep.current) keep.current = null; }, 30); }} data-k={itemKey(i)}
          onPointerDown={e => { if (e.button) return; press.current = { x: e.clientX, y: e.clientY, dy: e.clientY - e.currentTarget.getBoundingClientRect().top, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={e => { const p = press.current; if (!p) return; if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return; p.moved = true; setGhost({ key: itemKey(i), ...at(e.clientX, e.clientY - p.dy) }); }}
          onPointerUp={e => { const p = press.current; press.current = null; if (p?.moved) void commit(i.was, at(e.clientX, e.clientY - p.dy)); else openEditor(i.was); }} onPointerCancel={() => { press.current = null; setGhost(null); }}>
          <span>{i.title}</span><span class="vh">, {dayName(d)} </span><small class={b.height >= 45 ? '' : 'vh'}>{[clockOf(i.time!), i.duration ? duration(i.duration) : '', areaName(i.area) || i.place].filter(Boolean).join(', ')}</small><span class="vh">{i.kind === 'appointment' ? ', appointment' : ''}{i.done ? ', done' : ''}</span></button>; })}
          {d === t && <div class="nowline" style={{ top: `${(minutes(clock) / 60) * HOUR}px`, left: 0 }}><span class="vh">Now, {clock}</span></div>}</div>; })}</div></div></div></div>;
}
