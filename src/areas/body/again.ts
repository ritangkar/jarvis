// A whole meal again, with the numbers it had then (ADD-01).
import { randomId, type Done } from '../../data/store';
import { store } from '../../app/boot';
import { plural } from '../../rules/format';
import type { UsualMeal } from '../../rules/often';
import { save } from '../shared/data';
import { MEALS } from '../../rules/body';
import { editMeals } from './service';
export const logAgain = (u: UsualMeal, meal: string, day: string): Promise<Done | null> => save(store.commit([editMeals(day, m => ({ ...m, ...Object.fromEntries(u.items.map((i, n) => [`m${randomId(8)}`, { ...i, meal: meal as typeof i.meal, at: Date.now() + n }])) }))]), `${plural(u.items.length, 'food')} added to ${MEALS.find(x => x[0] === meal)![1].toLowerCase()}.`);
