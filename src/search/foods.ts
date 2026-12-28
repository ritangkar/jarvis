// The food list and its search. Works offline: the file is part of the app.
import MiniSearch from 'minisearch';
import type { Nutrition, Per } from '../data/shapes';
export type Packed = [id: string, name: string, aliases: string, unit: string, kcal: number, protein: number | null, carbs: number | null, fat: number | null, fiber: number | null, estimate: 0 | 1, servings: [string, number][], usual: number, bengali: 0 | 1];
export interface Food { id: string; name: string; aliases: string[]; per: Per; nutrition: Partial<Nutrition>; servings: { label: string; amount: number }[]; usual: number; confidence: string; bengali: boolean; own: 'starter' | 'mine' | 'recipe'; favourite?: boolean }
export const unpackFoods = (p: Packed[]): Food[] => p.map(([id, name, a, unit, kcal, protein, carbs, fat, fiber, e, servings, usual, b]) => ({ id, name, aliases: a ? a.split('|') : [], per: { amount: 100, unit }, nutrition: Object.fromEntries(Object.entries({ kcal, protein, carbs, fat, fiber }).filter(([, v]) => v !== null)), servings: servings.map(([label, amount]) => ({ label, amount })), usual, confidence: e ? 'estimate' : 'typical', bengali: b === 1, own: 'starter' }));
export class FoodIndex {
  private ms = new MiniSearch<Food>({ fields: ['name', 'aliases'], extractField: (d, f) => (f === 'aliases' ? d.aliases.join(' ') : (d as unknown as Record<string, string>)[f]!), searchOptions: { prefix: t => t.length > 1, fuzzy: t => (t.length > 3 ? 0.25 : false), combineWith: 'AND', boost: { name: 2 }, weights: { fuzzy: 0.3, prefix: 0.7 } } });
  private by: Map<string, Food>;
  constructor(foods: Food[]) { this.by = new Map(foods.map(f => [f.id, f])); this.ms.addAll([...this.by.values()]); }
  get(id: string | undefined): Food | undefined { return id ? this.by.get(id) : undefined; }
  search(q: string, first: ReadonlySet<string> = new Set()): Food[] { const w = q.trim().toLowerCase(); if (!w) return [];
    // The whole word comes before words that only begin with it: "bhat" is rice, not bhatura.
    const same = (f: Food): number => (f.name.toLowerCase() === w || f.aliases.some(a => a.toLowerCase() === w) ? 0 : 1);
    return this.ms.search(w, { boostDocument: id => (first.has(String(id)) ? 3 : 1) }).slice(0, 60).map(r => this.by.get(String(r.id))!).map((f, i) => ({ f, i, k: same(f) })).sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.f); }
}
