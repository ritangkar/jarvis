// Where each habit stands in the picture of home (5.4, 2.1): always the same place, a flower by day and a lamp on the water in the evening.
export interface Place { /** Of the picture, 390 by 330. */ x: number; y: number; /** Of a stem. */ h: number; k: number }
/** The first six are those of the approved picture. The other four stand between them, a little smaller. */
export const FLOWERS: Place[] = [[40, 268, 54, 1], [98, 284, 46, 1], [158, 276, 60, 1], [222, 286, 48, 1], [286, 274, 56, 1], [346, 282, 50, 1], [128, 262, 44, 0.72], [254, 262, 44, 0.72], [190, 262, 42, 0.72], [68, 256, 42, 0.72]].map(([x, y, h, k]) => ({ x: x!, y: y!, h: h!, k: k! }));
export const LAMPS: Place[] = [[62, 196, 0, 1], [136, 232, 0, 1], [206, 190, 0, 1], [262, 238, 0, 1], [318, 204, 0, 1], [352, 252, 0, 1], [30, 250, 0, 0.78], [190, 258, 0, 0.78], [96, 264, 0, 0.78], [374, 196, 0, 0.7]].map(([x, y, h, k]) => ({ x: x!, y: y!, h: h!, k: k! }));
export const PLACES = 10, KINDS = 6;
/** By the order in which the habits were made, so a new one, or one that is not due today, moves none of the others. After ten they share by turn. */
export const placeOfHabit = (all: { id: string; createdAt: number }[]): Map<string, number> => new Map([...all].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)).map((h, i) => [h.id, i % PLACES]));
export interface Spot { place: number; ids: string[]; /** A shared place opens when all of its habits are done. */ open: boolean }
export function spots(places: Map<string, number>, due: { id: string; done: boolean }[]): Spot[] {
  const m = new Map<number, { ids: string[]; open: boolean }>(); for (const h of due) { const p = places.get(h.id) ?? 0, s = m.get(p); if (s) { s.ids.push(h.id); s.open &&= h.done; } else m.set(p, { ids: [h.id], open: h.done }); }
  return [...m].sort((a, b) => a[0] - b[0]).map(([place, s]) => ({ place, ...s }));
}
