// What is due: one row and one group, the same on Today, in the bell's sheet, in the calendar and under Bills.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Menu, RecordRow, ShowMore, type MenuRow } from '../../design/ui';
import type { DueItem } from '../../rules/book';
import { diffDays } from '../../rules/dates';
import { dateMid, plural, rupeeColumn } from '../../rules/format';
import { store, today } from '../../app/boot';
import { save } from '../shared/data';
import { accountName, byDay, commit, defaultAccount, isEveryday, payOps } from './service';
import { openPay } from './forms';
import { openBill, openDebt } from './more-forms';
import { openSkip } from './skip';

/** One press records the payment as planned, and Undo takes it back whole. When the amount changes each time, a loan has interest to split or no account is known, it asks first. */
export function markPaid(d: DueItem): void {
  const from = d.account ?? defaultAccount(), card = store.find('account', from)?.data.type === 'card'; if (d.variable || d.kind === 'loan' || !from || (card && !d.account)) { openPay(d); return; }
  void save(commit(payOps(d, { amount: d.amount, from, day: today.value })), `${d.name} paid from ${accountName(from)}.`);
}
const lateWords = (d: DueItem): string => { const n = diffDays(d.due, today.value); return n > 0 ? `${plural(n, 'day')} late` : ''; };
export function BillRow({ d, say, later = [], showDay }: { d: DueItem; say: (n: number) => string; later?: MenuRow[]; showDay?: boolean }) {
  const off = d.account !== null && !isEveryday(d.account) ? `on ${accountName(d.account)}` : '', open = (): void => (d.kind === 'loan' ? openDebt(d.id) : openBill(d.id));
  return <RecordRow check={`Mark ${d.name} paid`} onCheck={() => markPaid(d)} onClick={open} title={d.name} detail={[showDay ? dateMid(d.due) : '', lateWords(d), d.kind === 'loan' ? 'Loan payment' : '', d.variable ? 'amount changes' : '', off].filter(Boolean).join(', ') || undefined} value={say(d.amount)} after={<Menu small label={`More for ${d.name}`} items={[{ label: 'Pay another way', note: 'Other amount, account or day', onClick: () => openPay(d) }, ...later, ...(d.kind === 'bill' ? [{ label: 'Not needed this time', note: 'Leaves the list, no expense is made', onClick: () => openSkip(d) }] : []), { label: 'Edit', onClick: open }]} />} />;
}
/** One heading for each day: how many, when, and what they come to. */
export function BillGroups({ list, first = 5, max, later, foot }: { list: DueItem[]; first?: number; /** Counted by the caller, who has the button for the rest. */ max?: number; later?: (d: DueItem) => MenuRow[]; foot?: ComponentChildren }) {
  const [all, setAll] = useState(false), days = byDay(list), t = today.value; let left = max ?? (all || list.length <= first + 1 ? Infinity : first);
  return <>{days.map(g => { if (left <= 0) return null; const show = g.list.slice(0, left), say = rupeeColumn([...g.list.map(d => d.amount), g.total]); left -= show.length; return <section class="grp" key={g.due} aria-label={`Due ${dateMid(g.due)}`}><h3 class="grp-h"><span>{plural(g.list.length, g.list.every(d => d.kind === 'loan') ? 'payment' : 'bill')} {g.due < t ? 'since' : 'due'} {g.due === t ? 'today' : dateMid(g.due)}</span><span class="amt">{say(g.total)}</span></h3>{show.map(d => <BillRow key={d.id + d.due} d={d} say={say} later={later?.(d)} />)}</section>; })}
    {max === undefined && list.length > first + 1 && <ShowMore n={list.length - first} open={all} onToggle={() => setAll(!all)} />}{foot}</>;
}
