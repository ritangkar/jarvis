// The key card and "How it adds up" (FR-MON-06).
import { useEffect } from 'preact/hooks';
import { Button, Card, Headline, Item, KeyCard, Remind } from '../../design/ui';
import { Icon } from '../../design/icon';
import { today } from '../../app/boot';
import { href } from '../../app/router';
import { dateMonth, dateShort, dateYear, plural, rupees } from '../../rules/format';
import { dayParts, partChanges, type SafeRow, type SafeView } from '../../rules/book';
import { dayOf, saveDay } from '../shared/day';
import { accountName, book, view } from './service';
import { openAccount, openEntry, openIncomeDue, openIncomePlan } from './forms';
import { store } from '../../app/boot';

/** Keeps the first allowance of the day and its parts, so a later change can be explained. */
export function useFirstLook(v: SafeView | null): void {
  const t = today.value, s = v?.safe, allowance = s && (s.state === 'ok' || s.state === 'over') ? s.allowance : null;
  useEffect(() => { if (v && allowance !== null && !dayOf(t).allowance) void saveDay(t, d => (d.allowance ? d : { ...d, allowance: { allowance, parts: dayParts(v, book(), t), at: Date.now() } })); }, [t, allowance !== null]);
}
/** Safe to spend in a figure and a few words, for Today and the overview. */
export function safeWords(): { figure: string; line: string; tone?: 'over' } {
  const v = view(), s = v.safe; switch (s.state) {
    case 'missing': return { figure: '–', line: s.what === 'account' ? 'Add an account to see it' : 'Add your income date to see it' }; case 'incomeDue': return { figure: 'Income?', line: `Expected on ${dateMonth(s.expected)}` };
    case 'short': return { figure: `${rupees(s.short)} short`, line: `before ${dateMonth(s.before)}`, tone: 'over' }; case 'over': return { figure: `${rupees(s.over)} over`, line: `today's ${rupees(s.allowance)}`, tone: 'over' };
    default: return { figure: rupees(s.safe), line: s.parts.spentToday > 0 ? `${rupees(s.parts.spentToday)} of ${rupees(s.allowance)} spent` : `a day, until ${dateMonth(v.next!)}` };
  }
}
const sumOf = (rows: SafeRow[], ...g: SafeRow['group'][]): number => Math.abs(rows.filter(r => g.includes(r.group)).reduce((s, r) => s + r.amount, 0));
/** compact = on Today, where the sentence above has said the rest. */
export function SafeCard({ tiles, compact }: { tiles?: boolean; compact?: boolean }) {
  const v = view(), s = v.safe; useFirstLook(v); const link = <a class="link" href={href('money/sum')}>{compact ? <>Details<span class="vh"> of what is safe to spend</span></> : 'See how it adds up'}<Icon name="chevron-right" small /></a>;
  if (s.state === 'missing') return <Card hero title="Safe to spend today"><div class="big">–</div><p class="small">{s.what === 'account' ? 'Add an everyday account to see it.' : 'Add your income date to see it.'}</p><Button onClick={() => (s.what === 'account' ? openAccount() : openIncomePlan())}>{s.what === 'account' ? 'Add an account' : 'Add income date'}</Button></Card>;
  if (s.state === 'incomeDue') return <Card hero title="Safe to spend today"><div class="big words">Has your income arrived?</div><p class="small">It was expected on {dateMonth(s.expected)}.</p><Button onClick={openIncomeDue}>Answer</Button></Card>;
  const boxes = tiles && <div class="tiles"><a href={href('money/accounts')}>In accounts<strong>{rupees(v.rows.filter(r => r.group === 'accounts').reduce((n, r) => n + r.amount, 0))}</strong></a><a href={href('money/bills')}>Bills before {dateShort(v.next!)}<strong>{rupees(sumOf(v.rows, 'bills'))}</strong></a><a href={href('money/goals')}>For goals<strong>{rupees(sumOf(v.rows, 'goals', 'set aside'))}</strong></a><a href={href('money/debts')}>Cards and loans<strong>{rupees(sumOf(v.rows, 'cards', 'loans'))}</strong></a></div>;
  if (s.state === 'short') return <KeyCard compact={compact} title="Safe to spend today" pill="Short" figure={`${rupees(s.short)} short`} line={`before ${dateMonth(s.before)}. A guide, not advice.`} link={link}>{boxes}</KeyCard>;
  if (s.state === 'over') return <KeyCard compact={compact} title="Safe to spend today" pill="Over" figure={`${rupees(s.over)} over`} line={`today's allowance of ${rupees(s.allowance)}. Tomorrow is worked out afresh.`} link={link}>{boxes}</KeyCard>;
  return <KeyCard title="Safe to spend today" pill="On track" figure={rupees(s.safe)} compact={compact} line={compact ? (s.parts.spentToday > 0 ? `${rupees(s.parts.spentToday)} of ${rupees(s.allowance)} spent` : `A day, until ${dateMonth(v.next!)}`) : `${s.parts.spentToday > 0 ? `${rupees(s.parts.spentToday)} spent of today's ${rupees(s.allowance)}` : `Today's allowance until ${dateMonth(v.next!)}`}. A guide, not advice.`} link={link}>{boxes}</KeyCard>;
}
const WHERE: Record<SafeRow['group'], string> = { accounts: 'money/accounts/', cards: 'money/accounts/', bills: 'money/bills/', goals: 'money/goals/', 'set aside': 'money/goals/', loans: 'money/debts/' }, TITLE: Record<SafeRow['group'], string> = { accounts: 'In everyday accounts', cards: 'Card dues', bills: 'Bills before income', goals: 'Still planned for goals', 'set aside': 'Already set aside', loans: 'Loan payments before income' };
export function SafeSum() {
  const v = view(), s = v.safe, t = today.value, first = dayOf(t).allowance; useFirstLook(v);
  if (s.state === 'missing' || s.state === 'incomeDue') return <><Headline date={<a href={href('money')}>Money</a>} main="How it adds up." /><SafeCard /></>;
  const left = v.rows.reduce((n, r) => n + r.amount, 0), now = s.state === 'short' ? 0 : s.allowance, changed = first && first.allowance !== now ? partChanges(first.parts, dayParts(v, book(), t)) : [];
  const nameOf = (k: string): string => { const [g, id] = k.split(':') as [string, string]; return g === 'days' ? 'Days until income' : g === 'acc' || g === 'card' ? accountName(id) : (g === 'bill' ? store.find('bill', id)?.data.name : g === 'loan' ? store.find('debt', id)?.data.name : store.find('savingsGoal', id)?.data.name) ?? 'Something removed'; };
  const say = (c: { key: string; from: number; to: number }): string => (c.key === 'days' ? `Days until income: ${c.from} before, ${c.to} now` : c.from === 0 ? `${nameOf(c.key)} is new: ${rupees(Math.abs(c.to))}` : c.to === 0 ? `${nameOf(c.key)} is gone: it was ${rupees(Math.abs(c.from))}` : `${nameOf(c.key)} ${Math.abs(c.to) > Math.abs(c.from) ? 'rose' : 'fell'} by ${rupees(Math.abs(Math.abs(c.to) - Math.abs(c.from)))}`);
  return <><Headline date={<a href={href('money')}>Money</a>} main="How it adds up." second={s.state === 'short' ? `${rupees(s.short)} short.` : s.state === 'over' ? `${rupees(s.over)} over.` : `${rupees(s.safe)} safe today.`} />
    {changed.length > 0 && <Card title={`Today's allowance went from ${rupees(first!.allowance)} to ${rupees(now)}`}><ul class="stack-s">{changed.map(c => <li>{say(c)}.</li>)}</ul></Card>}
    <div class="g2 gap"><Card title="Added and taken off">{(Object.keys(TITLE) as SafeRow['group'][]).map(g => { const l = v.rows.filter(r => r.group === g); return l.length > 0 && <section key={g} aria-label={TITLE[g]}><div class="part">{TITLE[g]}</div><div class="rows">{l.map(r => <Item key={r.key} href={href(WHERE[g] + r.id)} title={r.name} detail={r.due ? `Due ${dateYear(r.due)}` : undefined} value={rupees(r.amount)} />)}</div></section>; })}
        <table class="data sum"><tbody><tr><th scope="row"><strong>Left until {dateMonth(v.next!)}</strong></th><td><strong>{rupees(left)}</strong></td></tr></tbody></table></Card>
      <div class="stack"><Card title="Per day">{s.state === 'short' ? <p>What is due is {rupees(s.short)} more than what is there, so there is no allowance.</p> : <table class="data"><tbody>
        {s.parts.spentToday !== 0 && <tr><th scope="row">Today's spending put back</th><td>{rupees(s.parts.spentToday)}</td></tr>}<tr><th scope="row">Shared over</th><td>{plural(s.parts.days, 'day')}</td></tr><tr><th scope="row">Allowance for today, in whole rupees</th><td>{rupees(s.allowance)}</td></tr><tr><th scope="row">Spent today</th><td>{rupees(-s.parts.spentToday)}</td></tr><tr><th scope="row"><strong>{s.state === 'over' ? 'Over' : 'Safe to spend'}</strong></th><td><strong>{rupees(s.state === 'over' ? s.over : s.safe)}</strong></td></tr></tbody></table>}</Card>
        {v.spent.length > 0 && <Card title="Spent today"><div class="rows">{v.spent.map(e => <Item key={e.id} onClick={() => openEntry(e.id)} title={e.note || 'Expense'} detail={accountName(e.from ?? e.to)} value={rupees(e.kind === 'refund' ? e.amount : -e.amount)} />)}</div></Card>}
        <Remind>A guide from what you have logged, not financial advice.</Remind></div></div></>;
}
