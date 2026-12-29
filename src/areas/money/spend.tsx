// The month in pictures: what is left of the income, where the money went, and the budgets (5.4.1). All sums come from the same rules as the lists.
import { useState } from 'preact/hooks';
import { RingChart, type Part } from '../../design/charts';
import { Icon } from '../../design/icon';
import { Ring } from '../../design/ring';
import { colourVar } from '../../design/ui';
import { store, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { monthOf } from '../../rules/dates';
import { budgetRows, spentIn, sumsBetween, under, type Entry } from '../../rules/book';
import { spendingOf } from '../../rules/money';
import { monthRing } from '../../rules/dials';
import { monthLong, rupees, wholeRupees } from '../../rules/format';
import { categories, category, categoryName, history, topCategories } from './service';

/** The order in which a category without a free colour of its own takes one. */
const HUES = ['orange', 'teal', 'amber', 'blue', 'green', 'rose', 'slate', 'violet'];
/** Two categories may have been given the same colour. Side by side the later one takes the next free colour, always the same one, in every month and scene. */
export function hues(level: string[]): Map<string, string> { const m = new Map<string, string>(), used = new Set<string>(); for (const id of [...level].sort()) { const own = category(id)?.data.color, c = own && !used.has(own) ? own : HUES.find(x => !used.has(x)) ?? own ?? 'slate'; m.set(id, c); used.add(c); } return m; }
export const NO_CATEGORY = '-';
/** What was spent on each category between two days, the largest first. up: only the parts of this one. */
export function spendParts(e: Entry[], from: string, to: string, up?: string): Part[] {
  const cats = categories(true), level = up ? [up, ...cats.filter(c => c.data.parent === up).map(c => c.id)] : topCategories().map(c => c.id), hue = hues(level);
  // What has no category, or one that is gone, is named too: the ring and the sum of the month always agree.
  const all = level.map(id => ({ id, label: id === up ? `${categoryName(id)} (no sub-category)` : categoryName(id), colour: hue.get(id), value: spentIn(e, up ? new Set([id]) : under(cats, id), from, to) })), none = up ? 0 : e.reduce((n, x) => n + (x.date >= from && x.date <= to ? spendingOf(x) : 0), 0) - all.reduce((n, p) => n + p.value, 0);
  return [...all, ...(none > 0 ? [{ id: NO_CATEGORY, label: 'No category', colour: 'slate', value: none }] : [])].filter(p => p.value > 0).sort((a, b) => b.value - a.value);
}
export const folded = (parts: Part[]): Part[] => (parts.length > 7 ? [...parts.slice(0, 6), { id: '', label: 'The rest', colour: 'slate', value: parts.slice(6).reduce((s, p) => s + p.value, 0) }] : parts);
const monthName = (m: string): string => monthLong(m).split(' ')[0]!;

export function MonthCard() {
  const t = today.value, m = monthOf(t), s = sumsBetween(history(), `${m}-01`, t), r = monthRing(s);
  return <section class="deep monthcard" aria-label={`${monthName(m)} so far`}><h2>{monthName(m)} so far</h2>
    {r.kind === 'spent' ? <p class="deep-big"><b>{wholeRupees(s.spending, true)}</b><span>spent. No income recorded this month.</span></p> : <Ring share={r.kind === 'left' ? r.share : 0} size={180} w={14} colour="r-deep"><span class="mid"><b>{wholeRupees(r.kind === 'left' ? r.left : r.by, r.kind !== 'left')}</b><span>{r.kind === 'left' ? 'left over' : 'more than came in'}</span></span></Ring>}
    {r.kind !== 'spent' && <div class="two"><span><span>Income</span><b>{wholeRupees(s.income)}</b></span><span><span>Spent</span><b>{wholeRupees(s.spending, true)}</b></span></div>}{(s.bills > 0 || s.shared > 0) && <p class="ofthis">{[s.bills > 0 ? `${wholeRupees(s.bills, true)} of it bills` : '', s.shared > 0 ? `${wholeRupees(s.shared, true)} shared household` : ''].filter(Boolean).join(', ')}</p>}</section>;
}
/** The first press shows the amount in the middle, the second one opens the list with this category. */
export function WhereItWent() {
  const t = today.value, m = monthOf(t), e = history(), parts = spendParts(e, `${m}-01`, t), big = folded(parts), sum = parts.reduce((n, p) => n + p.value, 0), [pick, setPick] = useState<string | null>(null), on = big.find(p => p.id === pick);
  return <section class="card where" aria-label="Where it went"><div class="card-h"><h2>Where it went</h2></div>{parts.length ? <><RingChart what="Spending by category this month" parts={big} fmt={rupees} total={wholeRupees(on ? on.value : sum, true)} under={on ? on.label : 'spent'} picked={on ? pick : null} onPick={id => { if (id === null) go('money/list', pick && pick !== NO_CATEGORY ? { category: pick } : undefined); else setPick(id); }} /><p class="small muted">{on ? 'Press again to see its entries.' : 'Press one to see its amount.'}</p></> : <p class="muted">Nothing spent in {monthName(m)} yet.</p>}</section>;
}
/** A bar in the colour of its category. Over the limit it is the warning colour, with an icon and words. */
export function BudgetBar({ name, spent, limit, over, hue }: { name: string; spent: number; limit: number; over: number; hue: string }) {
  return <><span class={`bar tall ${over ? 'is-over' : ''}`} role="progressbar" aria-label={`${name} budget`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, limit > 0 ? spent / limit : 0) * 100)} aria-valuetext={over ? `${rupees(over)} over` : undefined}><i ref={e => { if (e) { e.style.transform = `scaleX(${limit > 0 ? Math.max(0, Math.min(1, spent / limit)) : 0})`; if (over) e.style.removeProperty('background'); else e.style.background = colourVar(hue); } }} /></span>{over > 0 && <span class="tiny over rowx"><Icon name="triangle-alert" small />{rupees(over)} over</span>}</>;
}
export const budgetHue = (id: string): string => { const top = topCategories().map(c => c.id), up = category(id)?.data.parent ?? id; return hues(top).get(up) ?? category(id)?.data.color ?? 'slate'; };
export function BudgetsCard() {
  const m = monthOf(today.value), rows = budgetRows(store.all('budget'), categories(true), history(), m); if (!rows.length) return null;
  return <section class="card budgets" aria-label="Budgets"><div class="card-h"><h2>Budgets</h2><a class="link" href={href('money/budgets')}>All budgets<Icon name="chevron-right" small /></a></div><div class="blist">{rows.map(r => <a key={r.category} href={href('money/list', { category: r.category })}><span class="rowx between"><span>{categoryName(r.category)}</span><span class="muted">{rupees(r.spent)} of {rupees(r.limit)}</span></span><BudgetBar name={categoryName(r.category)} spent={r.spent} limit={r.limit} over={r.over} hue={budgetHue(r.category)} /></a>)}</div></section>;
}
