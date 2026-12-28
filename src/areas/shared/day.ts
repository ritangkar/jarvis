// The one record per day, and changes to single parts of it. Two devices can change different parts at the same time.
import type { DayData } from '../../data/schema.gen';
import type { Done, Op } from '../../data/store';
import { store } from '../../app/boot';
export const dayId = (day: string): string => `day_${day}`;
export const dayOf = (day: string): DayData => { const r = store.find('day', dayId(day)); return r && r.deletedAt === null ? r.data : {}; };
export const editDay = (day: string, change: (d: DayData) => DayData): Op => ({ edit: dayId(day), type: 'day', day, change: change as (d: never) => unknown });
export const saveDay = (day: string, change: (d: DayData) => DayData): Promise<Done> => store.commit([editDay(day, change)]);
/** For FR-SYS-18: one mark on the first opening of a day. */
export async function markOpened(day: string): Promise<void> { await store.load(['day']); if (!dayOf(day).opened) await saveDay(day, d => ({ ...d, opened: true })); }
