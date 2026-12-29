// Foods, meals and workouts: reading and saving. Sums come from rules/body.ts.
import { signal } from '@preact/signals';
import type { RecType } from '../../data/schema.gen';
import type { MealItem, WorkoutItem } from '../../data/shapes';
import { randomId, type Done, type Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { addDays } from '../../rules/dates';
import { recipeServing, targetOn, total, type Done as Session, type Meal, type Values } from '../../rules/body';
import { FoodIndex, unpackFoods, type Food, type Packed } from '../../search/foods';
import { writeLocal } from '../../auth/local';
import { dayOf } from '../shared/day';
import { setSettings, settings } from '../shared/settings';

export const BODY_TYPES: RecType[] = ['day', 'mealDay', 'food', 'recipe', 'foodTarget', 'exercise', 'routine', 'session', 'measurement', 'medicine', 'settings'];
export const MEDICAL_TYPES: RecType[] = ['medicine', 'allergy', 'visit', 'testResult', 'reading', 'day', 'appointment', 'contact', 'emergency', 'note', 'goal', 'project', 'symptom', 'document', 'upkeep', 'moment', 'item', 'trip', 'settings'];

// ---------- foods ----------
let index: FoodIndex | null = null, loading: Promise<void> | null = null;
export const foodsReady = signal(false);
/** The starter list is a file of the app, kept offline; fetched when food is first opened. */
export function loadFoods(): Promise<void> { loading ??= fetch('/jarvis/foods.json').then(r => { if (!r.ok) throw new Error('foods'); return r.json(); }).then((p: Packed[]) => { index = new FoodIndex(unpackFoods(p)); foodsReady.value = true; }).catch(e => { loading = null; throw e; }); return loading; }
const own = (): Food[] => store.all('food').filter(f => !f.data.hidden).map(f => ({ id: f.id, name: f.data.name, aliases: f.data.aliases ?? [], per: f.data.per, nutrition: f.data.nutrition, servings: (f.data.servings ?? []).map(s => ({ label: s.label, amount: s.amount })), usual: Math.max(0, (f.data.servings ?? []).findIndex(s => s.id === f.data.defaultServing)), confidence: f.data.confidence ?? 'typed', bengali: false, own: 'mine' }));
export const recipeFood = (id: string): Food | undefined => { const r = store.find('recipe', id); if (!r) return undefined; const s = recipeServing(r.data.ingredients, r.data.servingsMade), n: Values = {}; for (const [k, t] of Object.entries(s)) if (!t.atLeast) n[k as 'kcal'] = t.sum; return { id, name: r.data.name, aliases: [], per: { amount: 1, unit: 'serving' }, nutrition: n, servings: [{ label: '1 serving', amount: 1 }], usual: 0, confidence: 'recipe', bengali: false, own: 'recipe' }; };
const recipes = (): Food[] => store.all('recipe').filter(r => !r.data.hidden).map(r => recipeFood(r.id)!);
/** A corrected copy stands in for its starter food. */
const replaced = (): Map<string, string> => new Map(store.all('food').filter(f => f.data.baseId).map(f => [f.data.baseId!, f.id]));
export function findFood(id: string | undefined): Food | undefined { if (!id) return undefined; return own().find(f => f.id === id) ?? recipeFood(id) ?? index?.get(id); }
export const favourites = (): string[] => settings().favouriteFoods ?? [];
export const toggleFavourite = (id: string): Promise<Done> => setSettings(s => { const f = s.favouriteFoods ?? []; return { ...s, favouriteFoods: f.includes(id) ? f.filter(x => x !== id) : [...f, id].slice(-200) }; });
/** Foods eaten in the last 60 days, newest first. */
export function recentFoods(): string[] { const from = addDays(today.value, -60), seen = new Map<string, number>(); for (const d of store.all('mealDay')) if (d.day! >= from) for (const i of Object.values(d.data.items ?? {})) if (i.foodId) seen.set(i.foodId, Math.max(seen.get(i.foodId) ?? 0, i.at)); return [...seen].sort((a, b) => b[1] - a[1]).map(([id]) => id); }
export function searchFoods(q: string): Food[] {
  const swap = replaced(), fav = favourites(), recent = recentFoods(), first = new Set([...fav, ...recent]);
  if (!q.trim()) { const ids = [...new Set([...recent.slice(0, 20), ...fav])].map(i => swap.get(i) ?? i); return [...new Set(ids)].map(findFood).filter((f): f is Food => f !== undefined).slice(0, 40); }
  const mine = new FoodIndex([...own(), ...recipes()]).search(q, first), rest = (index?.search(q, first) ?? []).filter(f => !swap.has(f.id)), all = [...mine, ...rest]; return [...all.filter(f => first.has(f.id)), ...all.filter(f => !first.has(f.id))].slice(0, 60);
}

// ---------- meals, water, targets ----------
export const mealId = (day: string): string => `meal_${day}`;
export const mealsOn = (day: string): Record<string, MealItem> => { const r = store.find('mealDay', mealId(day)); return r && r.deletedAt === null ? r.data.items ?? {} : {}; };
export const editMeals = (day: string, change: (i: Record<string, MealItem>) => Record<string, MealItem>): Op => ({ edit: mealId(day), type: 'mealDay', day, change: ((d: { items?: Record<string, MealItem> }) => ({ ...d, items: change({ ...d.items }) })) as never });
export const addMeal = (day: string, item: MealItem): Promise<Done> => store.commit([editMeals(day, m => ({ ...m, [`m${randomId(8)}`]: item }))]);
export const targets = (day: string) => targetOn(store.all('foodTarget'), day)?.data ?? null;
export const kcalOn = (day: string) => { const i = Object.values(mealsOn(day)); return i.length ? total(i, 'kcal') : null; };
export type { Meal };

// ---------- workouts ----------
export interface Exercise { id: string; name: string; aliases: string[]; kind: string; muscles?: string[]; unit?: string; how?: string }
let starters: Exercise[] = [], plans: { id: string; name: string; notes: string; items: WorkoutItem[] }[] = [], exLoad: Promise<void> | null = null;
export function loadExercises(): Promise<void> { exLoad ??= Promise.all([fetch('/jarvis/exercises.json'), fetch('/jarvis/plans.json')]).then(async ([a, b]) => { starters = await a.json(); plans = await b.json(); }).catch(e => { exLoad = null; throw e; }); return exLoad; }
export const exercises = (): Exercise[] => [...store.all('exercise').filter(e => !e.data.hidden).map(e => ({ id: e.id, name: e.data.name, aliases: e.data.aliases ?? [], kind: e.data.kind, muscles: e.data.muscles, unit: e.data.unit })), ...starters];
export const starterPlans = (): typeof plans => plans;
export const sessions = (): Session[] => store.all('session').map(s => ({ id: s.id, day: s.day!, at: s.data.startedAt ?? s.createdAt, items: s.data.items, routineId: s.data.routineId }));
export interface Running { routineId?: string; name: string; startedAt: number; day: string; items: WorkoutItem[]; /** When the rest between two sets ends, by the clock. */ rest?: { end: number } }
/** A workout that is going on. It lives on this device until it is finished, so closing the app loses nothing. */
export const running = signal<Running | null>(null);
export async function restoreRunning(): Promise<void> { running.value = await store.draft<Running>('workout') ?? null; }
export function setRunning(r: Running | null): void { running.value = r; writeLocal('workout', r ? true : null); void store.setDraft('workout', r ?? undefined); }

export const currentMeds = (day: string) => store.all('medicine').filter(m => (m.data.start ?? '') <= day && !(m.data.end !== undefined && m.data.end < day) && !m.data.paused).sort((a, b) => a.createdAt - b.createdAt);
export const medsTicked = (day: string): Record<string, boolean> => dayOf(day).meds ?? {};
