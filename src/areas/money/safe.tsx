// The key card and "How it adds up" (FR-MON-06).
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { Button, Card, Headline, Item, Remind } from '../../design/ui';
import { Icon } from '../../design/icon';
import { today } from '../../app/boot';
import { href } from '../../app/router';
import { dateMonth, dateYear, plural, rupeeColumn, rupees, wholeRupees } from '../../rules/format';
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
const sumOf = (rows: SafeRow[], ...g: SafeRow['group'][]): number => rows.filter(r => g.includes(r.group)).reduce((s, r) => s + r.amount, 0);
export interface SafeSay { state: SafeView['safe']['state']; label: string; figure: string; why: string }
/** Safe to spend in words. A shortfall has its own label and is never called safe to spend. */
export function safeSay(v: SafeView): SafeSay {
  const s = v.safe, state = s.state; switch (s.state) {
    case 'missing': return { state, label: 'Safe to spend today', figure: '', why: s.what === 'account' ? 'Add an everyday account to see it.' : 'Add your income date to see it.' };
    case 'incomeDue': return { state, label: 'Has your income arrived?', figure: '', why: `It was expected on ${dateMonth(s.expected)}.` };
    case 'short': return { state, label: `Short before ${dateMonth(s.before)}`, figure: wholeRupees(s.short, true), why: whyShort(v) };
    case 'over': return { state, label: "Over today's allowance", figure: wholeRupees(s.over, true), why: `Today's allowance was ${wholeRupees(s.allowance)}. Tomorrow is worked out afresh.` };
    default: return { state, label: 'Safe to spend today', figure: wholeRupees(s.safe), why: s.parts.spentToday > 0 ? `${rupees(s.parts.spentToday)} spent of today's ${rupees(s.allowance)}.` : `Today's allowance until ${dateMonth(v.next!)}.` };
  }
}
/** The largest thing that is taken off, against what is there. */
function whyShort(v: SafeView): string { const l: [string, number][] = [['Card dues', -sumOf(v.rows, 'cards')], ['Bills', -sumOf(v.rows, 'bills')], ['Loan payments', -sumOf(v.rows, 'loans')], ['Savings goals', -sumOf(v.rows, 'goals', 'set aside')]], top = l.sort((a, b) => b[1] - a[1])[0]!; return `${top[0]} of ${wholeRupees(top[1], true)}, with ${wholeRupees(sumOf(v.rows, 'accounts'))} in everyday accounts.`; }
/** The figure alone: on Today, and as the head of the statement. */
export function SafeFigure({ v }: { v: SafeView }) {
  const s = safeSay(v); useFirstLook(v);
  if (!s.figure) return <><p class="figlabel">{s.label}</p><p class="small muted">{s.why}</p><div class="actions foot"><Button small onClick={() => (v.safe.state === 'incomeDue' ? openIncomeDue() : v.safe.state === 'missing' && v.safe.what === 'account' ? openAccount() : openIncomePlan())}>{v.safe.state === 'incomeDue' ? 'Answer' : v.safe.state === 'missing' && v.safe.what === 'account' ? 'Add an account' : 'Add income date'}</Button></div></>;
  const bad = s.state === 'short' || s.state === 'over'; return <><p class={`figlabel ${bad ? 'over' : ''}`}>{bad && <Icon name="triangle-alert" small />}{s.label}</p><p class="figure">{s.figure}</p><p class="small muted">{s.why}</p></>;
}
/** Money's own picture: the sum as it is worked out, term by term. */
export function Statement() {
  const v = view(), s = v.safe; if (s.state === 'missing' || s.state === 'incomeDue') return <Card cls="figcard"><SafeFigure v={v} /></Card>;
  const acc = sumOf(v.rows, 'accounts'), bills = -sumOf(v.rows, 'bills'), loans = -sumOf(v.rows, 'loans'), goals = -sumOf(v.rows, 'goals', 'set aside'), cards = -sumOf(v.rows, 'cards'), left = acc - bills - loans - goals - cards, say = rupeeColumn([acc, bills, loans, goals, cards, left]), emi = store.all('debt').some(d => d.data.kind === 'cardEmi' && d.data.status !== 'closed');
  const row = (name: ComponentChildren, n: number, to: string) => <tr><th scope="row"><a href={href(to)}>{name}</a></th><td>{say(n)}</td></tr>;
  return <Card cls="figcard"><SafeFigure v={v} /><table class="data statement"><tbody>{row('Everyday accounts', acc, 'money/accounts')}{row('Less bills', bills, 'money/bills')}{loans > 0 && row('Less loan payments', loans, 'money/debts')}{row('Less savings goals', goals, 'money/goals')}{row(emi ? 'Less card dues, excluding EMI' : 'Less card dues', cards, 'money/debts')}<tr class="total"><th scope="row">{left < 0 ? 'Short' : `Left until ${dateMonth(v.next!)}`}</th><td>{say(Math.abs(left))}</td></tr>{s.state !== 'short' && <tr><th scope="row">Shared over {plural(s.parts.days, 'day')}{s.parts.spentToday > 0 ? ", with today's spending put back" : ''}</th><td>{rupees(s.allowance)}</td></tr>}</tbody></table>
    <a class="link" href={href('money/sum')}>See every item<Icon name="chevron-right" small /></a><p class="small muted">A guide from what you have logged, not advice.</p></Card>;
}
const WHERE: Record<SafeRow['group'], string> = { accounts: 'money/accounts/', cards: 'money/accounts/', bills: 'money/bills/', goals: 'money/goals/', 'set aside': 'money/goals/', loans: 'money/debts/' }, TITLE: Record<SafeRow['group'], string> = { accounts: 'In everyday accounts', cards: 'Card dues', bills: 'Bills before income', goals: 'Still planned for goals', 'set aside': 'Already set aside', loans: 'Loan payments before income' };
export function SafeSum() {
  const v = view(), s = v.safe, t = today.value, first = dayOf(t).allowance; useFirstLook(v);
  if (s.state === 'missing' || s.state === 'incomeDue') return <><Headline back={{ href: href('money'), name: 'Money' }} date="How it adds up" main="" /><Statement /></>;
  const left = v.rows.reduce((n, r) => n + r.amount, 0), now = s.state === 'short' ? 0 : s.allowance, changed = first && first.allowance !== now ? partChanges(first.parts, dayParts(v, book(), t)) : [];
  const nameOf = (k: string): string => { const [g, id] = k.split(':') as [string, string]; return g === 'days' ? 'Days until income' : g === 'acc' || g === 'card' ? accountName(id) : (g === 'bill' ? store.find('bill', id)?.data.name : g === 'loan' ? store.find('debt', id)?.data.name : store.find('savingsGoal', id)?.data.name) ?? 'Something removed'; };
  const say = (c: { key: string; from: number; to: number }): string => (c.key === 'days' ? `Days until income: ${c.from} before, ${c.to} now` : c.from === 0 ? `${nameOf(c.key)} is new: ${rupees(Math.abs(c.to))}` : c.to === 0 ? `${nameOf(c.key)} is gone: it was ${rupees(Math.abs(c.from))}` : `${nameOf(c.key)} ${Math.abs(c.to) > Math.abs(c.from) ? 'rose' : 'fell'} by ${rupees(Math.abs(Math.abs(c.to) - Math.abs(c.from)))}`);
  return <><Headline back={{ href: href('money'), name: 'Money' }} date="How it adds up" main={s.state === 'short' ? `${rupees(s.short)} short.` : s.state === 'over' ? `${rupees(s.over)} over.` : `${rupees(s.safe)} safe today.`} />
    {changed.length > 0 && <Card title={`Today's allowance went from ${rupees(first!.allowance)} to ${rupees(now)}`}><ul class="stack-s">{changed.map(c => <li>{say(c)}.</li>)}</ul></Card>}
    <div class="g2 gap"><Card title="Added and taken off">{(Object.keys(TITLE) as SafeRow['group'][]).map(g => { const l = v.rows.filter(r => r.group === g); return l.length > 0 && <section key={g} aria-label={TITLE[g]}><div class="part">{TITLE[g]}</div><div class="rows">{l.map(r => <Item key={r.key} href={href(WHERE[g] + r.id)} title={r.name} detail={r.due ? `Due ${dateYear(r.due)}` : undefined} value={rupees(r.amount)} />)}</div></section>; })}
        <table class="data sum"><tbody><tr><th scope="row"><strong>Left until {dateMonth(v.next!)}</strong></th><td><strong>{rupees(left)}</strong></td></tr></tbody></table></Card>
      <div class="stack"><Card title="Per day">{s.state === 'short' ? <p>What is due is {rupees(s.short)} more than what is there, so there is no allowance.</p> : <table class="data"><tbody>
        {s.parts.spentToday !== 0 && <tr><th scope="row">Today's spending put back</th><td>{rupees(s.parts.spentToday)}</td></tr>}<tr><th scope="row">Shared over</th><td>{plural(s.parts.days, 'day')}</td></tr><tr><th scope="row">Allowance for today, in whole rupees</th><td>{rupees(s.allowance)}</td></tr><tr><th scope="row">Spent today</th><td>{rupees(-s.parts.spentToday)}</td></tr><tr><th scope="row"><strong>{s.state === 'over' ? 'Over' : 'Safe to spend'}</strong></th><td><strong>{rupees(s.state === 'over' ? s.over : s.safe)}</strong></td></tr></tbody></table>}</Card>
        {v.spent.length > 0 && <Card title="Spent today"><div class="rows">{v.spent.map(e => <Item key={e.id} onClick={() => openEntry(e.id)} title={e.note || 'Expense'} detail={accountName(e.from ?? e.to)} value={rupees(e.kind === 'refund' ? e.amount : -e.amount)} />)}</div></Card>}
        <Remind>A guide from what you have logged, not financial advice.</Remind></div></div></>;
}
