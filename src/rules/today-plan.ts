// Today's plan on home (5.3): what is past, the line of now, what is to come, then what has no time. At most six rows.
import { minutes } from './dates';
import { sameItem, type PlanItem } from './plan';

export interface TodayRows { past: PlanItem[]; coming: PlanItem[]; any: PlanItem[]; more: number }
/** Late, a priority of the day, or just ticked here: these are never the ones left out, even when that makes more than six. */
export function todayRows(items: PlanItem[], now: number, chosen: (i: PlanItem) => boolean, most = 6): TodayRows {
  const at = (i: PlanItem): number => (i.time ? minutes(i.time) : 1441), late = (i: PlanItem): boolean => i.kind !== 'appointment' && !i.done && Boolean(i.time) && at(i) < now;
  const list = [...items].map((i, n) => ({ i, n })).sort((a, b) => at(a.i) - at(b.i) || a.n - b.n).map(x => x.i), keep = (i: PlanItem): boolean => late(i) || chosen(i);
  const over = Math.max(0, list.length - most), out = [...list.filter(i => i.done && !keep(i)), ...list.filter(i => !i.done && !keep(i)).reverse()].slice(0, over), show = list.filter(i => !out.some(o => sameItem(o, i)));
  return { past: show.filter(i => i.time && at(i) < now), coming: show.filter(i => i.time && at(i) >= now), any: show.filter(i => !i.time), more: out.length };
}
