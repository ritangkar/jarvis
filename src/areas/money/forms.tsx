// Money forms. There is no mic anywhere in this area (FR-SYS-12).
import { useEffect, useRef, useState } from 'preact/hooks';
import { AmountField, Button, DateField, Empty, Err, NumberField, Remind, Segmented, Select, Sheet, Switch, TextField } from '../../design/ui';
import type { AccountData, TxnData } from '../../data/schema.gen';
import type { Fx, Link } from '../../data/shapes';
import type { Op } from '../../data/store';
import { newId } from '../../data/store';
import { store, today } from '../../app/boot';
import { addDays, monthDay } from '../../rules/dates';
import { dateMonth, dateYear, rupees } from '../../rules/format';
import { isAsset, matchIncome, twinId, type DueItem } from '../../rules/book';
import { freeNow, hasTwin, PlaceSelect } from './fix';
import { openAsset } from './more-forms';
import { guess, OTHER } from '../../rules/keywords';
import { parseExpense } from '../../rules/parse';
import { QuickExpenses } from './often';
import { closeSheet, openSheet } from '../shared/sheets';
import { badLink, cleanLinks, LinksEditor, More, useForm } from '../shared/form';
import { trySave, useTypes } from '../shared/data';
import { FxField } from '../shared/parts';
import { sayFx } from '../../rules/ahead';
import { accountName, accounts, asideOps, balanceNow, categories, categoryOptions, checkOps, commit, defaultAccount, defaultOps, emiOp, goalNow, history, incomeOps, assets, moveAssetOps, moveOps, payOps, placeName, releaseOps, removeOps, spendAssetOps, spendOps, txnOp, TYPE_NAMES, view, wasCommitted } from './service';

export const AccountSelect = ({ label = 'Account', value, onValue, not, only, hint, error }: { label?: string; value: string; onValue: (v: string) => void; not?: string; only?: (id: string) => boolean; hint?: string; error?: string | null }) =>
  <Select label={label} value={value} onValue={onValue} none="Choose" hint={hint} error={error} options={accounts().filter(a => a.id !== not && (!only || only(a.id))).map(a => [a.id, a.data.name])} />;
export const CategorySelect = ({ label = 'Category', value, onValue, none = 'Choose, or leave as Other', hint }: { label?: string; value: string; onValue: (v: string) => void; none?: string; hint?: string }) => <Select label={label} value={value} onValue={onValue} none={none} hint={hint} options={categoryOptions()} />;
const go = async (ops: Op[], said: string, setErr: (e: string | null) => void, done: () => void): Promise<void> => { const e = await trySave(commit(ops), said); if (e) setErr(e); else done(); };
const SaveBar = ({ onSave, label = 'Save', onDelete }: { onSave: () => void; label?: string; onDelete?: () => void }) => <>{onDelete && <Button kind="danger" onClick={onDelete}>Delete</Button>}<Button kind="main" onClick={onSave}>{label}</Button></>;
const NeedAccount = () => <Sheet title="First, an account" onClose={closeSheet} footer={<Button kind="main" onClick={() => openAccount()}>Add an account</Button>}><p>Money needs an account to come from, for example your bank or cash.</p></Sheet>;

// ---------- what an entry belongs to ----------
export interface Tied { projectId?: string; tripId?: string; itemId?: string; fx?: Fx }
/** Project, trip, thing and currency. Shown only for what the owner has. */
export function TiedFields({ v, set, amount }: { v: Tied; set: (c: Tied) => void; amount: (paise: number) => void }) {
  const ready = useTypes(['project', 'trip', 'item']); if (!ready) return null; const p = store.all('project').filter(x => !x.data.archived && (x.data.status === 'active' || x.id === v.projectId)), t = store.all('trip').filter(x => x.data.status !== 'cancelled'), i = store.all('item').filter(x => !x.data.archived), trip = store.find('trip', v.tripId)?.data;
  return <>{t.length > 0 && <Select label="Trip" none="None" value={v.tripId ?? ''} onValue={tripId => set({ tripId })} options={t.sort((a, b) => b.data.start.localeCompare(a.data.start)).map(x => [x.id, x.data.name])} />}{p.length > 0 && <Select label="Project" none="None" value={v.projectId ?? ''} onValue={projectId => set({ projectId })} options={p.map(x => [x.id, x.data.title])} />}{i.length > 0 && <Select label="For a thing" none="None" value={v.itemId ?? ''} onValue={itemId => set({ itemId })} options={i.map(x => [x.id, x.data.name])} />}
    <FxField key={trip?.currency ?? ''} value={v.fx} last={trip ? { currency: trip.currency, rate: trip.rate } : undefined} onValue={(fx, paise) => { set({ fx }); if (paise) amount(paise); }} /></>;
}

// ---------- one line, income, transfer, refund ----------
type Kind = 'expense' | 'income' | 'transfer' | 'refund';
interface F extends Tied { kind: Kind; line: string; amount: number | null; note: string; category: string; account: string; to: string; day: string; shared: boolean; links: Link[]; picked: string[] }
export const openAdd = (preset: Partial<F> = {}): void => openSheet(() => (accounts().length ? <Add preset={preset} /> : <NeedAccount />));
function Add({ preset }: { preset: Partial<F> }) {
  const t = today.value, form = useForm<F>({ kind: 'expense', line: '', amount: null, note: '', category: '', account: defaultAccount(), to: '', day: t, shared: false, links: [], picked: [], ...preset }, preset.kind || preset.line ? undefined : 'new-money'), { v: f, set } = form, [err, setErr] = useState<string | null>(null), save = useRef<HTMLDivElement>(null), [link, setLink] = useState<boolean | null>(null);
  useEffect(() => { if (form.ready && f.line && f.amount === null && !f.note) typed(f.line); }, [form.ready]);
  if (!form.ready) return null;
  /** What the line says fills the card, but never over something chosen by hand. */
  const typed = (line: string): void => { const p = parseExpense(line, t), g = guess(p.note, history(), categories()), hand = new Set(f.picked); setErr(null); set({ line, ...(hand.has('amount') ? {} : { amount: p.amount }), ...(hand.has('note') ? {} : { note: p.note }), ...(hand.has('day') || !/\b(today|yesterday)\b/i.test(line) ? {} : { day: p.date }), ...(hand.has('category') ? {} : { category: g.category ?? '' }), ...(hand.has('account') ? {} : { account: g.account && accounts().some(a => a.id === g.account) ? g.account : defaultAccount() }) }); };
  const pick = (c: Partial<F>): void => { setErr(null); set({ ...c, picked: [...new Set([...f.picked, ...Object.keys(c)])] }); }, close = (): void => { form.clear(); closeSheet(); };
  const plans = store.all('incomePlan').map(p => ({ p, m: matchIncome(p.data, f.day) })).filter(x => x.m).sort((a, b) => Number(b.m!.near) - Number(a.m!.near)), plan = plans[0], linked = plan ? link ?? plan.m!.near : false;
  const submit = async (): Promise<void> => {
    if (!f.amount || f.amount <= 0) { setErr('How much was it?'); return; } if (!f.account) { setErr('Choose an account.'); return; } const bad = badLink(f.links); if (bad) { setErr(bad); return; }
    const links = cleanLinks(f.links), note = f.note.trim(), tied = { projectId: f.projectId, tripId: f.tripId, itemId: f.itemId, fx: f.fx };
    if (f.kind === 'transfer') { if (!f.to || f.to === f.account) { setErr('Choose two different accounts.'); return; } await go([txnOp({ kind: 'transfer', amount: f.amount, from: f.account, to: f.to, note, links }, f.day)], `${rupees(f.amount)} moved to ${accountName(f.to)}.`, setErr, close); }
    else if (f.kind === 'income') await go(incomeOps({ amount: f.amount, to: f.account, note: note || 'Income', day: f.day, plan: linked ? { id: plan!.p.id, month: plan!.m!.month } : undefined }), `${rupees(f.amount)} income added.`, setErr, close);
    else if (f.kind === 'refund') await go([txnOp({ kind: 'refund', amount: f.amount, to: f.account, note, category: f.category || OTHER, shared: f.shared, links, ...tied }, f.day)], `${rupees(f.amount)} refund added.`, setErr, close);
    else await go([txnOp({ kind: 'expense', amount: f.amount, from: f.account, note, category: f.category || OTHER, shared: f.shared, links, ...tied }, f.day)], `${rupees(f.amount)}${note ? ` for ${note}` : ''} added.`, setErr, close);
  };
  const opening = store.find('account', f.account)?.data.openingDate, spend = f.kind === 'expense' || f.kind === 'refund';
  return <Sheet title="Add money" dirty={form.dirty} onClose={close} footer={<div ref={save} class="grow"><Button kind="main" wide onClick={() => void submit()}>Save</Button></div>}>
    <Segmented label="Kind" value={f.kind} onValue={kind => { set({ kind }); setErr(null); }} options={[['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer'], ['refund', 'Refund']]} />
    {form.restored && <p class="small muted" role="status">This is what you were typing last time.</p>}
    {f.kind === 'expense' && <TextField label="What was it?" auto placeholder="For example: coffee 150" value={f.line} onValue={typed} hint="Type it in one line. Check the card below, then save." onEnter={() => { if (!f.amount) { setErr('How much was it?'); document.querySelector<HTMLInputElement>('dialog .money .in')?.focus(); } else save.current?.querySelector('button')?.focus(); }} />}
    {f.kind === 'expense' && !f.line && <QuickExpenses onDone={close} />}
    <div class={f.kind === 'expense' ? 'confirm' : 'stack'}><AmountField need label="Amount" value={f.amount} onValue={amount => pick({ amount })} error={err === 'How much was it?' ? err : null} auto={f.kind !== 'expense'} />
      <TextField label={f.kind === 'income' ? 'From' : 'Note'} value={f.note} onValue={note => pick({ note })} placeholder={f.kind === 'income' ? 'For example: Salary' : undefined} />
      {spend && <CategorySelect value={f.category} onValue={category => pick({ category })} />}
      <AccountSelect label={f.kind === 'expense' ? 'Paid from' : f.kind === 'transfer' ? 'From' : 'Into'} value={f.account} onValue={account => pick({ account })} />
      {f.kind === 'transfer' && <AccountSelect label="To" value={f.to} not={f.account} onValue={to => pick({ to })} hint="Paying a card is a transfer to it. It is not spending again." />}
      <DateField label="Day" past today={t} value={f.day} onValue={d => d && pick({ day: d })} hint={opening && f.day < opening ? `Before ${accountName(f.account)} was opened here, so its balance does not change.` : undefined} />
      {f.kind === 'income' && plan && <Switch label={`This is my ${plan.p.data.name.toLowerCase()} for ${dateMonth(plan.m!.expected)}`} detail="It starts a new budget period" value={linked} onValue={setLink} />}
      {spend && <Switch label="Shared household expense" value={f.shared} onValue={shared => pick({ shared })} />}</div>
    {err && err !== 'How much was it?' && <Err>{err}</Err>}<More open={Boolean(f.tripId || f.projectId || f.itemId)}>{spend && <TiedFields v={f} set={set} amount={amount => pick({ amount })} />}<LinksEditor links={f.links} onLinks={links => set({ links })} /></More></Sheet>;
}
/** An entry that exists already. */
export const openEntry = (id: string): void => openSheet(() => <Edit id={id} />);
function Edit({ id }: { id: string }) {
  const r = store.find('txn', id)!, d = r.data, loan = d.kind === 'loanPayment' || d.kind === 'emiBill', form = useForm({ amount: d.amount as number | null, interest: (d.interest ?? 0) as number | null, note: d.note ?? '', category: d.category ?? '', from: d.from ?? '', to: d.to ?? '', day: r.day!, shared: Boolean(d.shared), links: d.links ?? [] as Link[], projectId: d.projectId ?? '', tripId: d.tripId ?? '', itemId: d.itemId ?? '', fx: d.fx as Fx | undefined }), { v: f, set } = form, [err, setErr] = useState<string | null>(null), signed = d.kind === 'adjustment';
  const save = async (): Promise<void> => {
    if (!f.amount || (!signed && f.amount < 0)) { setErr('Type an amount.'); return; } if (loan && (f.interest ?? 0) > f.amount) { setErr('Interest can\'t be more than the payment.'); return; } const bad = badLink(f.links); if (bad) { setErr(bad); return; } if ((d.from && !f.from) || (d.to && !f.to)) { setErr('Choose an account.'); return; }
    const change = (x: TxnData): TxnData => { const o: Record<string, unknown> = { ...x, amount: f.amount, note: f.note.trim(), category: f.category, from: f.from, to: f.to, shared: f.shared, links: cleanLinks(f.links), projectId: f.projectId, tripId: f.tripId, itemId: f.itemId, fx: f.fx, ...(loan ? { interest: f.interest ?? 0, principal: f.amount! - (f.interest ?? 0) } : {}) }; for (const k of Object.keys(o)) if (o[k] === '' || o[k] === undefined || o[k] === false) delete o[k]; return o as unknown as TxnData; };
    const ops: Op[] = [{ edit: id, day: f.day, change: change as never }]; for (const a of store.all('allocation')) if (a.data.txnId === id && (f.amount !== d.amount || f.day !== r.day || f.from !== (d.from ?? '') || f.to !== (d.to ?? ''))) { const at = a.data.account === d.from ? f.from : a.data.account === d.to ? f.to : a.data.account; ops.push({ edit: a.id, day: f.day, change: ((x: object) => ({ ...x, amount: f.amount, ...(at ? { account: at } : {}) })) as never }); }
    const twin = hasTwin(id) ? twinId(id) : null; if (twin) ops.push({ edit: twin, day: f.day, change: ((x: object) => ({ ...x, amount: f.amount })) as never });
    if (f.day !== r.day) for (const p of store.all('incomePlan')) { const m = Object.entries(p.data.satisfied ?? {}).find(([, s]) => s.txnId === id)?.[0]; if (m) ops.push({ edit: p.id, change: ((x: { satisfied: object }) => ({ ...x, satisfied: { ...x.satisfied, [m]: { date: f.day, txnId: id } } })) as never }); }
    await go(ops, 'Saved. The earlier version is kept.', setErr, closeSheet);
  };
  return <Sheet title="Edit entry" dirty={form.dirty} onClose={closeSheet} footer={<SaveBar onSave={() => void save()} onDelete={() => void go(removeOps(id), 'Moved to the bin.', setErr, closeSheet)} />}>
    <AmountField label={signed ? 'Correction (can be minus)' : 'Amount'} signed={signed} value={f.amount} onValue={amount => set({ amount })} />{loan && <AmountField label="Of this, interest" value={f.interest} onValue={interest => set({ interest })} hint={f.interest ? undefined : 'Interest not split. All of it counts as paying back.'} />}
    <TextField label="Note" value={f.note} onValue={note => set({ note })} />{(d.kind === 'expense' || d.kind === 'refund' || loan) && <CategorySelect value={f.category} none="None" onValue={category => set({ category })} />}
    {d.from && <AccountSelect label="From" value={f.from} onValue={from => set({ from })} />}{d.to && <AccountSelect label={signed ? 'Account' : 'To'} value={f.to} onValue={to => set({ to })} />}
    <DateField label="Day" past today={today.value} value={f.day} onValue={day => day && set({ day })} />{(d.kind === 'expense' || d.kind === 'refund') && <Switch label="Shared household expense" value={f.shared} onValue={shared => set({ shared })} />}{f.fx && <p class="hint">Paid as {sayFx(f.fx)}.</p>}
    {(d.kind === 'expense' || d.kind === 'refund') && <More label="Trip, project, currency" open={Boolean(f.tripId || f.projectId || f.itemId || f.fx)}><TiedFields v={f} set={set} amount={amount => set({ amount })} /></More>}<LinksEditor links={f.links} onLinks={links => set({ links })} />{hasTwin(id) && <p class="small muted">Money between two investments. Both sides are changed or deleted together.</p>}{err && <Err>{err}</Err>}<a class="link" href={`#/history/${id}`} onClick={closeSheet}>Earlier versions</a></Sheet>;
}
// ---------- paying ----------
export const openPay = (d: DueItem): void => openSheet(() => (accounts().length ? <Pay d={d} /> : <NeedAccount />));
function Pay({ d }: { d: DueItem }) {
  const loan = d.kind === 'loan', form = useForm({ amount: d.amount as number | null, interest: null as number | null, from: d.account ?? defaultAccount(), day: today.value }), { v: f, set } = form, [err, setErr] = useState<string | null>(null);
  const save = (): void => { if (!f.amount || f.amount <= 0) { setErr('Type the amount.'); return; } if (!f.from) { setErr('Choose an account.'); return; } if ((f.interest ?? 0) > f.amount) { setErr("Interest can't be more than the payment."); return; } void go(payOps(d, { amount: f.amount, from: f.from, day: f.day, interest: f.interest ?? 0 }), `${d.name} paid.`, setErr, closeSheet); };
  return <Sheet title={`Pay ${d.name}`} dirty={form.dirty} onClose={closeSheet} footer={<SaveBar label="Mark paid" onSave={save} />}><p class="muted">Due {dateYear(d.due)}.</p><AmountField need label="Amount" auto value={f.amount} onValue={amount => { set({ amount }); setErr(null); }} />
    {loan && <AmountField label="Of this, interest (optional)" value={f.interest} onValue={interest => set({ interest })} hint="Your bank's statement shows it. Only the interest counts as spending." />}<AccountSelect label="Paid from" value={f.from} onValue={from => set({ from })} /><DateField label="Paid on" past today={today.value} value={f.day} onValue={day => day && set({ day })} />
    {!loan && f.from && f.day === today.value && !wasCommitted(d, f.from) && <Remind>This was not kept back from safe to spend, so it counts as today's spending.</Remind>}{err && <Err>{err}</Err>}</Sheet>;
}
export const openEmi = (e: { id: string; name: string; due: string; amount: number; card: string }): void => openSheet(() => <EmiForm e={e} />);
function EmiForm({ e }: { e: { id: string; name: string; due: string; amount: number; card: string } }) {
  const [p, setP] = useState<number | null>(e.amount), [i, setI] = useState<number | null>(null), [err, setErr] = useState<string | null>(null);
  return <Sheet title={`${e.name}: was it billed?`} onClose={closeSheet} footer={<SaveBar label="Yes, billed" onSave={() => { if (!p || p <= 0) { setErr('Type the part paid back.'); return; } void go([emiOp(e, p, i ?? 0, e.due <= today.value ? e.due : today.value)], 'EMI added to the card dues.', setErr, closeSheet); }} />}><p class="muted">On {accountName(e.card)}, statement of {dateYear(e.due)}.</p><AmountField label="Paid back (principal)" value={p} onValue={setP} /><AmountField label="Interest and fees" value={i} onValue={setI} />{err && <Err>{err}</Err>}</Sheet>;
}

// ---------- accounts and income date ----------
export const openAccount = (id?: string): void => openSheet(() => <AccountForm id={id} />);
function AccountForm({ id }: { id?: string }) {
  const old = store.find('account', id)?.data, first = !accounts().length, form = useForm({ name: old?.name ?? '', type: old?.type ?? 'bank', everyday: old?.everyday ?? true, opening: (old ? (old.type === 'card' ? -old.opening : old.opening) : null) as number | null, day: old?.openingDate ?? today.value, isDefault: old?.isDefault ?? first, statementDay: (old?.statementDay ?? null) as number | null, dueDay: (old?.dueDay ?? null) as number | null }, id ? undefined : 'new-account'), { v: f, set } = form, [err, setErr] = useState<string | null>(null); if (!form.ready) return null;
  const card = f.type === 'card', close = (): void => { form.clear(); closeSheet(); };
  const save = async (): Promise<void> => {
    if (!f.name.trim()) { setErr('Give it a short name.'); return; } if (f.opening === null) { setErr(card ? 'Type what you owe now. 0 is fine.' : 'Type the balance now. 0 is fine.'); return; } for (const d of [f.statementDay, f.dueDay]) if (card && d !== null && (d < 1 || d > 31 || !Number.isInteger(d))) { setErr('Days of the month go from 1 to 31.'); return; }
    const data = { name: f.name.trim(), type: f.type, everyday: card || f.type === 'savings' ? (card ? false : f.everyday) : f.everyday, opening: card ? -f.opening : f.opening, openingDate: f.day, order: old?.order ?? accounts().length, ...(f.isDefault ? { isDefault: true } : {}), ...(card && f.statementDay ? { statementDay: f.statementDay } : {}), ...(card && f.dueDay ? { dueDay: f.dueDay } : {}), ...(old?.archived ? { archived: true } : {}) } as AccountData, key = id ?? newId('account');
    await go([{ put: { type: 'account', id: key, data } }, ...(f.isDefault ? defaultOps(key) : [])], id ? 'Saved.' : `${data.name} added.`, setErr, close);
  };
  return <Sheet title={id ? 'Edit account' : 'New account'} dirty={form.dirty} onClose={close} footer={<SaveBar label={id ? 'Save' : 'Add'} onSave={() => void save()} />}>
    <Select label="Type" value={f.type} onValue={type => set({ type, everyday: type !== 'savings' && type !== 'card' })} options={Object.entries(TYPE_NAMES)} /><TextField need label="Name" auto value={f.name} onValue={name => { set({ name }); setErr(null); }} placeholder={card ? 'For example: Blue card' : 'For example: Main bank'} />
    <AmountField label={card ? 'You owe now' : 'Balance now'} value={f.opening} onValue={opening => { set({ opening }); setErr(null); }} hint={card ? 'All unpaid dues on this card.' : 'As your bank or purse shows it.'} signed /><DateField label="As of" past today={today.value} value={f.day} onValue={day => day && set({ day })} hint="Entries before this day are already in the balance." />
    {card && <div class="g2"><NumberField label="Statement day" min={1} max={31} value={f.statementDay} onValue={statementDay => set({ statementDay })} /><NumberField label="Payment due day" min={1} max={31} value={f.dueDay} onValue={dueDay => set({ dueDay })} /></div>}
    {!card && <Switch label="Everyday account" detail="Its balance counts towards safe to spend" value={f.everyday} onValue={everyday => set({ everyday })} />}<Switch label="Use this one unless I choose another" value={f.isDefault} onValue={isDefault => set({ isDefault })} /><Remind>Don't enter card numbers, PINs or passwords. A short name is enough.</Remind>{err && <Err>{err}</Err>}</Sheet>;
}
export const openIncomePlan = (id?: string): void => openSheet(() => <PlanForm id={id} />);
function PlanForm({ id }: { id?: string }) {
  const old = store.find('incomePlan', id)?.data, t = today.value, form = useForm({ name: old?.name ?? 'Salary', day: (old?.dayOfMonth ?? 1) as number | null, amount: (old?.amount ?? null) as number | null, account: old?.account ?? defaultAccount() }), { v: f, set } = form, [err, setErr] = useState<string | null>(null);
  const save = async (): Promise<void> => {
    if (!f.day || f.day < 1 || f.day > 31 || !Number.isInteger(f.day)) { setErr('Choose a day from 1 to 31.'); return; } const next = monthDay(+t.slice(0, 4), +t.slice(5, 7), f.day), data = { ...(old ?? { start: next > t ? addDays(t, 0) : addDays(t, 1) }), name: f.name.trim() || 'Income', dayOfMonth: f.day, amount: f.amount ?? undefined, account: f.account || undefined };
    if (data.amount === undefined) delete data.amount; if (data.account === undefined) delete data.account; await go([{ put: { type: 'incomePlan', id, data: data as never } }], 'Income date saved.', setErr, closeSheet);
  };
  return <Sheet title="Income date" dirty={form.dirty} onClose={closeSheet} footer={<SaveBar onSave={() => void save()} onDelete={id ? () => void go([{ bin: id }], 'Moved to the bin.', setErr, closeSheet) : undefined} />}><p class="muted">Safe to spend lasts until this day.</p><TextField label="Name" value={f.name} onValue={name => set({ name })} /><NumberField label="Day of the month" min={1} max={31} value={f.day} onValue={day => { set({ day }); setErr(null); }} hint="In short months it moves to the last day." /><AmountField label="Usual amount (optional)" value={f.amount} onValue={amount => set({ amount })} /><AccountSelect label="Paid into" value={f.account} onValue={account => set({ account })} />{err && <Err>{err}</Err>}</Sheet>;
}
/** "Has your income arrived?" */
export const openIncomeDue = (): void => openSheet(() => <IncomeDue />);
function IncomeDue() {
  const v = view(), t = today.value, plan = store.all('incomePlan').map(p => ({ p, m: matchIncome(p.data, t) })).find(x => x.m && v.next)?.p, [later, setLater] = useState(false), [date, setDate] = useState<string | null>(addDays(t, 3)), [err, setErr] = useState<string | null>(null); if (!plan) return <Sheet title="Income" onClose={closeSheet}><p>No income is expected.</p></Sheet>;
  return <Sheet title="Has your income arrived?" onClose={closeSheet} footer={later ? <SaveBar label="Save new date" onSave={() => { if (!date || date <= t) { setErr('Choose a day after today.'); return; } void go([{ edit: plan.id, change: ((d: object) => ({ ...d, nextOverride: date })) as never }], `Expected on ${dateMonth(date)} now.`, setErr, closeSheet); }} /> : <><Button onClick={() => setLater(true)}>Not yet, change date</Button><Button kind="main" onClick={() => openAdd({ kind: 'income', note: plan.data.name, amount: plan.data.amount ?? null, account: plan.data.account ?? defaultAccount() })}>Yes, log it</Button></>}><p>{plan.data.name} was expected on {v.next && dateMonth(v.next)}.</p>{later && <DateField label="New date, this once" today={t} value={date} onValue={d => { setDate(d); setErr(null); }} error={err} />}</Sheet>;
}

// ---------- goals ----------
export const openGoalMoney = (id: string, kind: 'aside' | 'move' | 'spend' | 'release'): void => openSheet(() => (accounts().length || assets().length ? <GoalMoney id={id} kind={kind} /> : <NeedAccount />));
function GoalMoney({ id, kind }: { id: string; kind: 'aside' | 'move' | 'spend' | 'release' }) {
  const g = store.find('savingsGoal', id)!, s = goalNow(id), held = Object.entries(s.reserved).filter(([, v]) => v > 0), t = today.value, usual = defaultAccount(), first = usual && store.find('account', usual)?.data.type !== 'card' ? usual : accounts().find(a => a.data.type !== 'card')?.id ?? '', start = kind === 'aside' ? first : held[0]?.[0] ?? first;
  const form = useForm({ amount: (kind === 'aside' ? Math.max(0, s.plannedNow - s.inPeriod) || null : kind === 'release' || kind === 'move' ? s.reserved[start] || null : null) as number | null, from: start, to: accounts().find(a => a.data.type === 'savings' && a.id !== start)?.id ?? '', pay: first, category: '', note: g.data.name, day: t }), { v: f, set } = form, [err, setErr] = useState<string | null>(null), names = { aside: 'Set aside', move: 'Move it', spend: 'Spend it', release: 'Release' };
  const asset = isAsset(f.from), here = s.reserved[f.from] ?? 0, free = asset ? freeNow(f.from) : 0;
  const save = (): void => {
    if (!f.amount || f.amount <= 0) { setErr('Type an amount.'); return; } if (!f.from) { setErr('Choose where the money is.'); return; } if (kind === 'move' && (!f.to || f.to === f.from)) { setErr('Choose where the money goes.'); return; } if ((kind === 'release' || (kind === 'spend' && asset)) && f.amount > here) { setErr(`Only ${rupees(Math.max(0, here))} is set aside there.`); return; }
    if (kind === 'aside' && asset && f.amount > free) { setErr(free ? `Only ${rupees(free)} of ${placeName(f.from)} is free.` : `All of ${placeName(f.from)} is set aside already.`); return; } if (kind === 'move' && asset && f.amount > Math.max(0, here) + free) { setErr(`Only ${rupees(Math.max(0, here) + free)} can be taken from ${placeName(f.from)}.`); return; } if (kind === 'spend' && asset && !f.pay) { setErr('Choose the account you pay from.'); return; }
    const cat = f.category || OTHER, note = f.note.trim() || g.data.name;
    const [ops, said] = kind === 'aside' ? [asideOps(id, f.amount, f.from, f.day), `${rupees(f.amount)} set aside for ${g.data.name}.`] : kind === 'release' ? [releaseOps(id, f.amount, f.from, f.day), asset ? `${rupees(f.amount)} is free again.` : `${rupees(f.amount)} is everyday money again.`] : kind === 'move' ? [asset || isAsset(f.to) ? moveAssetOps(id, f.amount, f.from, f.to, f.day) : moveOps(id, f.amount, f.from, f.to, f.day), `${rupees(f.amount)} moved to ${placeName(f.to)}.`] : [asset ? spendAssetOps(id, f.amount, f.from, f.pay, cat, note, f.day) : spendOps(id, f.amount, f.from, cat, note, f.day), `${rupees(f.amount)} spent from ${g.data.name}.`]; void go(ops, said, setErr, closeSheet);
  };
  const hint = kind === 'aside' ? (asset ? `${rupees(free)} of it is free. Its value does not change: this part is only marked for the goal.` : 'The balance does not change. The money is only kept back. Funds and deposits you listed can be chosen too.') : held.length ? `Set aside: ${held.map(([a, v]) => `${rupees(v)} in ${placeName(a)}`).join(', ')}` : undefined;
  return <Sheet title={`${names[kind]}: ${g.data.name}`} dirty={form.dirty} onClose={closeSheet} footer={<SaveBar label={names[kind]} onSave={save} />}><AmountField need label="Amount" auto value={f.amount} onValue={amount => { set({ amount }); setErr(null); }} />
    {kind === 'aside' && <div class="chips">{asset && free > 0 && <button type="button" class="chip" aria-pressed={f.amount === free} onClick={() => { set({ amount: free }); setErr(null); }}>All of it</button>}{[50000, 100000, 200000, 500000].map(a => <button type="button" class="chip" aria-pressed={f.amount === a} onClick={() => set({ amount: a })}>{rupees(a)}</button>)}</div>}
    <PlaceSelect label={kind === 'aside' ? 'Kept in' : kind === 'spend' ? 'Paid from' : 'From'} value={f.from} only={x => kind === 'aside' || (kind !== 'release' && !isAsset(x)) || (s.reserved[x] ?? 0) > 0 || (kind === 'move' && isAsset(x))} onValue={from => { set({ from, ...(kind === 'move' && isAsset(from) && isAsset(f.to) ? { to: '' } : {}) }); setErr(null); }} hint={hint} />
    {kind === 'aside' && !assets().length && <button type="button" class="link" onClick={() => openAsset()}>Add a fund, FD or RD you already have</button>}
    {kind === 'move' && <PlaceSelect label="Into" value={f.to} not={f.from} part={asset ? 'accounts' : 'all'} onValue={to => { set({ to }); setErr(null); }} hint={asset ? 'Taken out of the investment and kept for the goal in this account.' : isAsset(f.to) ? 'Put into the investment. The goal stays as full as it is.' : undefined} />}{kind === 'spend' && <>{asset && <PlaceSelect label="Through account" part="accounts" value={f.pay} onValue={pay => set({ pay })} hint="The money is taken out into this account and spent from it." />}<TextField label="Note" value={f.note} onValue={note => set({ note })} /><CategorySelect value={f.category} onValue={category => set({ category })} /></>}
    <DateField label="Day" past today={t} value={f.day} onValue={day => day && set({ day })} />{err && <Err>{err}</Err>}</Sheet>;
}

// ---------- weekly check ----------
export function BalanceCheck({ onDone }: { onDone: () => void }) {
  const list = accounts(), bal = balanceNow(), [at, setAt] = useState(0), [rows, setRows] = useState<{ account: string; expected: number; actual: number; note?: string }[]>([]), [typing, setTyping] = useState(false), [actual, setActual] = useState<number | null>(null), [note, setNote] = useState(''), [err, setErr] = useState<string | null>(null), a = list[at];
  if (!list.length) return <Empty action={<Button kind="main" onClick={() => openAccount()}>Add an account</Button>}>There is nothing to check yet.</Empty>;
  const card = a?.data.type === 'card', next = (r: (typeof rows)[number]): void => { setRows([...rows.filter(x => x.account !== r.account), r]); setAt(at + 1); setTyping(false); setActual(null); setNote(''); setErr(null); };
  if (!a) { const off = rows.filter(r => r.actual !== r.expected); return <div class="stack"><h2>{off.length ? `${off.length} of ${rows.length} to correct` : 'Everything matches.'}</h2><ul class="rows">{rows.map(r => <li class="item"><span class="body">{accountName(r.account)}<small>{r.actual === r.expected ? 'Matches' : `Jarvis says ${rupees(r.expected)}, really ${rupees(r.actual)}`}</small></span><span class="val">{r.actual === r.expected ? '' : rupees(r.actual - r.expected)}</span></li>)}</ul>{off.length > 0 && <p class="small muted">Differences are saved as corrections, not as spending.</p>}{err && <Err>{err}</Err>}<div class="actions"><Button onClick={() => setAt(at - 1)}>Back</Button><Button kind="main" onClick={() => void go(checkOps(rows, today.value), 'Balances checked.', setErr, onDone)}>Save the check</Button></div></div>; }
  const says = bal[a.id] ?? 0;
  return <div class="stack"><p class="small muted">{at + 1} of {list.length}</p><h2>{a.data.name}</h2><p>Jarvis says {card ? (says <= 0 ? `you owe ${rupees(-says)}` : `${rupees(says)} in credit`) : rupees(says)}.</p>
    {typing ? <><AmountField label={card ? 'You really owe' : 'The real balance'} auto signed value={actual} onValue={v => { setActual(v); setErr(null); }} /><TextField label="Note (optional)" value={note} onValue={setNote} />{err && <Err>{err}</Err>}<div class="actions"><Button onClick={() => setTyping(false)}>Back</Button><Button kind="main" onClick={() => { if (actual === null) { setErr('Type the real amount.'); return; } next({ account: a.id, expected: says, actual: card ? -actual : actual, note: note.trim() || undefined }); }}>Next</Button></div></>
      : <div class="actions"><Button kind="main" onClick={() => next({ account: a.id, expected: says, actual: says })}>Matches</Button><Button onClick={() => setTyping(true)}>It's different</Button>{at > 0 && <Button onClick={() => setAt(at - 1)}>Back</Button>}</div>}</div>;
}
