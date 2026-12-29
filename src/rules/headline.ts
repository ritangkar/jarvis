// The sentence at the top of the day (14-Rules, section 11). The first line that applies is bold, the next from another group is italic.
import { minutes } from './dates';
import { clock, count, dateMonth, sentence, wholeRupees } from './format';
import type { Safe } from './money';

export interface DayFacts {
  /** null until money is set up. */ money: Safe | null; overdueBills: { name: string; due: string }[];
  now: string; appointments: { title: string; time: string }[]; tasksLeft: number; tasksAll: number; habitsLeft: number; anything: boolean;
}
export interface Line { group: 'money' | 'time' | 'tasks' | 'habits' | 'setup'; text: string }
export function dayLines(f: DayFacts): Line[] {
  const out: Line[] = [], add = (group: Line['group'], text: string | false): void => { if (text) out.push({ group, text }); }, m = f.money, late = f.overdueBills, t = minutes(f.now);
  add('money', m?.state === 'short' && `You're ${wholeRupees(m.short, true)} short before ${dateMonth(m.before)}.`);
  add('money', m?.state === 'incomeDue' && 'Has your income arrived?');
  add('money', late.length === 1 ? `${late[0]!.name} was due ${dateMonth(late[0]!.due)}.` : late.length > 1 && `${sentence(count(late.length))} bills are overdue.`);
  add('money', m?.state === 'over' && `${wholeRupees(m.over, true)} over today's allowance.`);
  const soon = f.appointments.filter(a => minutes(a.time) >= t && minutes(a.time) - t <= 60).sort((a, b) => a.time.localeCompare(b.time))[0];
  add('time', soon !== undefined && `${soon.title} at ${clock(soon.time)}.`);
  add('money', m?.state === 'ok' && `You can spend ${wholeRupees(m.safe)} today.`);
  add('tasks', f.tasksLeft > 0 && `${sentence(count(f.tasksLeft))} ${f.tasksLeft === 1 ? 'task' : 'tasks'} left.`);
  add('tasks', f.tasksLeft === 0 && f.tasksAll > 0 && 'Your list is done.');
  add('habits', t >= 1020 && f.habitsLeft > 0 && `${sentence(count(f.habitsLeft))} ${f.habitsLeft === 1 ? 'habit' : 'habits'} to go.`);
  add('tasks', f.anything && f.tasksAll === 0 && 'Nothing planned yet.');
  add('setup', !f.anything && 'Welcome to Jarvis.');
  return out;
}
/** Whole rupees, rounded as the tiles and cards round them. */
export function dayHeadline(f: DayFacts): { main: string; second?: string } {
  const l = dayLines(f), a = l[0]; if (!a) return { main: 'Today.' };
  if (a.group === 'setup') return { main: a.text, second: 'Start with one thing.' };
  return { main: a.text, second: l.find(x => x.group !== a.group)?.text };
}
