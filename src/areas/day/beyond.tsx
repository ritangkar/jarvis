// What lies further ahead. It stands on Insights since version 5.
import { Card, ProgressBar } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateYear, pct, plural, rupees } from '../../rules/format';
import { goalState } from '../../rules/book';
import { sayDue } from '../../rules/upkeep';
import type { RecType } from '../../data/schema.gen';
import { settings } from '../shared/settings';
import { goals, progress } from '../mind/service';

export const AHEAD_TYPES: RecType[] = ['goal', 'savingsGoal', 'allocation', 'trip', 'path', 'settings', 'task', 'habit', 'day', 'session', 'txn'];
/** At most four, the nearest of each kind. Quiet on purpose. */
export function Beyond() {
  const t = today.value, out: { key: string; to: string; icon: IconName; title: string; line: string; share: number | null }[] = [], allocs = store.all('allocation');
  for (const g of goals().filter(x => x.data.status === 'active' && x.id !== settings().topGoalId).slice(0, 2)) { const p = progress(g); out.push({ key: g.id, to: `mind/goals/${g.id}`, icon: 'target', title: g.data.title, line: [p === null ? '' : pct(p), g.data.targetDate ? `by ${dateYear(g.data.targetDate)}` : ''].filter(Boolean).join(', '), share: p }); }
  const save1 = store.all('savingsGoal').filter(g => (g.data.status ?? 'active') === 'active').map(g => ({ g, s: goalState(g, allocs, t) })).sort((a, b) => Number(!a.s.left) - Number(!b.s.left) || (a.g.data.date ?? '9').localeCompare(b.g.data.date ?? '9'))[0]; if (save1) out.push({ key: save1.g.id, to: `money/goals/${save1.g.id}`, icon: 'piggy-bank', title: save1.g.data.name, line: save1.s.left ? `${rupees(save1.s.saved)} of ${rupees(save1.g.data.target)}` : 'Goal reached', share: save1.s.left ? save1.s.share : null });
  const trip = store.all('trip').filter(x => x.data.end >= t && !['cancelled', 'done'].includes(x.data.status)).sort((a, b) => a.data.start.localeCompare(b.data.start))[0]; if (trip) out.push({ key: trip.id, to: `travel/${trip.id}`, icon: 'map', title: trip.data.name, line: trip.data.start <= t ? 'You are on the way' : sayDue(trip.data.start, t), share: null });
  const path = store.all('path').find(p => p.data.status === 'active'); if (path) { const l = (path.data.modules ?? []).flatMap(m => m.lessons); out.push({ key: path.id, to: `learn/paths/${path.id}`, icon: 'graduation-cap', title: path.data.name, line: `${l.filter(x => x.done).length} of ${plural(l.length, 'lesson')}`, share: l.length ? l.filter(x => x.done).length / l.length : null }); }
  if (!out.length) return null; return <Card title="Further ahead">{out.slice(0, 4).map(x => <a class="aheadrow" key={x.key} href={href(x.to)}><Icon name={x.icon} /><span class="n">{x.title}</span><span class="st">{x.line === 'Goal reached' && <Icon name="check" small cls="inl ok" />}{x.line}</span>{x.share !== null && <ProgressBar label={x.title} value={x.share} max={1} />}</a>)}</Card>;
}
