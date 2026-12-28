// Summaries from the user's own words (14-Rules, section 15). Nothing is added, no claims are made.
import type { AchievementData, LearningData, ProjectData } from '../data/schema.gen';
import { dateYear } from './format';
export interface Dated<T> { id: string; day: string; data: T }
const tidy = (s: string | undefined): string => (s ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, ''), cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** "{Action}, {result}"; if one is missing, what there is. */
export const cvPoint = (a: AchievementData): string => { const x = tidy(a.action), y = tidy(a.result), r = x && y ? `${x}, ${/^[A-Z][a-z]/.test(y) ? y.charAt(0).toLowerCase() + y.slice(1) : y}` : x || y || tidy(a.title); return `${cap(r)}.`; };
const linkLines = (l: { label: string; url: string }[] | undefined): string[] => (l ?? []).map(x => `  - Link: ${x.label}: ${x.url}`);
export interface Group { title: string; items: Dated<AchievementData>[] }
export function byTarget(list: Dated<AchievementData>[], targets: { id: string; title: string }[]): Group[] {
  const known = new Set(targets.map(t => t.id)), sorted = [...list].sort((a, b) => a.day.localeCompare(b.day)); return [...targets.map(t => ({ title: t.title, items: sorted.filter(a => a.data.targetId === t.id) })), { title: 'Other', items: sorted.filter(a => !a.data.targetId || !known.has(a.data.targetId)) }].filter(g => g.items.length);
}
/** Plain text that also reads as Markdown. */
export function appraisalText(name: string, from: string, to: string, groups: Group[]): string {
  return [`# ${name}`, '', `${dateYear(from)} to ${dateYear(to)}`, '', ...groups.flatMap(g => [`## ${g.title}`, '', ...g.items.flatMap(a => [`- **${tidy(a.data.title)}** (${dateYear(a.day)})`, ...([['Situation', a.data.situation], ['Action', a.data.action], ['Result', a.data.result]] as const).filter(([, v]) => v?.trim()).map(([k, v]) => `  - ${k}: ${v!.trim()}`), ...linkLines(a.data.links)]), ''])].join('\n').trimEnd() + '\n';
}
const KIND: Record<string, string> = { project: 'Project', useCase: 'Use case', poc: 'Proof of concept' };
export function portfolioText(list: ProjectData[]): string {
  return ['# Portfolio', '', ...list.flatMap(p => [`## ${p.title}`, '', [KIND[p.kind] ?? '', p.role ? `Role: ${p.role}` : '', p.start ? `${dateYear(p.start)}${p.end ? ` to ${dateYear(p.end)}` : ''}` : ''].filter(Boolean).join(' · '), ...(p.summary ? ['', p.summary.trim()] : []), ...(p.skills?.length ? ['', `Skills: ${p.skills.join(', ')}`] : []), ...(p.links?.length ? ['', ...p.links.map(l => `- ${l.label}: ${l.url}`)] : []), ''])].join('\n').trimEnd() + '\n';
}
export const LEVELS = ['Just starting', 'Learning', 'Working', 'Strong', 'Expert'];
export const learningDone = (l: LearningData): boolean => l.status === 'done' || Boolean(l.completed);
