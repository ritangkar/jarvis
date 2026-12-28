// The weekly letter (14-Rules, section 14). Templates and logged facts only. Each sentence keeps the name of its source and the values it used.
import { isoWeek } from './dates';
import { count, dayName, duration, plural, rupees } from './format';
import { daysIn, tooLittle, type Figures } from './review';

export type Vars = Record<string, string>;
export interface LetterFacts { figures: Figures; /** Days with an allowance: what was allowed and what was spent then. */ allowance: { allowed: number; spent: number; days: number } | null; billsDue: { name: string; due: string }[]; oldTask: { title: string; day: string } | null }
export interface LetterLine { slot: string; source: string; at: number; vars: Vars; text: string }
export interface Letter { start: string; lines: LetterLine[]; signed: string }
export const SIGNED = 'Written by Jarvis from what you logged.';

/** Source → six or more wordings. {x} is always a logged value, never an opinion. */
export const WORDS: Record<string, string[]> = {
  greeting: ['Good morning. Here is the week from {from} to {to}, as you logged it.', 'A new week begins. This is a short look back at {from} to {to}.', 'Hello, and welcome to Monday. The week from {from} to {to} looked like this.', 'Here is your letter for {from} to {to}, made from your own entries.', 'The week from {from} to {to} is complete. These are its main points.', 'Monday again. First, a brief look at the week from {from} to {to}.', 'Your week from {from} to {to}, in a few lines.'],
  achieved: ['The best news first: you reached your goal "{goal}".', '"{goal}" is done. That goal is now marked as achieved.', 'One goal is complete: "{goal}".', 'You marked "{goal}" as achieved during the week.', 'A goal was reached: "{goal}" is finished.', 'The week brought one goal home: "{goal}".'],
  record: ['There was a new personal record: {record}.', 'You set a new best. {record}.', 'One workout brought a record: {record}.', 'A personal best went into the log: {record}.', 'The strongest line of the week: {record}.', 'Your earlier best was passed: {record}.'],
  habit: ['{habit} reached its target, {run}.', 'You met the target for {habit}, {run}.', 'The target for {habit} was met, {run}.', '{habit} went well: target met, {run}.', 'Every tick that {habit} needed is there, {run}.', 'For {habit} the target is reached, {run}.'],
  fullDays: ['On {n} days you finished everything on your list.', 'Your list was completely done on {n} days.', 'There were {n} days with every planned task finished.', '{n} days ended with an empty list.', 'Everything planned was done on {n} days.', 'You cleared the whole list on {n} days.'],
  achievement: ['You wrote down an achievement: "{title}".', 'A work achievement was added to your log: "{title}".', '"{title}" went into your list of achievements.', 'Among your achievements there is a new one: "{title}".', 'Your work log has a new entry: "{title}".', 'One achievement was recorded: "{title}".'],
  allowance: ['Everyday spending stayed under the allowance: {spent} of {allowed} over {days}.', 'You spent {spent} where the daily allowances came to {allowed}, over {days}.', 'Over {days}, spending was {spent} and the allowances added up to {allowed}.', 'The allowances came to {allowed} over {days}. You used {spent} of that.', 'Of {allowed} in daily allowances over {days}, {spent} was spent.', 'Daily allowances over {days}: {allowed}. Everyday spending: {spent}.'],
  logged: ['You made entries on {n} of {all} days.', 'There are entries for {n} of the {all} days.', '{n} of {all} days have at least one entry.', 'Your log has something on {n} of {all} days.', 'Out of {all} days, {n} have entries.', 'You wrote something down on {n} of {all} days.'],
  short: ['Only {n} {have} entries, so this is a short one.'],
  tasks: ['You finished {n} of {all} planned tasks.', 'Of {all} planned tasks, {n} are done.', '{n} out of {all} tasks on your lists were finished.', 'The task list closed at {n} of {all}.', 'Tasks done: {n}, out of {all} planned.', 'From {all} tasks on the plan, you finished {n}.'],
  money: ['Money in was {in}, spending was {out}, and {kept} was kept.', 'You logged {in} of income and {out} of spending. The difference is {kept}.', 'Income: {in}. Spending: {out}. Kept: {kept}.', 'Spending came to {out} against {in} of income, which makes {kept}.', '{out} was spent and {in} came in. That leaves {kept} for the week.', 'In the money log: {in} in, {out} out, {kept} kept.'],
  spend: ['Spending came to {out}, with no income logged.', 'You logged {out} of spending during the week.', 'The week\'s spending adds up to {out}.', 'Entries for spending add up to {out}.', 'In the money log there is {out} of spending.', '{out} was spent during the week.'],
  workouts: ['There {were} {n} in the log.', 'You trained: {n} for the week.', 'The workout log shows {n}.', 'In the gym book: {n}.', 'Your training came to {n}.', '{n} went into the workout log.'],
  sleep: ['Sleep averaged {avg}, from {days}.', 'On average you slept {avg}, counted over {days}.', 'Your nights averaged {avg}, with {days} logged.', 'The average night was {avg}, from {days}.', 'Average sleep: {avg}, worked out from {days}.', 'Over {days}, sleep came to {avg} on average.'],
  food: ['Meals were logged on {n} of {all} days.', 'Your food log covers {n} of {all} days.', 'You wrote down meals on {n} of {all} days.', '{n} of {all} days have a meal in the log.', 'Food was noted on {n} out of {all} days.', 'The food log has entries for {n} of {all} days.'],
  goals: ['"{goal}" moved from {a} to {b}.', 'Your goal "{goal}" went from {a} to {b}.', 'Progress on "{goal}": {a} before, {b} now.', 'The goal "{goal}" now stands at {b}, up from {a}.', '"{goal}" grew from {a} to {b} during the week.', 'There was movement on "{goal}", from {a} to {b}.'],
  openBill: ['Still open: {name}, due on {day}.', 'One thing for this week: {name} is due on {day}.', 'Coming up on {day}: {name}, not paid yet.', 'On the list for this week is {name}, due {day}.', '{name} has not been marked as paid. It is due on {day}.', 'Open for now: {name}, with {day} as its date.'],
  openCheck: ['Still open: the weekly balance check.', 'The balance check for the week was not done.', 'One open item is the balance check of your accounts.', 'Your balances were not compared with the real ones during the week.', 'Not done yet: comparing your balances with the real ones.', 'The accounts are waiting for their weekly balance check.'],
  openTask: ['Still open: "{title}", planned for {day}.', 'One task is left from {day}: "{title}".', 'The oldest open task is "{title}", from {day}.', '"{title}" was planned for {day} and is still open.', 'Waiting since {day}: "{title}".', 'Left on the list from {day}: "{title}".'],
  openHabit: ['Closest to its target without reaching it: {habit}, with {n} of {all}.', '{habit} ended at {n} of {all}.', 'Still short of its target: {habit}, {n} of {all}.', '{habit} came to {n}, where the target was {all}.', 'One habit stayed just open: {habit}, {n} of {all}.', 'Not quite there: {habit}, at {n} out of {all}.'],
  openNone: ['Nothing is left open from the week.', 'There is nothing open from the week behind you.', 'No open items were found for the week.', 'The week left nothing open.', 'All of it is closed: nothing is open from the week.', 'Nothing from the week is waiting.'],
  closing: ['The full figures are in your weekly review, with space for your own thoughts. A new week starts today.', 'You can see where each figure comes from in the weekly review. This letter stays here unchanged.', 'The weekly review has all the details, and a place for your own words. That is the letter for this week.', 'More is in the weekly review, whenever you want to look. The next letter is ready on Monday.', 'That is all for this letter. The review of the week holds the rest, and your own thoughts can go there.', 'This letter is saved and will not change. The weekly review shows every figure behind it.'],
};
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export const fill = (t: string, v: Vars): string => { const s = t.replace(/\{(\w+)\}/g, (_m, k: string) => { if (v[k] === undefined) throw new Error(`No value for ${k}`); return v[k]; }); return s.charAt(0).toUpperCase() + s.slice(1); };
const short = (t: string, n = 60): string => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t).replace(/[.\s]+$/, '');
const dayMonth = (d: string): string => `${+d.slice(8)} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+d.slice(5, 7) - 1]}`;

/** First that applies, in the order of the rules. */
export function winOf(x: LetterFacts): [string, Vars] {
  const f = x.figures, met = f.habits.filter(h => h.met).sort((a, b) => b.streak - a.streak)[0], a = x.allowance;
  if (f.achieved[0]) return ['achieved', { goal: short(f.achieved[0]) }];
  if (f.records[0]) return ['record', { record: short(f.records[0], 90) }];
  if (met) return ['habit', { habit: short(met.name), run: met.streak < 2 ? `with ${met.done} of ${met.target}` : met.unit === 'week' ? `for the ${ORD[met.streak] ?? `${met.streak}th`} week running` : `with ${met.streak} days in a row` }];
  if (f.fullDays >= 3) return ['fullDays', { n: count(f.fullDays) }];
  if (f.achievements[0]) return ['achievement', { title: short(f.achievements[0]) }];
  if (a && a.days >= 3 && a.spent <= a.allowed) return ['allowance', { spent: rupees(a.spent), allowed: rupees(a.allowed), days: plural(a.days, 'day') }];
  return ['logged', { n: count(f.loggedDays), all: count(daysIn(f)) }];
}
const pctOf = (n: number): string => `${Math.round(n * 100)}%`;
/** Two or three facts, the ones with most to say first; what is unknown is left out. */
export function factsOf(x: LetterFacts, win: string): [string, Vars][] {
  const f = x.figures, all = count(daysIn(f)), out: [string, Vars][] = [], g = f.goals[0];
  if (tooLittle(f)) out.push(['short', { n: plural(f.loggedDays, 'day'), have: f.loggedDays === 1 ? 'has' : 'have' }]);
  if (f.tasksPlanned) out.push(['tasks', { n: String(f.tasksDone), all: String(f.tasksPlanned) }]);
  if (f.money?.income) out.push(['money', { in: rupees(f.money.income), out: rupees(f.money.spending), kept: rupees(f.money.kept) }]); else if (f.money && f.money.spending > 0) out.push(['spend', { out: rupees(f.money.spending) }]);
  if (g && !f.achieved.includes(g.title)) out.push(['goals', { goal: short(g.title), a: pctOf(g.from), b: pctOf(g.to) }]);
  if (f.workouts) out.push(['workouts', { n: plural(f.workouts, 'workout'), were: f.workouts === 1 ? 'was' : 'were' }]);
  if (f.sleep) out.push(['sleep', { avg: duration(Math.round(f.sleep.avg)), days: plural(f.sleep.days, 'night') }]);
  out.push(['food', { n: count(f.foodDays), all }]); if (win !== 'logged') out.push(['logged', { n: count(f.loggedDays), all }]);
  return out.slice(0, 3);
}
export function openOf(x: LetterFacts): [string, Vars] {
  const f = x.figures, b = [...x.billsDue].sort((p, q) => p.due.localeCompare(q.due))[0], h = f.habits.filter(y => !y.met && y.done > 0).sort((p, q) => q.done / q.target - p.done / p.target)[0];
  if (b) return ['openBill', { name: short(b.name), day: `${dayName(b.due)}, ${dayMonth(b.due)}` }]; if (f.money && !f.checkedOn) return ['openCheck', {}];
  if (x.oldTask) return ['openTask', { title: short(x.oldTask.title), day: dayMonth(x.oldTask.day) }]; if (h) return ['openHabit', { habit: short(h.name), n: String(h.done), all: String(h.target) }]; return ['openNone', {}];
}
/** Wording by week and slot; never the one used for the same source in the last letter. */
export function writeLetter(x: LetterFacts, last: Letter | null = null): Letter {
  const f = x.figures, week = isoWeek(f.from), win = winOf(x), parts: [string, string, Vars][] = [['greeting', 'greeting', { from: dayMonth(f.from), to: dayMonth(f.to) }], ['win', ...win], ...factsOf(x, win[0]).map(([s, v], i): [string, string, Vars] => [`fact${i + 1}`, s, v]), ['open', ...openOf(x)], ['closing', 'closing', {}]];
  return { start: f.from, signed: SIGNED, lines: parts.map(([slot, source, vars], i) => { const w = WORDS[source]!; let at = (week + i) % w.length; if (w.length > 1 && last?.lines.some(l => l.source === source && l.at === at)) at = (at + 1) % w.length; return { slot, source, at, vars, text: fill(w[at]!, vars) }; }) };
}
