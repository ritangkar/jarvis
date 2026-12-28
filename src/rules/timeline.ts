// One line through the owner's life, read from the records that already exist. Nothing is copied.
import type { DataOf } from '../data/schema.gen';
import { localDay } from './dates';
import { dateYear, plural, rupees } from './format';
import { spendingOf } from './money';

export type Of<T extends keyof DataOf> = { id: string; day: string | null; editedAt: number; data: DataOf[T] }[];
export type Theme = 'personal' | 'career' | 'travel' | 'goals' | 'money' | 'health' | 'learning' | 'projects' | 'journal';
export const THEMES: [Theme, string][] = [['personal', 'Personal'], ['career', 'Career'], ['travel', 'Travel'], ['goals', 'Goals'], ['money', 'Money'], ['health', 'Health'], ['learning', 'Learning'], ['projects', 'Projects'], ['journal', 'Journal']];
export interface Event { id: string; type: keyof DataOf; day: string; to?: string; theme: Theme; title: string; detail: string; /** true = only the health page shows it by default. */ small?: boolean }
export interface Sources { moment: Of<'moment'>; careerEntry: Of<'careerEntry'>; achievement: Of<'achievement'>; trip: Of<'trip'>; goal: Of<'goal'>; savingsGoal: Of<'savingsGoal'>; txn: Of<'txn'>; purchase: Of<'purchase'>; visit: Of<'visit'>; testResult: Of<'testResult'>; medicine: Of<'medicine'>; allergy: { id: string; day: string | null; createdAt: number; editedAt: number; data: DataOf['allergy'] }[]; symptom: Of<'symptom'>; measurement: Of<'measurement'>; document: Of<'document'>; learning: Of<'learning'>; book: Of<'book'>; project: Of<'project'>; importantDate: Of<'importantDate'>; day: Of<'day'>; debt: Of<'debt'>; upkeep: Of<'upkeep'> }
const done = (r: { editedAt: number }): string => localDay(new Date(r.editedAt));
export function events(s: Partial<Sources>, today: string, big = 2000000): Event[] {
  const out: Event[] = [], add = (type: keyof DataOf, id: string, day: string | undefined | null, theme: Theme, title: string, detail = '', o: Partial<Event> = {}): void => { if (day && day <= today) out.push({ id, type, day, theme, title, detail, ...o }); };
  for (const r of s.moment ?? []) add('moment', r.id, r.day, (r.data.kind as Theme) || 'personal', r.data.title, r.data.text ?? '');
  for (const r of s.careerEntry ?? []) { add('careerEntry', r.id, r.data.start, 'career', `Started as ${r.data.role}`, r.data.organisation); if (r.data.end) add('careerEntry', r.id, r.data.end, 'career', `Left ${r.data.organisation}`, r.data.role); }
  for (const r of s.achievement ?? []) add('achievement', r.id, r.day, 'career', r.data.title, r.data.result ?? '');
  for (const r of s.trip ?? []) if (r.data.status !== 'cancelled' && r.data.status !== 'idea') add('trip', r.id, r.data.start, 'travel', r.data.name, [r.data.place, `until ${dateYear(r.data.end)}`].filter(Boolean).join(', '), { to: r.data.end });
  for (const r of s.goal ?? []) if (r.data.status === 'achieved') add('goal', r.id, done(r), 'goals', `Achieved: ${r.data.title}`);
  for (const r of s.savingsGoal ?? []) if (r.data.status === 'done') add('savingsGoal', r.id, done(r), 'money', `Saved for ${r.data.name}`, rupees(r.data.target));
  for (const r of s.txn ?? []) if (r.data.kind === 'expense' && !r.data.billId && spendingOf(r.data as never) >= big) add('txn', r.id, r.day, 'money', `Bought ${r.data.note || 'something large'}`, rupees(r.data.amount));
  for (const r of s.debt ?? []) if (r.data.status === 'done' || r.data.status === 'closed') add('debt', r.id, done(r), 'money', `Paid off ${r.data.name}`);
  for (const r of s.visit ?? []) add('visit', r.id, r.day, 'health', r.data.reason, r.data.doctor ?? '');
  for (const r of s.testResult ?? []) add('testResult', r.id, r.day, 'health', `${r.data.name}: ${r.data.value}${r.data.unit ? ` ${r.data.unit}` : ''}`, r.data.labRange ? `Lab range as typed: ${r.data.labRange}` : '', { small: true });
  for (const r of s.medicine ?? []) { add('medicine', r.id, r.data.start, 'health', `Started ${r.data.name}`, r.data.doseText ?? '', { small: true }); add('medicine', r.id, r.data.end, 'health', `Stopped ${r.data.name}`, '', { small: true }); }
  for (const r of s.allergy ?? []) add('allergy', r.id, localDay(new Date(r.createdAt)), 'health', `Allergy noted: ${r.data.name}`, r.data.reaction ?? '', { small: true });
  for (const r of s.symptom ?? []) add('symptom', r.id, r.data.start, 'health', r.data.name, [r.data.bodyArea, r.data.end ? `until ${dateYear(r.data.end)}` : 'not ended'].filter(Boolean).join(', '), { small: true });
  for (const r of s.document ?? []) if (r.data.kind === 'medical') add('document', r.id, r.data.issued, 'health', r.data.name, r.data.issuer ?? '', { small: true });
  for (const r of s.upkeep ?? []) if (r.data.kind === 'care') for (const l of Object.values(r.data.log ?? {})) add('upkeep', r.id, l.date, 'health', r.data.name, l.note ?? '', { small: true });
  for (const r of s.learning ?? []) add('learning', r.id, r.data.completed, 'learning', `Completed ${r.data.name}`, r.data.provider ?? '');
  for (const r of s.book ?? []) if (r.data.status === 'done') add('book', r.id, r.data.finished, 'learning', `Read ${r.data.title}`, r.data.author ?? '');
  for (const r of s.project ?? []) { add('project', r.id, r.data.start, 'projects', `Started ${r.data.title}`, '', { small: true }); if (r.data.status === 'done') add('project', r.id, r.data.end ?? done(r), 'projects', `Finished ${r.data.title}`, r.data.summary?.split('\n')[0] ?? ''); }
  for (const r of s.importantDate ?? []) if (r.data.year && r.data.kind !== 'birthday') add('importantDate', r.id, `${r.data.year}-${r.data.monthDay}`, 'personal', r.data.name);
  return out.sort((a, b) => b.day.localeCompare(a.day) || a.title.localeCompare(b.title));
}
/** The same day or week in earlier years. */
export function yearsAgo(all: Event[], today: string, around = 3): { years: number; list: Event[] }[] {
  const near = (d: string): boolean => { const y = +today.slice(0, 4), at = Date.parse(`${y}-${d.slice(5)}T00:00:00Z`); return d.slice(0, 4) < today.slice(0, 4) && Math.abs(at - Date.parse(`${today}T00:00:00Z`)) <= around * 864e5; }, m = new Map<number, Event[]>();
  for (const e of all) if (near(e.day)) { const n = +today.slice(0, 4) - +e.day.slice(0, 4); m.set(n, [...(m.get(n) ?? []), e]); } return [...m].sort((a, b) => a[0] - b[0]).map(([years, list]) => ({ years, list }));
}
export const sayYears = (n: number): string => `${plural(n, 'year')} ago`;
