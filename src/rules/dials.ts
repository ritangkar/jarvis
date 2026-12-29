// The round and tall figures of 5.4.1: the ring of the month, the jug, and the moon on its arc.
export type MonthRing = { kind: 'left'; left: number; share: number } | { kind: 'over'; by: number } | { kind: 'spent' };
/** What is left of the income of this month. Without any income there is no share to show. */
export const monthRing = (s: { income: number; spending: number }): MonthRing => (s.income <= 0 ? { kind: 'spent' } : s.spending > s.income ? { kind: 'over', by: s.spending - s.income } : { kind: 'left', left: s.income - s.spending, share: Math.min(1, (s.income - s.spending) / s.income) });

export const JUG = 2500;
export interface JugState { capacity: number; share: number; /** Glasses still to go. null: no target, so nothing is asked for. */ more: number | null }
/** The jug holds the owner's target, or 2.5 L. Above it the jug stays full and the figure goes on. */
export function jugOf(ml: number, target: number | undefined, glass: number): JugState { const capacity = target && target > 0 ? target : JUG; return { capacity, share: Math.max(0, Math.min(1, ml / capacity)), more: target && target > 0 ? Math.max(0, Math.ceil((target - ml) / Math.max(1, glass))) : null }; }
/** The lines on the jug: long ones have a name. */
export function marks(capacity: number): { ml: number; share: number; long: boolean }[] {
  const step = capacity <= 1200 ? 250 : capacity <= 4000 ? 500 : 1000, out = []; for (let ml = step; ml < capacity * 0.97; ml += step) out.push({ ml, share: ml / capacity, long: ml % (step * 2) === 0 }); return out;
}

export const MOST_SLEEP = 720, STEP = 15;
/** From 0 to 12 hours, to the quarter. */
export const toQuarter = (m: number): number => Math.max(0, Math.min(MOST_SLEEP, Math.round(m / STEP) * STEP));
/** The next quarter up or down, so 7 h 10 becomes 7 h 15 or 7 h. */
export const nudge = (m: number, dir: 1 | -1): number => Math.max(0, Math.min(MOST_SLEEP, dir > 0 ? (Math.floor(m / STEP) + 1) * STEP : (Math.ceil(m / STEP) - 1) * STEP));
/** Where the moon stands, on a half circle with its middle at x, y. */
export const moonAt = (m: number, x: number, y: number, r: number): { x: number; y: number } => { const a = (Math.max(0, Math.min(MOST_SLEEP, m)) / MOST_SLEEP) * Math.PI; return { x: x - r * Math.cos(a), y: y - r * Math.sin(a) }; };
/** The hours for a finger at dx, dy from the middle. Below the ends the nearer end counts. */
export const hoursAt = (dx: number, dy: number): number => (dy >= 0 ? (dx < 0 ? 0 : MOST_SLEEP) : toQuarter((Math.atan2(-dy, -dx) / Math.PI) * MOST_SLEEP));
/** For a screen reader: "7 hours 10 minutes". */
export const sayHours = (m: number): string => { const h = Math.floor(m / 60), r = m % 60, n = (x: number, w: string): string => `${x} ${w}${x === 1 ? '' : 's'}`; return [h || !r ? n(h, 'hour') : '', r ? n(r, 'minute') : ''].filter(Boolean).join(' '); };
