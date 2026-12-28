// Makes public/foods.json, exercises.json and plans.json from the owner's health-tracker repository.
// Usage: node tools/foods.mjs <path to health-tracker/data>. Exercise calories and weekday ties are left out on purpose.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2]; if (!dir) { console.error('Give the path to health-tracker/data'); process.exit(1); }
const read = f => JSON.parse(readFileSync(join(dir, f), 'utf8')).items;
// [id, name, aliases, unit, kcal, protein, carbs, fat, fibre, estimate 0/1, servings [[label, amount]…], index of the usual serving, bengali 0/1]; values are per 100 g or ml
const foods = readdirSync(dir).filter(f => /^foods-.*\.json$/.test(f)).sort().flatMap(f => read(f).map(x => {
  const n = x.nutrition; if (n.per.amount !== 100) throw new Error(x.id); const v = k => (n[k] === undefined ? null : n[k]);
  return [x.id, x.name, x.aliases.join('|'), n.per.unit, v('kcal'), v('protein'), v('carbs'), v('fat'), v('fiber'), x.confidence === 'estimate' ? 1 : 0, x.servings.map(s => [s.label, s.baseAmount]), Math.max(0, x.servings.findIndex(s => s.id === x.defaultServingId)), f === 'foods-bengali.json' ? 1 : 0];
}));
const kind = e => (e.type === 'weighted' ? 'weight' : e.targetKind === 'seconds' || e.targetKind === 'minutes' ? 'timed' : 'bodyweight'), raw = read('exercises.json');
const exercises = raw.map(e => ({ id: e.id, name: e.name, aliases: e.aliases, kind: kind(e), muscles: e.muscleGroups, unit: e.targetKind === 'minutes' || e.targetKind === 'seconds' ? (e.perSide ? 'each side' : '') : e.unitLabel, how: e.instructions }));
const plans = read('plans.json').map(p => ({ id: p.id, name: p.name, notes: p.description, items: p.items.map(i => { const e = raw.find(x => x.id === i.exerciseId), set = i.targetKind === 'seconds' ? { seconds: i.target } : i.targetKind === 'minutes' ? { seconds: i.target * 60 } : { reps: i.target }; return { exerciseId: i.exerciseId, name: i.exerciseName, kind: kind(e), sets: i.targetKind === 'minutes' || i.targetKind === 'rounds' ? [set] : [set, { ...set }, { ...set }] }; }) }));
writeFileSync('public/foods.json', JSON.stringify(foods)); writeFileSync('public/exercises.json', JSON.stringify(exercises)); writeFileSync('public/plans.json', JSON.stringify(plans));
console.log(`${foods.length} foods (${foods.filter(f => f[12]).length} Bengali, ${foods.filter(f => f[9]).length} estimates), ${exercises.length} exercises, ${plans.length} plans`);
