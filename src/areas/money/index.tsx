// Money screens (15-Design-System, section 6).
import { useEffect, useRef, useState } from 'preact/hooks';
import { BalancePages, AccountsPage, CategoriesPage, DebtsPage, WorthPage } from './more';
import { IconButton, Button, Card, Empty, Headline, Item, Loading, openForms, ProgressBar, Remind, saidDate, Select, TextField, Menu, type MenuRow, Period, Segmented } from '../../design/ui';
import { ChartCard, RingChart, type Part } from '../../design/charts';
import { Icon } from '../../design/icon';
import { store, today } from '../../app/boot';
import { back, href, route, go } from '../../app/router';
import { AreaPage } from '../../app/nav';
import { addDays, addMonths, monthEnd, monthOf, diffDays } from '../../rules/dates';
import { dateMid, dateMonth, dateYear, monthLong, pct, plural, rupees, rupeeColumn } from '../../rules/format';
import { budgetRows, emisToBill, goalState, heldIn, isAsset, spentIn, sumsBetween, under, unpaidBills, unpaidLoans, type DueItem, type Entry, worthOn } from '../../rules/book';
import { spendingOf } from '../../rules/money';
import { save as saveIt, useTypes } from '../shared/data';
import { here } from '../shared/sheets';
import { dropAct, openBulk } from '../shared/parts';
import { PeoplePage } from './people';
import { ForecastPage } from './forecast';
import { ImportPage } from './import';
import { AheadPage, GoalAhead } from './ahead';
import { TaxPapers, Valuables } from './papers';
import { QuickExpenses } from './often';
import { SafeSum, Statement } from './safe';
import { BillGroups } from './due';
import { Banner } from '../shared/art';
import { AddHere } from '../shared/parts';
import { project } from '../../rules/ahead';
import { MODULES } from '../../app/map';
import { GroupRows } from '../system/areas';
import type { BillData } from '../../data/schema.gen';
import { openAccount, openAdd, openEmi, openEntry, openGoalMoney } from './forms';
import { openBill, openBudget, openGoal } from './more-forms';
import { openAllocation, openDelete } from './fix';
import { accountName, accounts, assetValue, book, categories, category, categoryName, categoryOptions, history, MONEY_TYPES, placeName, topCategories, view, duesUntil, byDay, balanceNow } from './service';

export const Page = AreaPage;
export const entryName = (t: Entry): string => t.note?.trim() || (t.kind === 'transfer' ? `To ${accountName(t.to)}` : ({ income: 'Income', refund: 'Refund', adjustment: 'Balance correction', invest: 'Invested', divest: 'Taken out', loanIn: 'Loan received', loanPayment: 'Loan payment', emiBill: 'EMI billed' } as Record<string, string>)[t.kind] ?? categoryName(t.category));
const plus = (t: Entry): boolean => ['income', 'refund', 'divest', 'loanIn'].includes(t.kind);
export function EntryRow({ t, onCategory }: { t: Entry; onCategory?: boolean }) {
  const c = category(t.category), from = (t.from ? accountName(t.from) : '') + (t.kind === 'transfer' ? ` to ${accountName(t.to)}` : t.from ? '' : t.to ? accountName(t.to) : '');
  return <Item onClick={() => openEntry(t.id)} icon={t.kind === 'transfer' ? 'arrow-left-right' : c?.data.icon as 'tag' ?? (plus(t) ? 'banknote' : 'receipt-indian-rupee')} colour={c?.data.color} title={entryName(t)} detail={[onCategory !== false && c ? c.data.name : '', from, t.shared ? 'Shared' : '', ['transfer', 'invest', 'divest', 'adjustment'].includes(t.kind) ? 'Not spending' : ''].filter(Boolean).join(', ')} value={`${plus(t) ? '+' : ''}${rupees(t.amount)}`} />;
}
export const sorted = (e: Entry[]): Entry[] => [...e].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);

export function Money({ parts }: { parts: string[] }) {
  const ready = useTypes(MONEY_TYPES); if (!ready) return <Loading />; const [p, id] = parts;
  if (!accounts().length && !accounts(true).length && !['categories', 'accounts'].includes(p ?? '')) return <Welcome />;
  switch (p) {
    case 'list': return <Transactions />; case 'budgets': return <Budgets />; case 'bills': return <Bills id={id} />; case 'goals': return <Goals id={id} />; case 'debts': return <DebtsPage id={id} />; case 'worth': return <WorthPage id={id} />; case 'accounts': return <AccountsPage id={id} />; case 'check': return <BalancePages />; case 'categories': return <CategoriesPage />; case 'sum': return <SafeSum />; case 'people': return <PeoplePage id={id} />; case 'forecast': return <ForecastPage />; case 'import': return <ImportPage />; case 'calendar': case 'runway': case 'whatif': case 'commitments': return <AheadPage page={p} id={id} />; case 'tax': return <TaxPapers />; case 'things': return <Valuables />;
    case 'entry': return <EntryPage id={id ?? ''} />; default: return <Overview />;
  }
}
const Welcome = () => <Page at="money" main="Let's set up money." second="It takes three steps."><Card><ol class="steps"><li><div class="stack-s"><span>Add the account you use every day, with its balance now.</span><Button kind="main" onClick={() => openAccount()}>Add an account</Button></div></li><li><span>Add your income date, under Accounts.</span></li><li><span>Add your bills. Then "safe to spend" can work.</span></li></ol><Remind>Don't enter card numbers, PINs or passwords.</Remind></Card></Page>;
function EntryPage({ id }: { id: string }) {
  const t = store.find('txn', id), there = Boolean(t && t.deletedAt === null), opened = useRef(false); useEffect(() => { if (there && !opened.current && here() === `money/entry/${id}`) { opened.current = true; openEntry(id); } }, [there]); void openForms.value;
  return there ? <Transactions /> : <><Headline main="Not found." /><Empty action={<Button onClick={() => back('money')}>Go back</Button>}>This entry is not here any more. It may be in the bin.</Empty></>;
}

// ---------- overview ----------
/** Everything that comes before the next income, in order. */
export function comingUp(to: string): DueItem[] { const b = book(); return [...unpaidBills(b, to), ...unpaidLoans(b, to)].sort((a, c) => a.due.localeCompare(c.due)); }
/** Type it in one line; the form opens with what was understood. */
function OneLine() { const [v, set] = useState(''), go = (): void => { openAdd(v.trim() ? { line: v.trim() } : {}); set(''); }; return <Card title="Quick add"><form class="rowx" onSubmit={e => { e.preventDefault(); go(); }}><input class="in grow" aria-label="Type an expense" placeholder="For example: coffee 150" value={v} maxLength={200} enterKeyHint="next" onInput={e => set(e.currentTarget.value)} /><Button type="submit">Add</Button></form><QuickExpenses /></Card>; }
/** What is due before the next income, or first after it. Never "paid": only that nothing is due. */
export function dueLine(t: string): string {
  const v = view(), next = v.next && v.next > t ? v.next : null, until = next ? addDays(next, -1) : addDays(t, 30), before = duesUntil(until), sum = (l: DueItem[]): string => rupees(l.reduce((n, d) => n + d.amount, 0)); if (before.length) return `${sum(before)} due ${next ? `before ${dateMonth(next)}` : 'in the next 30 days'}.`;
  const later = byDay(duesUntil(addDays(t, 62)))[0]; return `Nothing due ${next ? `before ${dateMonth(next)}` : 'in the next 30 days'}.${later ? ` ${rupees(later.total)} due ${later.due === next ? 'that day' : `on ${dateMonth(later.due)}`}.` : ''}`;
}
/** Until the next income, and the first day something is due after it. */
function dueSoon(t: string): DueItem[] { const v = view(), next = v.next && v.next > t ? v.next : null, l = duesUntil(next ? addDays(next, -1) : addDays(t, 30)); return l.length ? l : byDay(duesUntil(addDays(t, 62)))[0]?.list ?? []; }
const STATUS: Record<string, () => string> = {
  'money/list': () => { const t = today.value, n = sumsBetween(history(), `${monthOf(t)}-01`, t).spending; return n ? `${rupees(n)} this month` : ''; }, 'money/bills': () => { const n = duesUntil(addDays(today.value, 7)).length; return n ? `${n} due in 7 days` : ''; }, 'money/goals': () => { const l = store.all('savingsGoal'), done = l.filter(g => !goalState(g, store.all('allocation'), view().period).left).length; return l.length ? `${done} of ${l.length} reached` : ''; },
  'money/accounts': () => { const b = balanceNow(), l = accounts().filter(a => a.data.type !== 'card'); return l.length ? rupees(l.reduce((s, a) => s + (b[a.id] ?? 0), 0)) : ''; }, 'money/worth': () => rupees(worthOn(book(), today.value).total),
};
function Overview() {
  const t = today.value, b = book(), e = history(), m = monthOf(t), from = `${m}-01`, sums = sumsBetween(e, from, t), due = dueSoon(t), emis = emisToBill(b, t), any = e.some(x => x.date >= from && x.date <= t);
  return <Page at="money" main={dueLine(t)}><Banner name="money" /><div class="cols two">
    <div class="stack"><Statement />{emis.map(x => <Card key={x.id + x.due} title="Card EMI"><Item icon="credit-card" title={`Was the EMI for ${x.name} billed?`} detail={`${rupees(x.amount)} on ${accountName(x.card)}, statement of ${dateMid(x.due)}`}><Button small onClick={() => openEmi(x)}>Yes, billed</Button></Item></Card>)}
      {due.length > 0 && <Card title="Bills"><BillGroups list={due} /></Card>}</div>
    <div class="stack"><OneLine /><Card title={monthLong(m)}>{any ? <Sums s={sums} /> : <p class="muted">Nothing recorded in {monthLong(m).split(' ')[0]}.</p>}</Card>
      <Card title="In Money"><nav aria-label="In Money"><GroupRows groups={MODULES[1]!.groups.slice(1)} say={STATUS} /></nav></Card></div></div></Page>;
}
export const Sums = ({ s }: { s: ReturnType<typeof sumsBetween> }) => { const say = rupeeColumn([s.income, s.spending, s.bills, s.shared, s.kept]); return <table class="data"><tbody><tr><th scope="row">Income</th><td>{say(s.income)}</td></tr><tr><th scope="row">Spending</th><td>{say(s.spending)}</td></tr>{s.bills > 0 && <tr><th scope="row">Of this, bills</th><td>{say(s.bills)}</td></tr>}{s.shared > 0 && <tr><th scope="row">Shared household</th><td>{say(s.shared)}</td></tr>}<tr class="total"><th scope="row">Kept</th><td>{say(s.kept)}</td></tr></tbody></table>; };

// ---------- transactions ----------
/** Bill payments, transfers and balance corrections keep their own rules, so only plain entries are offered. */
const bulkMoney = (l: Entry[]): void => openBulk('Change several entries', () => l.filter(e => ['expense', 'refund', 'income'].includes(e.kind) && !e.billId && !e.goalId && !e.id.startsWith('txn_income_')).map(e => ({ id: e.id, title: entryName(e), detail: `${dateMid(e.date)} · ${categoryName(e.category)}`, value: rupees(e.amount) })), [{ label: 'Category', ask: categoryOptions(), ops: (id, category) => (store.find('txn', id)?.data.kind === 'income' ? null : { edit: id, change: ((d: object) => ({ ...d, category })) as never }) }, { label: 'Day', ask: 'date', ops: (id, day) => ({ edit: id, day, change: ((d: object) => d) as never }) }, { label: 'Shared', ops: id => ({ edit: id, change: ((d: object) => ({ ...d, shared: true })) as never }) }, dropAct]);
function Transactions() {
  const q = route.value.query, t = today.value, [month, setMonth] = useState(monthOf(t)), [text, setText] = useState(''), [acc, setAcc] = useState(q.get('account') ?? ''), [cat, setCat] = useState(q.get('category') ?? ''), [shared, setShared] = useState(q.get('shared') === '1'), [recat, setRecat] = useState(false), [more, setMore] = useState(100), [find, setFind] = useState(false), [tools, setTools] = useState(Boolean(acc || cat || shared)), thisMonth = monthOf(t), field = useRef<HTMLDivElement>(null);
  const cats = categories(true), from = month ? `${month}-01` : '2000-01-01', to = month ? monthEnd(month) : '9999-12-31', words = text.toLowerCase().split(/\s+/).filter(Boolean), ids = cat ? under(cats, cat) : null, base = history().filter(e => e.date >= from && e.date <= to && (!acc || e.from === acc || e.to === acc) && (!shared || e.shared) && words.every(w => `${entryName(e)} ${categoryName(e.category)} ${rupees(e.amount)} ${e.amount / 100}`.toLowerCase().includes(w)));
  const list = sorted(base.filter(e => !ids || ids.has(e.category ?? ''))), spent = list.reduce((s, e) => s + spendingOf(e), 0), up = cat && category(cat)?.data.parent ? category(cat)!.data.parent! : cat, level = up ? [up, ...cats.filter(c => c.data.parent === up).map(c => c.id)] : topCategories().map(c => c.id);
  // Two categories may have been given the same colour. Side by side in one ring the later one takes the next free colour, always the same one.
  const HUES = ['blue', 'orange', 'teal', 'violet', 'amber', 'rose', 'green', 'slate'], hue = new Map<string, string>(), used = new Set<string>(); for (const id of [...level].sort()) { const own = category(id)?.data.color, c = own && !used.has(own) ? own : HUES.find(x => !used.has(x)) ?? own ?? 'slate'; hue.set(id, c); used.add(c); }
  const parts: Part[] = level.map(id => ({ id, label: id === up ? `${categoryName(id)} (no sub-category)` : categoryName(id), colour: hue.get(id), value: spentIn(base, up ? new Set([id]) : under(cats, id), from, to) })).filter(p => p.value > 0).sort((a, b) => b.value - a.value), big = parts.length > 7 ? [...parts.slice(0, 6), { id: '', label: 'The rest', colour: 'slate', value: parts.slice(6).reduce((s, p) => s + p.value, 0) }] : parts, days = [...new Set(list.slice(0, more).map(e => e.date))];
  return <Page at="money/list" main={!list.length ? '' : `${rupees(spent)} spent${month === monthOf(t) ? ' this month' : month ? ` in ${monthLong(month)}` : ' in all'}.`} second={cat ? `${categoryName(cat)}.` : shared ? 'Shared only.' : undefined}><div class="cols two"><div class="stack">
    <div class="toolrow"><Period label={month ? monthLong(month) : 'All time'} onBack={() => setMonth(monthOf(addMonths(`${month || thisMonth}-01`, -1)))} onNext={month && month < thisMonth ? () => setMonth(monthOf(addMonths(`${month}-01`, 1))) : null} now={month === thisMonth ? null : { name: 'This month', go: () => setMonth(thisMonth) }} /><span class="rowx"><IconButton label="Search transactions" icon="search" aria-expanded={find} onClick={() => { setFind(!find); if (find) setText(''); else setTimeout(() => field.current?.querySelector('input')?.focus(), 0); }} /><IconButton label="Filter and tools" icon="filter" aria-expanded={tools} aria-pressed={Boolean(acc || cat || shared)} onClick={() => setTools(!tools)} /></span></div>
    {find && <div ref={field}><TextField label="Search" type="text" value={text} onValue={setText} placeholder="Note, category or amount" /></div>}
    {tools && <Card title="Filter and tools"><div class="stack"><div class="g2"><Select label="Account" none="All" value={acc} onValue={setAcc} options={[...accounts(), ...accounts(true)].map(a => [a.id, a.data.name])} /><Select label="Category" none="All" value={cat} onValue={setCat} options={categoryOptions()} /></div><div class="chips"><button type="button" class="chip" aria-pressed={!month} onClick={() => setMonth(month ? '' : thisMonth)}>All time</button><button type="button" class="chip" aria-pressed={shared} onClick={() => setShared(!shared)}>Shared only</button><button type="button" class="chip" aria-pressed={recat} onClick={() => setRecat(!recat)}>Change categories</button><button type="button" class="chip" disabled={!list.length} onClick={() => bulkMoney(list)}>Choose several</button>{(acc || cat || shared || text) && <button type="button" class="chip" onClick={() => { setAcc(''); setCat(''); setShared(false); setText(''); }}>Clear filters</button>}</div></div></Card>}
    {days.map(d => <Card key={d} title={saidDate(d, t)} aside={rupees(list.filter(e => e.date === d).reduce((s, e) => s + spendingOf(e), 0))}><div class="rows">{list.slice(0, more).filter(e => e.date === d).map(e => <div key={e.id}><EntryRow t={e} />{recat && (e.kind === 'expense' || e.kind === 'refund') && <select class="in recat" aria-label={`Category of ${entryName(e)}, ${rupees(e.amount)}`} value={e.category ?? ''} onChange={x => { const c = x.currentTarget.value; void saveIt(store.edit('txn', e.id, y => ({ ...y, category: c })), `${entryName(e)}: ${categoryName(c)}.`); }}>{!e.category && <option value="">None</option>}{categoryOptions().map(([v, l]) => <option value={v}>{l}</option>)}</select>}</div>)}</div></Card>)}
    {!list.length && <Card><Empty>{text || acc || cat || shared ? 'No match.' : `Nothing recorded${month ? ` in ${monthLong(month).split(' ')[0]}` : ''}.`}</Empty></Card>}<AddHere items={[{ label: 'Add an expense', run: () => openAdd() }]} empty={!list.length} />{list.length > more && <Button onClick={() => setMore(more + 200)}>Show older</Button>}</div>
    {list.length > 0 && <div class="stack"><ChartCard question="Where did the money go?" few={!parts.length && 'No spending to show here.'} answer={parts.length ? `${parts[0]!.label} took the largest part: ${rupees(parts[0]!.value)}.` : ''} head={['Category', 'Spent']} rows={parts.map(p => [p.label, rupees(p.value)])}><RingChart what="Spending by category" parts={big} fmt={rupees} total={rupees(parts.reduce((s, p) => s + p.value, 0))} picked={cat || null} onPick={id => { if (id !== '') setCat(id ?? ''); }} /></ChartCard><Card title={month ? monthLong(month) : 'In all'}><Sums s={sumsBetween(list, from, to)} /></Card></div>}</div></Page>;
}

// ---------- budgets ----------
function Budgets() {
  const t = today.value, [month, setMonth] = useState(monthOf(t)), rows = budgetRows(store.all('budget'), categories(true), history(), month), fine = rows.filter(r => !r.over).length;
  return <Page at="money/budgets" main={rows.length ? `${fine} of ${rows.length} budgets ${rows.length === 1 ? 'is' : 'are'} on track.` : ''}><div class="stack"><Period label={monthLong(month)} onBack={() => setMonth(monthOf(addMonths(`${month}-01`, -1)))} onNext={() => setMonth(monthOf(addMonths(`${month}-01`, 1)))} now={month === monthOf(t) ? null : { name: 'This month', go: () => setMonth(monthOf(t)) }} /><AddHere items={[{ label: 'Add a budget', run: () => openBudget(null, month) }]} empty={!rows.length} />
    <div class="cols even">{rows.map(r => <Card key={r.category} title={categoryName(r.category)} aside={<Button small onClick={() => openBudget(r.category, month)} aria-label={`Change ${categoryName(r.category)} limit`}>Change</Button>}><p class="strong">{rupees(r.spent)} of {rupees(r.limit)}</p><ProgressBar label={`${categoryName(r.category)} budget`} value={r.spent} max={r.limit} overText={`${rupees(r.over)} over`} />{!r.over && <p class="small muted">{rupees(r.left)} left{r.only ? ' · only this month' : ''}</p>}<a class="link" href={href('money/list', { category: r.category })}>See entries</a></Card>)}</div>{!rows.length && <Empty>Set a monthly limit for a category, and see what is left.</Empty>}</div></Page>;
}

// ---------- bills ----------
const perMonth = (d: BillData): number => d.amount * ({ monthly: 1, weekly: 52 / 12, quarterly: 1 / 3, yearly: 1 / 12, daily: 30 }[d.rule.freq]);
function Bills({ id }: { id?: string }) {
  const t = today.value, b = book(), v = view(), one = store.find('bill', id), next = v.next && v.next > t ? v.next : null, split = next ?? addDays(t, 31), paid = sorted(history().filter(e => e.billId)).slice(0, 12), live = b.bills.filter(x => !x.data.archived).sort((x, y) => x.data.name.localeCompare(y.data.name)), monthly = live.reduce((s, x) => s + Math.round(perMonth(x.data)), 0), subs = live.filter(x => x.data.subscription);
  if (id && one && one.deletedAt === null) { const mine = sorted(history().filter(e => e.billId === id)); return <Page at="money/bills" date={<a href={href('money/bills')}>Bills</a>} main={`${one.data.name}.`} second={`${rupees(one.data.amount)}${one.data.variable ? ', about' : ''}.`}><div class="g2"><Card title="Next due"><p>{unpaidBills({ bills: [one], txns: b.txns }, addDays(t, 400))[0] ? dateYear(unpaidBills({ bills: [one], txns: b.txns }, addDays(t, 400))[0]!.due) : 'No more due'}</p>{one.data.notes && <p class="prewrap small">{one.data.notes}</p>}<div class="actions"><Button icon="pen-line" onClick={() => openBill(id)}>Edit</Button><Button icon="trash-2" kind="danger" onClick={() => openDelete('bill', id)}>Delete</Button><a class="btn" href={href(`history/${id}`)}>Earlier versions</a></div></Card><Card title="Recorded payments">{mine.length ? <div class="rows">{mine.map(e => <EntryRow key={e.id} t={e} />)}</div> : <Empty>No payment recorded.</Empty>}</Card></div></Page>; }
  const say = rupeeColumn(live.map(x => x.data.amount)), [only, setOnly] = [route.value.query.get('show') === 'subscriptions', (v: string): void => go('money/bills', v ? { show: v } : {})], shown = only ? subs : live, dues = duesUntil(addDays(split, 31)).filter(d => !only || subs.some(x => x.id === d.id)), CYCLE = { monthly: 'Monthly', weekly: 'Weekly', quarterly: 'Every three months', yearly: 'Yearly', daily: 'Daily' };
  return <Page at="money/bills" main={dueLine(t)}><AddHere items={[{ label: 'Add a bill', run: () => openBill() }]} empty={!live.length} />{live.length > 0 && <div class="cols two"><div class="stack">{subs.length > 0 && <div class="filters"><Segmented label="Show" value={only ? 'subscriptions' : ''} onValue={setOnly} options={[['', 'All bills'], ['subscriptions', 'Subscriptions']]} /></div>}
      <Card title="Due">{dues.length ? <BillGroups list={dues} first={8} /> : <p class="muted">Nothing due until {dateMonth(addDays(split, 31))}.</p>}</Card>
      <Card title={only ? 'Subscriptions' : 'All bills'} aside={`${rupees(only ? Math.round(shown.reduce((n, x) => n + perMonth(x.data), 0)) : monthly)} a month`}><div class="rows">{shown.map(x => { const nextDue = unpaidBills({ bills: [x], txns: b.txns }, addDays(t, 400))[0]?.due; return <Item key={x.id} href={href(`money/bills/${x.id}`)} title={x.data.name} detail={[CYCLE[x.data.rule.freq], nextDue ? `next ${dateMid(nextDue)}` : ''].filter(Boolean).join(', ')} value={say(x.data.amount)} />; })}</div></Card></div>
    <div class="stack"><Card title="Recorded payments">{paid.length ? <div class="rows">{paid.map(e => <EntryRow key={e.id} t={e} onCategory={false} />)}</div> : <p class="muted">Nothing recorded yet.</p>}</Card></div></div>}</Page>;
}

// ---------- savings goals ----------
function Goals({ id }: { id?: string }) {
  const all = store.all('savingsGoal'), allocs = store.all('allocation'), from = view().period, one = all.find(g => g.id === id);
  if (one) { const mine = allocs.filter(a => a.data.goalId === one.id).sort((a, b) => b.day!.localeCompare(a.day!) || b.createdAt - a.createdAt), names: Record<string, string> = { setAside: 'Set aside', release: 'Taken from here', moved: 'Moved to savings', spent: 'Spent' }; return <Page at="money/goals" title={one.data.name} main=""><div class="g2"><div class="stack"><GoalCard g={one} open /><GoalAhead key={one.id} id={one.id} /></div><Card title="History">{mine.length ? <div class="rows">{mine.map(a => <Item key={a.id} onClick={() => (a.data.txnId && store.find('txn', a.data.txnId)?.deletedAt === null ? openEntry(a.data.txnId) : openAllocation(a.id))} title={names[a.data.kind] ?? a.data.kind} detail={`${dateYear(a.day!)}${a.data.account ? `, ${placeName(a.data.account)}` : ''}`} value={`${a.data.kind === 'setAside' ? '+' : a.data.kind === 'moved' ? '' : '−'}${rupees(a.data.amount)}`} />)}</div> : <Empty>Nothing yet.</Empty>}</Card></div></Page>; }
  const st = all.map(g => ({ g, s: goalState(g, allocs, from) })), done = st.filter(x => !x.s.left || x.g.data.status === 'done'), open = st.filter(x => !done.includes(x)), saved = st.reduce((n, x) => n + Math.max(0, x.s.saved), 0);
  return <Page at="money/goals" main={all.length ? `${rupees(saved)} saved. ${done.length} of ${plural(all.length, 'goal')} reached.` : ''}><AddHere items={[{ label: 'Add a savings goal', run: () => openGoal() }]} empty={!all.length} /><div class="cols even">{open.map(x => <GoalCard key={x.g.id} g={x.g} />)}</div>{done.length > 0 && <div class="gap"><Card title="Reached"><div class="rows">{done.map(x => <Item key={x.g.id} href={href(`money/goals/${x.g.id}`)} icon="check" title={x.g.data.name} detail={x.g.data.status === 'done' ? 'Finished' : 'Goal reached'} value={rupees(x.s.saved)} />)}</div></Card></div>}</Page>;
}
function GoalCard({ g, open }: { g: ReturnType<typeof store.all<'savingsGoal'>>[number]; open?: boolean }) {
  const s = goalState(g, store.all('allocation'), view().period), held = Object.entries(s.reserved).filter(([, v]) => v > 0), plan = Math.max(0, s.plannedNow - s.inPeriod), done = g.data.status === 'done', p = project(s.saved, g.data.target, g.data.planned ?? 0, g.data.date, today.value), months = g.data.date ? Math.max(1, Math.round(diffDays(today.value, g.data.date) / 30.44)) : 0;
  const more: MenuRow[] = [...(held.length || !done ? [{ label: 'Move', note: 'From where it is kept to another account or investment', onClick: () => openGoalMoney(g.id, 'move') }, { label: 'Spend', note: 'Records the expense and takes it from the goal', onClick: () => openGoalMoney(g.id, 'spend') }] : []), ...(held.length ? [{ label: 'Release', note: 'Back to everyday money. The goal goes down', onClick: () => openGoalMoney(g.id, 'release') }] : []), { label: 'Edit', onClick: () => openGoal(g.id) }, { label: done ? 'Open again' : 'Finish', note: done ? undefined : 'Closes the goal and keeps its history', onClick: () => void saveIt(store.edit('savingsGoal', g.id, d => ({ ...d, status: done ? 'active' : 'done' })), done ? 'Open again.' : 'Finished. Well saved.') }, { label: 'Delete', danger: true, onClick: () => openDelete('savingsGoal', g.id) }];
  return <Card title={open ? undefined : <a class="plainlink" href={href(`money/goals/${g.id}`)}>{g.data.name}</a>} aside={open ? undefined : <Menu small label={`More for ${g.data.name}`} items={more} />}><div class="stack-s"><div class="rowx between"><p><strong>{rupees(s.saved)}</strong> of {rupees(g.data.target)}</p><span class="amt">{s.left ? pct(s.share) : 'Goal reached'}</span></div><ProgressBar label={`${g.data.name} saved`} value={s.saved} max={g.data.target} />
    {s.left > 0 && !done && (p.needed ? <p class="small muted">About {rupees(Math.ceil(p.needed / 10000) * 10000)} a month over {plural(months, 'month')} to be there by {dateYear(g.data.date!)}. An estimate.</p> : g.data.date ? <p class="small muted">By {dateYear(g.data.date)}.</p> : null)}{g.data.planned && s.left > 0 ? <p class="small muted">{plan ? `${rupees(plan)} of ${rupees(g.data.planned)} still planned this period.` : 'The planned amount is in for this period.'}</p> : null}{held.length > 0 && <p class="small muted">Set aside: {held.map(([a, v]) => `${rupees(v)} in ${placeName(a)}`).join(', ')}.</p>}{held.filter(([a]) => isAsset(a) && heldIn(store.all('allocation'), a) > assetValue(a)).map(([a]) => <p key={a} class="small warn"><Icon name="triangle-alert" small cls="inl" /> {placeName(a)} is worth {rupees(assetValue(a))} now, less than what is set aside in it.</p>)}
    <div class="actions start foot">{!done && s.left > 0 && <Button small icon="plus" onClick={() => openGoalMoney(g.id, 'aside')}>Add money<span class="vh"> to {g.data.name}</span></Button>}{open && <Menu label={`More for ${g.data.name}`} items={more} />}</div></div></Card>;
}
