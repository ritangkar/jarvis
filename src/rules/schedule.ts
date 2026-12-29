// Today's schedule (5.4, 2.7): what has a time, and the free time between. Free only means that nothing is in Jarvis then.
import { minutes } from './dates';
import type { PlanItem } from './plan';
export type Slot = { kind: 'item'; item: PlanItem } | { kind: 'free'; from: number; /** null: nothing after it today. */ to: number | null };
const LENGTH = 30, GAP = 30, endOf = (i: PlanItem): number => minutes(i.time!) + (i.duration ?? LENGTH);
/** evening: also what is free after the last one, and without what is over; a task that is still open stays. Free time that is over is left out, and one that is running counts from now. */
export function scheduleOf(items: PlanItem[], now: number, evening = false): Slot[] {
  const list = items.map((item, n) => ({ item, n })).filter(x => x.item.time && !(evening && endOf(x.item) <= now && (x.item.done || x.item.kind === 'appointment'))).sort((a, b) => minutes(a.item.time!) - minutes(b.item.time!) || a.n - b.n).map(x => x.item), out: Slot[] = []; let end: number | null = null;
  for (const item of list) {
    const at = minutes(item.time!); if (end !== null) { const from = Math.max(end, now); if (at - end >= GAP && at - from >= GAP) out.push({ kind: 'free', from, to: at }); }
    out.push({ kind: 'item', item }); end = Math.max(end ?? 0, endOf(item));
  }
  if (evening && end !== null) { const from = Math.max(end, now); if (1440 - from >= GAP) out.push({ kind: 'free', from, to: null }); }
  return out;
}
/** A time to begin with in a free gap: the next quarter of an hour. */
export const quarter = (minute: number): number => Math.min(1425, Math.ceil(minute / 15) * 15);
