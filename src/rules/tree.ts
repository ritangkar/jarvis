// The tree that grows with the habits (5.4.2). Only what was used and planted is saved; how many waterings there are is counted from the habit records, so every device agrees.
import type { TreeData } from '../data/shapes';
export const FULL = 60;
/** Every habit that was finished on a day from the first one on gives one watering. */
export const waterings = (days: { day: string; habits?: Record<string, boolean> }[], since: string, today: string): number => days.reduce((n, d) => n + (d.day >= since && d.day <= today ? Object.values(d.habits ?? {}).filter(Boolean).length : 0), 0);
export interface TreeState { /** Of the tree that stands now, 0 to 60. */ grown: number; waiting: number; full: boolean }
/** Growth never goes back: a habit that is undone only takes back a watering that was not used yet. */
export function treeState(t: TreeData, total: number): TreeState { const grown = Math.max(0, Math.min(FULL, t.used - FULL * t.grove.length)); return { grown, waiting: Math.max(0, total - t.used), full: grown === FULL }; }
/** Uses what waits, as far as this tree can take it. The rest is for the next one. */
export function water(t: TreeData, total: number): TreeData { const s = treeState(t, total), n = Math.min(s.waiting, FULL - s.grown); return n > 0 ? { ...t, used: t.used + n } : t; }
/** The finished tree goes to the grove with its dates, and a new seed stands in its place. */
export function plant(t: TreeData, today: string): TreeData { return treeState(t, t.used).full ? { ...t, grove: [...t.grove, { from: t.grove.at(-1)?.to ?? t.since, to: today }] } : t; }
const isTree = (t: unknown): t is TreeData => typeof t === 'object' && t !== null && typeof (t as TreeData).since === 'string' && Number.isInteger((t as TreeData).used) && Array.isArray((t as TreeData).grove);
/** Two devices: the higher number, never the sum, so nothing is counted twice and no tree shrinks. */
export function mergeTree(a: unknown, b: unknown): TreeData | undefined {
  if (!isTree(a)) return isTree(b) ? b : undefined; if (!isTree(b)) return a; const long = a.grove.length >= b.grove.length ? a.grove : b.grove;
  return { since: a.since < b.since ? a.since : b.since, used: Math.max(a.used, b.used, FULL * long.length), grove: long };
}
const STAGE: [number, string][] = [[0, 'A seed. Finish a habit to wake it.'], [1, 'A sprout.'], [8, 'A sapling.'], [18, 'A young tree.'], [30, 'In full leaf.'], [40, 'The first blossoms.'], [60, 'In full blossom.']];
export const stageOf = (grown: number): string => STAGE.filter(x => grown >= x[0]).at(-1)![1];
/** In for 4 seconds, out for 6. */
export const BREATH = 10, IN = 4;
export const breathAt = (second: number): 'in' | 'out' => (second % BREATH < IN ? 'in' : 'out');
export const sayClock = (left: number): string => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
export const CALM_HABIT = /meditat|breath|mindful|pranayam|calm/i;
