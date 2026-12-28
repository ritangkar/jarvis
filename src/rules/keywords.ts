// Starting categories and the words that point to them (14-Rules, sections 4 and 5). Everything can be changed in the app.
import type { Cat, Entry } from './book';

type Row = [id: string, name: string, colour: string, icon: string, subs: [id: string, name: string, words: string][], words?: string];
const LIST: Row[] = [
  ['food', 'Food', 'orange', 'utensils', [['groceries', 'Groceries', 'grocery groceries sabzi vegetables veggies milk eggs bread rice atta dal fruit fruits curd paneer fish chicken oil sugar'], ['eating', 'Eating out', 'lunch dinner breakfast restaurant swiggy zomato biryani pizza burger dosa idli snacks snack canteen'], ['tea', 'Tea and coffee', 'tea chai coffee cafe']]],
  ['home', 'Home', 'blue', 'house', [['rent', 'Rent', 'rent'], ['electricity', 'Electricity', 'electricity electric'], ['water', 'Water', 'water tanker'], ['gas', 'Gas', 'gas cylinder lpg'], ['internet', 'Internet and phone', 'internet wifi broadband recharge mobile phone airtel jio'], ['repairs', 'Repairs', 'repair repairs plumber electrician carpenter'], ['help', 'Help', 'maid cook cleaner help driver']]],
  ['transport', 'Transport', 'teal', 'car', [['fuel', 'Fuel', 'petrol diesel fuel cng'], ['cab', 'Auto and cab', 'auto cab taxi uber ola rapido rickshaw'], ['public', 'Bus, train and metro', 'bus metro train local tram'], ['parking', 'Parking', 'parking toll fastag'], ['vehicle', 'Vehicle care', 'service puncture tyre']]],
  ['health', 'Health', 'rose', 'heart-pulse', [['medicines', 'Medicines', 'medicine medicines pharmacy tablet tablets'], ['doctor', 'Doctor', 'doctor dentist clinic hospital test lab'], ['fitness', 'Fitness', 'gym yoga fitness']]],
  ['shopping', 'Shopping', 'violet', 'shopping-bag', [['clothes', 'Clothes', 'clothes shirt shoes jeans saree dress'], ['electronics', 'Electronics', 'charger cable laptop headphones'], ['personal', 'Personal care', 'haircut salon shampoo soap']], 'amazon flipkart'],
  ['family', 'Family', 'amber', 'users', [['gifts', 'Gifts', 'gift gifts flowers'], ['support', 'Support', 'parents mum dad'], ['children', 'Children', 'school toys baby diapers']]],
  ['fun', 'Fun', 'green', 'ticket', [['films', 'Films and shows', 'movie movies film cinema show'], ['going', 'Going out', 'party outing'], ['hobbies', 'Hobbies', 'hobby paint book books'], ['subs', 'Subscriptions', 'netflix prime hotstar spotify subscription']]],
  ['travel', 'Travel', 'blue', 'plane', [['tickets', 'Tickets', 'flight flights ticket tickets'], ['stay', 'Stay', 'hotel stay room']]],
  ['learning', 'Learning', 'violet', 'graduation-cap', [], 'course class exam certification'], ['giving', 'Giving', 'rose', 'hand-heart', [], 'donation temple charity'], ['fees', 'Fees and interest', 'slate', 'percent', [], 'fee fees charge charges interest penalty'], ['other', 'Other', 'slate', 'tag', []],
];
export const catId = (short: string): string => `category_${short}`;
/** Fixed IDs, so two new devices never make the same category twice. They become records only when changed. */
export const FIRST_CATEGORIES: Cat[] = LIST.flatMap(([id, name, color, icon, subs, words], i): Cat[] => [{ id: catId(id), data: { name, color, icon, order: i * 10, ...(words ? { keywords: words.split(' ') } : {}) } }, ...subs.map(([s, n, w], k): Cat => ({ id: catId(`${id}_${s}`), data: { name: n, parent: catId(id), color, icon, order: k, keywords: w.split(' ') } }))]);
export const OTHER = catId('other'), FEES = catId('fees');

const wordsOf = (t: string): string[] => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
export interface Guess { category: string | null; account: string | null; why: 'before' | 'similar' | 'word' | 'none' }
/** Same words before, then most shared words (newest first), then the category's own words. Rules only. */
export function guess(note: string, history: Entry[], cats: Cat[]): Guess {
  const live = new Set(cats.filter(c => !c.data.archived).map(c => c.id)), want = wordsOf(note), exact = want.join(' '); if (!exact) return { category: null, account: null, why: 'none' };
  const old = history.filter(t => t.kind === 'expense' && t.note && t.category && live.has(t.category)).sort((a, b) => b.at - a.at);
  const same = old.find(t => wordsOf(t.note!).join(' ') === exact); if (same) return { category: same.category!, account: same.from ?? null, why: 'before' };
  let best: Entry | null = null, score = 0; for (const t of old) { const has = new Set(wordsOf(t.note!)), n = want.filter(w => w.length > 2 && has.has(w)).length; if (n > score) { best = t; score = n; } }
  if (best) return { category: best.category!, account: best.from ?? null, why: 'similar' };
  for (const w of want) { const c = cats.find(x => live.has(x.id) && x.data.keywords?.includes(w)) ?? cats.find(x => live.has(x.id) && wordsOf(x.data.name).length === 1 && wordsOf(x.data.name)[0] === w); if (c) return { category: c.id, account: null, why: 'word' }; }
  return { category: null, account: null, why: 'none' };
}
/** Tells the brain dump that a line such as "tea 20" is about money. */
export const isSpend = (note: string, history: Entry[], cats: Cat[]): boolean => guess(note, history, cats).category !== null;
