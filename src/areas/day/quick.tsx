// The quick-log buttons and keys (FR-DAY-12).
import { quick } from '../../app/shell';
import { today } from '../../app/boot';
import { go } from '../../app/router';
import { store } from '../../app/boot';
import { randomId, type Done } from '../../data/store';
import { litres } from '../../rules/format';
import { localTime, minutes } from '../../rules/dates';
import { waterKey, waterMinute } from '../../rules/strip';
import { dayOf, saveDay } from '../shared/day';
import { save } from '../shared/data';
import { settings } from '../shared/settings';
import { openEditor } from './editor';
import { waterOn } from './service';
import { openAdd } from '../money/forms';
import { MONEY_TYPES } from '../money/service';
import { openMeal } from '../body/food';

/** One tap, one glass. Each tap has its own key, so two devices add up. */
export async function addWater(day = today.value): Promise<Done | null> {
  await store.load(['day', 'settings']); const ml = settings().glassMl ?? 250;
  return save(saveDay(day, d => ({ ...d, water: { ...d.water, [waterKey(minutes(localTime(new Date())), randomId(8))]: ml } })), () => `Water added. ${litres(waterOn(day) ?? ml)} ${day === today.value ? 'today' : 'that day'}.`);
}
/** The last glass of a day, taken away again. */
export async function takeWater(day: string): Promise<Done | null> {
  const w = dayOf(day).water ?? {}, last = Object.keys(w).sort((a, b) => (waterMinute(a) ?? -1) - (waterMinute(b) ?? -1)).pop(); if (!last) return null;
  return save(saveDay(day, d => ({ ...d, water: Object.fromEntries(Object.entries(d.water ?? {}).filter(([k]) => k !== last)) })), `${litres(w[last]!)} taken away.`);
}
export function setUpQuick(): void {
  quick.value = [
    { key: 'W', label: 'Water', icon: 'droplet', run: () => void addWater() }, { key: 'E', label: 'Expense', icon: 'receipt-indian-rupee', run: () => void store.load(MONEY_TYPES).then(() => openAdd()) }, { key: 'M', label: 'Meal', icon: 'utensils', run: () => void store.load(['mealDay', 'food', 'recipe', 'settings', 'foodTarget', 'day']).then(() => openMeal()) }, { key: 'N', label: 'Task', icon: 'plus', run: () => void store.load(['settings', 'task', 'taskSeries', 'day']).then(() => openEditor(null, { date: today.value })) },
    { key: 'B', label: 'Brain dump', icon: 'list-checks', shown: false, run: () => go('dump') },
  ];
}
