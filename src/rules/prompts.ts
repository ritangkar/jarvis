// Cards on the home screen (14-Rules, section 12). Nothing leaves the app.
import type { PromptMap } from '../data/shapes';
import { addDays } from './dates';
/** order: the number in the list of the rules document. key: subject and threshold, so a dismissed card returns only for something new. */
export interface Prompt { key: string; order: number; date?: string }
export function visiblePrompts<P extends Prompt>(all: P[], state: PromptMap, today: string): P[] {
  return all.filter(p => { const s = state[p.key]; return !(s?.dismissed || (s?.until !== undefined && s.until > today)); }).sort((a, b) => a.order - b.order || (a.date ?? '').localeCompare(b.date ?? '') || a.key.localeCompare(b.key));
}
/** Remembered answers are dropped after 400 days, so the list never fills up. */
const tidy = (state: PromptMap, now: number): PromptMap => { const e = Object.entries(state); return e.length < 150 ? state : Object.fromEntries(e.sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)).slice(0, 100).filter(([, s]) => now - (s.at ?? 0) < 400 * 864e5)); };
export const snooze = (state: PromptMap, key: string, days: number, today: string, now: number): PromptMap => ({ ...tidy(state, now), [key]: { until: addDays(today, days), at: now } });
export const dismiss = (state: PromptMap, key: string, now: number): PromptMap => ({ ...tidy(state, now), [key]: { dismissed: true, at: now } });
