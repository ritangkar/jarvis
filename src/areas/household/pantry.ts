// Amounts in the pantry: used, bought, put back from a list.
import type { StockData } from '../../data/schema.gen';
import type { ListItem } from '../../data/shapes';
import { randomId, type Op } from '../../data/store';
import { store, today } from '../../app/boot';

export const change = (id: string, by: number, note = false): Op => ({ edit: id, change: ((d: StockData) => { const qty = Math.max(0, Math.round((d.qty + by) * 1000) / 1000); return { ...d, qty, ...(by < 0 && note ? { uses: Object.fromEntries([...Object.entries(d.uses ?? {}).slice(-80), [`${today.value}_${randomId(4)}`, Math.round((d.qty - qty) * 1000) / 1000]]) } : {}) }; }) as never });
/** Bought things go back into the pantry: ticked rows of a list that have the same name. */
export function restockOps(items: Record<string, ListItem>): Op[] { return Object.values(items).filter(i => i.done).flatMap(i => { const s = store.all('stock').find(x => x.data.name.toLowerCase() === i.text.toLowerCase()), n = parseFloat(i.qty ?? '1'); return s ? [change(s.id, Number.isFinite(n) && n > 0 ? n : 1)] : []; }); }
