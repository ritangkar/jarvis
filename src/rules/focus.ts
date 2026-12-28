// "What should I focus on today?" Points from fixed rules, each with its reason in words. A suggestion only: nothing is changed by it.
import type { GoalData, ProjectData, TaskData } from '../data/schema.gen';
import { diffDays, minutes } from './dates';
import { duration, plural } from './format';

export interface FocusTask { key: string; id: string; title: string; day: string | null; time?: string; duration?: number; high: boolean; data?: TaskData; projectId?: string; goalId?: string }
export interface FocusInput { today: string; now: string; dayEnd?: string; tasks: FocusTask[]; appointments: { time: string; duration?: number }[]; projects: Map<string, ProjectData>; goals: Map<string, GoalData>; topGoal?: string; energy?: number; open: ReadonlySet<string>; put: ReadonlySet<string> }
export interface Focus { task: FocusTask; points: number; reasons: string[]; fits: boolean }
export const FREE_UNTIL = '21:00';
/** Minutes left until the evening, without appointments still to come. */
export function freeMinutes(now: string, appointments: { time: string; duration?: number }[], end = FREE_UNTIL): number {
  const a = minutes(now), b = minutes(end); if (a >= b) return 0; let busy = 0, last = a;
  for (const x of [...appointments].sort((p, q) => p.time.localeCompare(q.time))) { const s = Math.max(last, minutes(x.time)), e = Math.min(b, minutes(x.time) + (x.duration ?? 30)); if (e > s) { busy += e - s; last = e; } }
  return Math.max(0, b - a - busy);
}
export function focus(i: FocusInput): Focus[] {
  const free = freeMinutes(i.now, i.appointments), out = i.tasks.filter(t => !i.put.has(t.key)).map((t): Focus => {
    let points = 0; const reasons: string[] = [], add = (n: number, why: string): void => { points += n; reasons.push(why); };
    const late = t.day && t.day < i.today ? diffDays(t.day, i.today) : 0, p = i.projects.get(t.projectId ?? ''), g = i.goals.get(t.goalId ?? '') ?? i.goals.get(p?.goalId ?? '');
    if (late) add(30 + Math.min(20, late * 2), `${plural(late, 'day')} late`);
    if (t.day === i.today) add(t.time ? 30 : 25, t.time ? 'has a time today' : 'planned for today');
    if (t.high) add(25, 'marked important');
    if (p?.status === 'active') { const d = p.deadline ? diffDays(i.today, p.deadline) : null; if (d !== null && d <= 14) add(d < 0 ? 25 : 20, d < 0 ? `${p.title} is past its deadline` : `${p.title} is due in ${plural(d, 'day')}`); else add(5, `part of ${p.title}`); }
    const top = i.topGoal !== undefined && (t.goalId === i.topGoal || p?.goalId === i.topGoal); if (g?.status === 'active') add(top ? 15 : 8, top ? 'moves your top goal' : `helps ${g.title}`);
    if ((t.data?.moved ?? 0) >= 3) add(8, `postponed ${plural(t.data!.moved!, 'time')}`);
    const waits = (t.data?.needs ?? []).filter(n => i.open.has(n)).length; if (waits) { points -= 40; reasons.push(`waits for ${plural(waits, 'other task')}`); }
    const long = t.duration ?? 0, fits = long <= free; if (!fits) { points -= 15; reasons.push(`${duration(long)} is more than the time left today`); }
    if (i.energy !== undefined && i.energy <= 2 && long && long <= 30) add(6, 'short, for a day with little energy'); if (i.energy !== undefined && i.energy >= 4 && long >= 60) add(6, 'long, for a day with energy');
    return { task: t, points, reasons, fits };
  });
  return out.filter(f => f.points > 0).sort((a, b) => b.points - a.points || (a.task.day ?? '9').localeCompare(b.task.day ?? '9') || a.task.title.localeCompare(b.task.title));
}
