import type { SettingsData } from '../../data/schema.gen';
import type { Area } from '../../data/shapes';
import type { Done } from '../../data/store';
import { store } from '../../app/boot';
import { randomId } from '../../data/store';

export const settings = (): SettingsData => store.find('settings', 'settings')?.data ?? {};
export const setSettings = (change: (s: SettingsData) => SettingsData): Promise<Done> => store.commit([{ edit: 'settings', type: 'settings', change: change as (d: never) => unknown }]);
/** The life areas everyone starts with (D-105). Their IDs never change, so renaming one keeps its goals and habits. */
export const FIRST_AREAS: Area[] = ['Health', 'Money', 'Work', 'Mind', 'Relationships'].map((name, order) => ({ id: name.toLowerCase(), name, order }));
export const allAreas = (): Area[] => settings().areas ?? FIRST_AREAS;
export const areas = (): Area[] => allAreas().filter(a => !a.archived).sort((a, b) => a.order - b.order);
export const areaName = (id: string | undefined): string => allAreas().find(a => a.id === id)?.name ?? '';
export const newArea = (name: string, order: number): Area => ({ id: `area_${randomId(8)}`, name, order });
