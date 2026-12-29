// The home screen: which scene, what is usual, the last seven days, what changed, and the line about bills. No screen code here.
import type { MealItem } from '../data/shapes';
import { addDays, diffDays, weekStart } from './dates';
import { dateMonth, dayName, duration, group, litres, plural, rupees, wholeRupees } from './format';

// ---------- the scene ----------
export type SceneTime = 'morning' | 'day' | 'evening' | 'night';
/** By the minute of the day. The dark theme knows only the two scenes with light text. */
export function sceneAt(minute: number, dark = false): SceneTime {
  const s: SceneTime = minute >= 240 && minute < 660 ? 'morning' : minute >= 660 && minute < 1020 ? 'day' : minute >= 1020 && minute < 1260 ? 'evening' : 'night';
  return dark && s !== 'night' ? 'evening' : s;
}
/** Where the boat is, 0 at the left bank at 06:00 and 1 at the right at 22:00. After midnight it lies at the right until the morning scene begins. */
export const boatAt = (minute: number): number => (minute < 240 ? 1 : Math.min(1, Math.max(0, (minute - 360) / 960)));
/** From 18:00 the page closes the day, until 04:00. */
export const isEvening = (minute: number): boolean => minute >= 1080 || minute < 240;

// ---------- the usual meal ----------
/** When a meal may be offered. The same borders the app uses to guess which meal is being logged. */
export const MEAL_FROM: [string, number][] = [['breakfast', 240], ['lunch', 690], ['snacks', 960], ['dinner', 1140]];
/** The meal whose time it is, or none before 04:00. */
export const mealNow = (minute: number): string | null => [...MEAL_FROM].reverse().find(([, from]) => minute >= from)?.[0] ?? null;
const word = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, ' ');
export interface Usual { items: MealItem[]; times: number }
/** The same foods at this meal at least three times in the last 28 days. The most frequent wins, then the newest; the portions are the last ones. */
export function usualMeal(days: { day: string; items: Record<string, MealItem> }[], meal: string, today: string): Usual | null {
  const from = addDays(today, -28), sets = new Map<string, Usual & { last: string }>(); if (days.some(d => d.day === today && Object.values(d.items).some(i => i.meal === meal))) return null;
  for (const d of [...days].sort((a, b) => a.day.localeCompare(b.day))) {
    if (d.day < from || d.day >= today) continue; const items = Object.values(d.items).filter(i => i.meal === meal).sort((a, b) => a.at - b.at); if (!items.length) continue;
    const k = [...new Set(items.map(i => word(i.name)))].sort().join('|'); sets.set(k, { items, times: (sets.get(k)?.times ?? 0) + 1, last: d.day });
  }
  const best = [...sets.values()].filter(s => s.times >= 3).sort((a, b) => b.times - a.times || b.last.localeCompare(a.last))[0]; return best ? { items: best.items, times: best.times } : null;
}
/** "Rice, dal, fish", and how many more there are. */
export function foodNames(items: { name: string }[]): string { const l = [...new Set(items.map(i => i.name.trim()))].map((n, k) => (k ? n.charAt(0).toLowerCase() + n.slice(1) : n.charAt(0).toUpperCase() + n.slice(1))); return l.length > 4 ? `${l.slice(0, 3).join(', ')} and ${l.length - 3} more` : l.join(', '); }

// ---------- the last seven days ----------
export type ByDay = Record<string, number>;
export interface WeekRow { days: { day: string; value: number | null }[]; average: number | null; logged: number }
/** Seven bars, today last. The average leaves today out, because it is not over; a night is, so sleep counts it. Days without a log are left out, never 0. */
export function weekRow(all: ByDay, today: string, withToday = false): WeekRow | null {
  if (!Object.keys(all).some(d => d <= today)) return null; const days = Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); return { day, value: all[day] ?? null }; }), used = days.filter(d => d.value !== null && (withToday || d.day !== today)).map(d => d.value!);
  return { days, average: used.length >= 3 ? used.reduce((a, b) => a + b, 0) / used.length : null, logged: used.length };
}

// ---------- what changed this week ----------
export interface WeekLogs { spent: { day: string; category: string; amount: number }[]; sleep: ByDay; water: ByDay; food: ByDay; workouts: string[] }
/** Two spans of the same weekdays. On a Monday nothing of this week is over, so the two finished weeks are compared. */
export function spans(today: string): { now: [string, string]; was: [string, string]; done: boolean } {
  const mon = weekStart(today), done = mon === today, a = done ? addDays(mon, -7) : mon, b = addDays(today, -1); return { now: [a, b], was: [addDays(a, -7), addDays(b, -7)], done };
}
/** At most three plain facts, and never whether they are good or bad. */
export function weekFacts(l: WeekLogs, today: string, name: (category: string) => string): string[] {
  const { now, was, done } = spans(today), inside = (d: string, [a, b]: [string, string]): boolean => d >= a && d <= b, on = done ? ' on the week before' : ' on last week', out: string[] = [], more: string[] = [];
  const mean = (m: ByDay, s: [string, string]): number | null => { const v = Object.entries(m).filter(([d]) => inside(d, s)).map(([, x]) => x); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const part = (a: number, b: number): number => (b ? Math.abs(a - b) / b : 1);
  const mine = (s: [string, string]) => l.spent.filter(x => inside(x.day, s)), A = mine(now), B = mine(was), days = (x: typeof A): number => new Set(x.map(e => e.day)).size;
  if (days(A) >= 3 && days(B) >= 3) {
    const sum = (x: typeof A, c: string): number => x.filter(e => e.category === c).reduce((n, e) => n + e.amount, 0);
    [...new Set([...A, ...B].map(e => e.category))].map(c => ({ c, a: sum(A, c), b: sum(B, c) })).filter(x => Math.abs(x.a - x.b) >= 20000 && part(x.a, x.b) >= 0.2).sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b))
      .forEach((x, i) => { const s = `${name(x.c)} ${done ? 'was' : 'is'} ${wholeRupees(x.a)}, ${x.a > x.b ? 'up' : 'down'} ${wholeRupees(Math.abs(x.a - x.b))}${on}.`; (i ? more : out).push(s); });
  }
  const s = mean(l.sleep, now), t = mean(l.sleep, was); if (s !== null && t !== null && Math.abs(s - t) >= 20) out.push(`You slept ${duration(Math.round(Math.abs(s - t)))} ${s > t ? 'longer' : 'less'} a night.`);
  const w = mean(l.water, now), v = mean(l.water, was); if (w !== null && v !== null && part(w, v) >= 0.15) out.push(`Water ${done ? 'was' : 'is'} ${litres(Math.round(w))} a day, ${w > v ? 'up' : 'down'} from ${litres(Math.round(v))}.`);
  const n = l.workouts.filter(d => inside(d, now)), m = l.workouts.filter(d => inside(d, was)); if (new Set(n).size >= 3 && new Set(m).size >= 3 && part(n.length, m.length) >= 0.15) out.push(`${plural(n.length, 'workout')}, ${Math.abs(n.length - m.length)} ${n.length > m.length ? 'more' : 'fewer'} than ${done ? 'the week before' : 'by this day last week'}.`);
  const f = mean(l.food, now), g = mean(l.food, was); if (f !== null && g !== null && part(f, g) >= 0.15) out.push(`Food ${done ? 'was' : 'is'} ${group(Math.round(f))} kcal a day, ${f > g ? 'up' : 'down'} from ${group(Math.round(g))}.`);
  return [...out, ...more].slice(0, 3);
}

// ---------- bills ----------
export interface DueLine { due: string; amount: number; name: string; kind: 'bill' | 'loan' }
/** "tomorrow", "Friday", "5 January". */
export const dueWord = (due: string, today: string): string => { const n = diffDays(today, due); return n === 1 ? 'tomorrow' : n < 7 ? dayName(due) : dateMonth(due); };
/** What is late or due today asks for its own rows; what is still to come is one line. */
export function billLine<T extends DueLine>(list: T[], today: string): { now: T[]; soon: T[]; text: string; amount: string } {
  const now = list.filter(d => d.due <= today), soon = list.filter(d => d.due > today).sort((a, b) => a.due.localeCompare(b.due)); if (!soon.length) return { now, soon, text: '', amount: '' };
  const last = soon[soon.length - 1]!.due, one = soon[0]!.due === last, what = soon.length === 1 ? soon[0]!.name : plural(soon.length, soon.every(d => d.kind === 'loan') ? 'payment' : 'bill');
  return { now, soon, text: `${what} due ${one || last === addDays(today, 1) ? '' : 'by '}${dueWord(last, today)}`, amount: rupees(soon.reduce((n, d) => n + d.amount, 0)) };
}

// ---------- the owner's order ----------
/** The movable parts, in their first order. What the owner uses all day stands above them, always in the same order. The evening leaves one out and adds two. */
export const HOME_PARTS: [string, string][] = [['attention', 'Bills and attention'], ['meds', 'Medicines and supplements'], ['eaten', 'Eaten today'], ['feel', 'How was today?'], ['tomorrow', 'Tomorrow'], ['days', 'Next 7 days'], ['week', 'Last 7 days'], ['changed', 'Changed this week']];
/** Hidden or shown, never moved. */
export const HOME_FIXED: [string, string][] = [['scene', 'Habit picture'], ['type', "What's on your mind?"], ['tiles', 'Four tiles'], ['workout', 'Workout'], ['habits', 'Habits'], ['priorities', 'Priorities'], ['schedule', "Today's schedule"], ['breathe', 'Breathe'], ['tree', 'Your tree'], ['month', 'The month in Money, on a laptop']];
/** The names of the parts before versions 5 and 5.4, and what stands in their place. */
const OLD_ORDER: Record<string, string> = { attention: 'attention', checkin: 'meds', habits: 'meds' }, OLD_HIDE: Record<string, string[]> = { plan: ['priorities', 'schedule'], next: ['priorities', 'schedule'], checkin: ['habits', 'feel'], glance: ['tiles', 'goal'], beyond: [] };
const OLD_DEFAULT = ['focus,glance,checkin,attention,plan,beyond', 'attention,plan,checkin,glance,beyond'];
const ALL = HOME_PARTS.map(x => x[0]);
/** A saved order is the owner's and wins. Parts it does not know yet stand where they stand at first, after the part before them. */
export function homeOrder(saved: string[] | undefined): string[] {
  const known = [...new Set((saved ?? []).flatMap(k => (ALL.includes(k) ? [k] : OLD_ORDER[k] ? [OLD_ORDER[k]!] : [])))], out = OLD_DEFAULT.includes((saved ?? []).join()) ? [] : known; if (!out.length) return [...ALL];
  ALL.forEach((k, i) => { if (out.includes(k)) return; const before = ALL.slice(0, i).reverse().find(x => out.includes(x)); out.splice(before ? out.indexOf(before) + 1 : 0, 0, k); }); return out;
}
/** What was hidden stays hidden, under its new name. */
export const homeHidden = (saved: string[] | undefined): string[] => [...new Set((saved ?? []).flatMap(k => OLD_HIDE[k] ?? [k]))];

// ---------- pictures ----------
export const HABIT_PICS: [id: string, name: string, words: RegExp][] = [['walk', 'Walk', /\b(walk\w*|steps?|stroll|run\w*|jog\w*|hike)\b/], ['read', 'Read', /\b(read\w*|books?|pages?|novel)\b/], ['stretch', 'Stretch', /\b(stretch\w*|yoga|mobility|pilates)\b/], ['meditate', 'Meditate', /\b(meditat\w*|breath\w*|mindful\w*|pray\w*|calm)\b/], ['journal', 'Journal', /\b(journal\w*|diary|write|writing|gratitude)\b/], ['vitamin', 'Vitamin', /\b(vitamins?|tablets?|supplements?|omega\w*|pills?|medicines?)\b/], ['sleep', 'Sleep', /\b(sleep\w*|bed|bedtime|wake|nap)\b/],
  ['gym', 'Gym', /\b(gym|workouts?|exercise|exercises|strength|weights?|lift\w*|train\w*|push.?ups?)\b/], ['no-phone', 'No phone', /\b(phone.?free|(no|without|less|away).{0,12}(phone|screens?|social|instagram)|screen.?time|digital detox)\b/], ['call-family', 'Call family', /\b(calls?|phone|ring|mum|mom|dad|parents?|family)\b/], ['water', 'Water', /\b(water|drink|hydrat\w*|glass|glasses|litres?)\b/], ['cook', 'Cook', /\b(cook\w*|meal prep|kitchen|bak(e|ing)|home food)\b/], ['study', 'Study', /\b(study|studying|learn\w*|course|revis\w*|homework|language|japanese|french|spanish)\b/], ['clean', 'Clean', /\b(clean\w*|tidy\w*|declutter|dishes|laundry|sweep\w*|dust\w*)\b/], ['music', 'Music', /\b(music|guitar|piano|sing\w*|instrument|violin|tabla|harmonium)\b/], ['any', 'Plant', /(?!)/]];
/** By the words in its name; the one that comes first in the list wins, except that "no phone" goes before "phone". */
export const habitPic = (name: string): string => { const n = name.toLowerCase(); return HABIT_PICS.find(([id, , w]) => id === 'no-phone' && w.test(n))?.[0] ?? HABIT_PICS.find(([, , w]) => w.test(n))?.[0] ?? 'any'; };
const PLATES: [string, RegExp][] = [['rice-dal-fish', /\b(rice|bhat|dal|daal|fish|mach|macher|khichdi|biryani|pulao|sambar|rajma|chole)\b/], ['poha', /\b(poha|upma|chire|cereal|oats?|porridge|dalia|muesli|cornflakes|noodles|pasta|chowmein)\b/], ['curry', /\b(curry|kosha|paneer|chicken|mutton|sabzi|sabji|torkari|tarkari|masala|stew|kofta)\b/], ['curd-fruit', /\b(curd|dahi|yogh?urt|banana|apple|fruits?|mango|orange|papaya|guava|grapes?|raita|lassi)\b/], ['fast-food', /\b(burger|pizza|fries|samosa|roll|momos?|chips|sandwich|singara|kachori|pakora|chop|hot dog|nuggets)\b/], ['egg', /\b(eggs?|omelette|omelet|dim)\b/], ['salad', /\b(salad|cucumber|tomato|sprouts|vegetables?|greens|soup)\b/], ['bread', /\b(roti|ruti|chapati|bread|paratha|parota|naan|luchi|puri|toast|dosa|idli|bun)\b/], ['sweet', /\b(sweets?|cake|sandesh|rasgulla|rosogolla|mishti|chocolate|ice cream|biscuits?|cookies?|halwa|kheer|payesh|jalebi|laddu)\b/], ['tea', /\b(tea|cha|chai|coffee|milk|juice|drink|shake|smoothie|cola|water)\b/]];
/** The plate for a meal: the first kind that one of its foods belongs to. Nothing known is a plain plate. */
export const mealPic = (names: string[]): string => { const l = names.map(n => n.toLowerCase()); return PLATES.find(([, w]) => l.some(n => w.test(n)))?.[0] ?? 'plain'; };
