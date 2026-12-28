// How a project stands: from its tasks, milestones and linked expenses. Nothing of it is stored twice.
import type { ProjectData, TaskData } from '../data/schema.gen';
import { diffDays, localDay } from './dates';

export interface PTask { id: string; data: TaskData; createdAt: number }
export type Stage = 'todo' | 'doing' | 'waiting' | 'done';
export const STAGES: [Stage, string][] = [['todo', 'To do'], ['doing', 'Doing'], ['waiting', 'Waiting'], ['done', 'Done']];
export const isDone = (t: PTask): boolean => t.data.status === 'done';
export const open = (t: PTask): boolean => !isDone(t) && t.data.status !== 'dropped';
/** Tasks this one still waits for. */
export const blockers = (t: PTask, all: PTask[]): PTask[] => (t.data.needs ?? []).flatMap(n => all.find(x => x.id === n && open(x)) ?? []);
export const stageOf = (t: PTask, all: PTask[]): Stage => (isDone(t) ? 'done' : blockers(t, all).length ? 'waiting' : t.data.stage === 'doing' ? 'doing' : 'todo');
/** Would "a needs b" make a circle? */
export function circles(a: string, b: string, all: PTask[]): boolean { const seen = new Set<string>(), walk = (id: string): boolean => { if (id === a) return true; if (seen.has(id)) return false; seen.add(id); return (all.find(t => t.id === id)?.data.needs ?? []).some(walk); }; return walk(b); }
export interface PState { all: number; done: number; steps: number; stepsDone: number; share: number | null; late: number; minutes: number; spent: number; left: number | null; days: number | null; next: { text: string; date?: string } | null }
export function stateOfProject(p: ProjectData, tasks: PTask[], spent: number, today: string): PState {
  const live = tasks.filter(t => t.data.status !== 'dropped'), done = live.filter(isDone).length, ms = p.milestones ?? [], md = ms.filter(m => m.done).length, n = live.length + ms.length;
  const next = ms.filter(m => !m.done).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))[0];
  return { all: live.length, done, steps: ms.length, stepsDone: md, share: p.status === 'done' ? 1 : n ? (done + md) / n : null, late: live.filter(t => open(t) && t.data.date && t.data.date < today).length, minutes: tasks.reduce((s, t) => s + (t.data.spent ?? 0), 0), spent, left: p.budget ? p.budget - spent : null, days: p.deadline ? diffDays(today, p.deadline) : null, next: next ? { text: next.text, ...(next.date ? { date: next.date } : {}) } : null };
}
export interface Bar { id: string; kind: 'task' | 'milestone' | 'deadline'; name: string; from: number; to: number; day: string; done: boolean; late: boolean }
/** Where things sit between the first and the last day, as shares from 0 to 1. A task runs from the day it was added, or its project began, to its date. */
export function bars(p: ProjectData, tasks: PTask[], today: string): { from: string; to: string; now: number | null; bars: Bar[] } | null {
  const dated = tasks.filter(t => t.data.status !== 'dropped' && t.data.date), ms = (p.milestones ?? []).filter(m => m.date), days = [...dated.map(t => t.data.date!), ...ms.map(m => m.date!), ...(p.start ? [p.start] : []), ...(p.deadline ? [p.deadline] : []), ...(p.status === 'active' ? [today] : [])].sort(); if (days.length < 2 || days[0] === days.at(-1)) return null;
  const a = days[0]!, z = days.at(-1)!, all = diffDays(a, z), at = (d: string): number => Math.max(0, Math.min(1, diffDays(a, d) / all));
  return { from: a, to: z, now: today >= a && today <= z ? at(today) : null, bars: [...dated.map((t): Bar => { const s = [localDay(new Date(t.createdAt)), p.start ?? a].sort().at(-1)!; return { id: t.id, kind: 'task', name: t.data.title, from: Math.min(at(s), at(t.data.date!)), to: at(t.data.date!), day: t.data.date!, done: isDone(t), late: open(t) && t.data.date! < today }; }), ...ms.map((m): Bar => ({ id: m.id, kind: 'milestone', name: m.text, from: at(m.date!), to: at(m.date!), day: m.date!, done: Boolean(m.done), late: !m.done && m.date! < today })), ...(p.deadline ? [{ id: 'deadline', kind: 'deadline' as const, name: 'Deadline', from: at(p.deadline), to: at(p.deadline), day: p.deadline, done: p.status === 'done', late: p.status === 'active' && p.deadline < today }] : [])].sort((x, y) => x.day.localeCompare(y.day)) };
}
