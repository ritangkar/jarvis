// The rest of a look back (V3-13): learning, travel, projects, savings, wins and lessons. Counted from records; what is unknown is left out.
import type { BookData, CardData, DayData, DocumentData, LearningData, PathData, ProjectData, TripData } from '../data/schema.gen';
import { saves } from './insight';
import type { R } from './book';
import type { AllocationData } from '../data/schema.gen';
import { diffDays, localDay } from './dates';
import { practice } from './revise';
import { tripState } from './trip';
import type { Event } from './timeline';

type Of<T> = { id: string; editedAt?: number; data: T }[];
export interface LookInput { today: string; cards: Of<CardData>; books: Of<BookData>; paths: Of<PathData>; learning: Of<LearningData>; trips: Of<TripData>; projects: (Of<ProjectData>[number] & { editedAt: number })[]; allocations: R<AllocationData>[]; days: { day: string; data: DayData }[]; events: Event[]; documents: Of<DocumentData>; tasks: { day: string; projectId?: string }[] }
export interface Look { cards: number; books: string[]; lessons: number; courses: string[]; trips: string[]; tripDays: number; projectsDone: string[]; projectTasks: number; saved: number; wins: { day: string; text: string }[]; challenges: { day: string; text: string }[]; lessonsLearned: { day: string; text: string }[]; highlights: { id: string; type: string; day: string; title: string }[] }
const KEEP = 60;
export function lookBack(i: LookInput, from: string, to: string): Look {
  const inn = (d: string | undefined | null): d is string => Boolean(d && d >= from && d <= to), p = practice(i.cards), said = (f: 'wins' | 'challenges' | 'lesson'): { day: string; text: string }[] => i.days.filter(d => inn(d.day) && d.data[f]?.trim()).map(d => ({ day: d.day, text: d.data[f]!.trim().slice(0, 300) })).sort((a, b) => a.day.localeCompare(b.day)).slice(0, KEEP);
  const trips = i.trips.filter(t => ['now', 'over'].includes(tripState(t.data, i.today)) && t.data.start <= to && t.data.end >= from);
  return { cards: [...p].filter(([d]) => inn(d)).reduce((s, [, x]) => s + x.n, 0), books: i.books.filter(b => b.data.status === 'done' && inn(b.data.finished)).map(b => b.data.title), lessons: i.paths.flatMap(x => (x.data.modules ?? []).flatMap(m => m.lessons)).filter(l => l.done && inn(l.date)).length, courses: i.learning.filter(l => inn(l.data.completed)).map(l => l.data.name), trips: trips.map(t => t.data.name),
    tripDays: trips.reduce((s, t) => s + diffDays(t.data.start < from ? from : t.data.start, [t.data.end, to, i.today].sort()[0]!) + 1, 0), projectsDone: i.projects.filter(x => x.data.status === 'done' && inn(x.data.end ?? localDay(new Date(x.editedAt)))).map(x => x.data.title), projectTasks: i.tasks.filter(t => t.projectId && inn(t.day)).length,
    saved: [...new Set(i.allocations.map(a => a.data.goalId))].flatMap(g => saves(i.allocations, g)).filter(m => inn(m.day)).reduce((s, m) => s + m.amount, 0), wins: said('wins'), challenges: said('challenges'), lessonsLearned: said('lesson'), highlights: i.events.filter(e => inn(e.day) && !e.small && !['achievement', 'goal'].includes(e.type)).slice(0, KEEP).map(e => ({ id: e.id, type: e.type, day: e.day, title: e.title })) };
}
export const isEmpty = (l: Look): boolean => !l.cards && !l.books.length && !l.lessons && !l.courses.length && !l.trips.length && !l.projectsDone.length && !l.projectTasks && !l.saved && !l.wins.length && !l.challenges.length && !l.lessonsLearned.length && !l.highlights.length;
