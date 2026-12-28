import { store } from '../../app/boot';
import { FIRST_DAY } from '../../rules/dates';
import { latestReady, periodEnd } from '../../rules/review';
import type { Letter } from '../../rules/letter';
export const letterOf = (start: string): Letter | null => { const r = store.find('review', `review_week_${start}`); return r && r.deletedAt === null ? (r.data.letter as unknown as Letter | undefined) ?? null : null; };
/** The finished week, when it has anything to write about. */
export function letterDue(today: string): string | null {
  const w = latestReady('week', today), end = periodEnd('week', w); if (end < FIRST_DAY) return null; const inside = (d: string | null | undefined): boolean => Boolean(d && d >= w && d <= end);
  return store.all('day').some(d => inside(d.day) && Object.keys(d.data).some(k => !['opened', 'planned', 'allowance', 'top', 'prompts'].includes(k))) || store.all('mealDay').some(d => inside(d.day)) || store.all('txn').some(d => inside(d.day)) || store.all('session').some(d => inside(d.day)) || store.all('task').some(t => inside(t.data.date) && t.data.status === 'done') ? w : null;
}
