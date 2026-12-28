// Correcting and deleting in Money: one way for goals, loans, EMIs, bills, assets and the money set aside.
import { useState } from 'preact/hooks';
import { AmountField, Button, DateField, Err, Segmented, Select, Sheet } from '../../design/ui';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { here, closeSheet, openSheet } from '../shared/sheets';
import { go } from '../../app/router';
import { trySave } from '../shared/data';
import { dateYear, plural, rupees } from '../../rules/format';
import { freeIn, isAsset, twinId } from '../../rules/book';
import { accounts, accountName, assetValue, assets, commit, KIND_NAMES, placeName, removeOps } from './service';

/** Where money can be kept: accounts, and funds, deposits and other assets. Cards are left out: what is owed can't be saved. */
export function PlaceSelect({ label, value, onValue, hint, error, not, only, part = 'all' }: { label: string; value: string; onValue: (v: string) => void; hint?: string; error?: string | null; not?: string; only?: (id: string) => boolean; part?: 'all' | 'accounts' | 'assets' }) {
  const ok = (id: string): boolean => id !== not && (!only || only(id)), a = part === 'assets' ? [] : accounts().filter(x => x.data.type !== 'card' && ok(x.id)).map((x): [string, string] => [x.id, x.data.name]), b = part === 'accounts' ? [] : assets().filter(x => ok(x.id)).map((x): [string, string] => [x.id, `${x.data.name} (${(KIND_NAMES[x.data.kind] ?? 'Asset').toLowerCase()}, ${rupees(assetValue(x.id))})`]);
  return <Select label={label} value={value} onValue={onValue} none="Choose" hint={hint} error={error} options={[...a, ...b]} />;
}
/** What of a fund or deposit is not promised to a goal yet. */
export const freeNow = (id: string, without?: string): number => freeIn(assetValue(id), store.all('allocation').filter(a => a.id !== without), id);

type Owner = 'savingsGoal' | 'debt' | 'bill' | 'asset';
const WORDS: Record<Owner, string> = { savingsGoal: 'goal', debt: 'loan or EMI', bill: 'bill', asset: 'investment' };
const entriesOf = (type: Owner, id: string): string[] => store.all('txn').filter(t => (type === 'savingsGoal' ? t.data.goalId === id : type === 'debt' ? t.data.debtId === id || t.data.emiPlan === id : type === 'bill' ? t.data.billId === id : t.data.assetId === id)).map(t => t.id);
/** Everything that goes with the record itself: money set aside for a goal, or in an asset, and typed values. */
function ownOps(type: Owner, id: string): Op[] {
  const l: string[] = [id, ...(type === 'savingsGoal' ? store.all('allocation').filter(a => a.data.goalId === id) : type === 'asset' ? [...store.all('allocation').filter(a => a.data.account === id), ...store.all('valuation').filter(v => v.data.assetId === id)] : []).map(x => x.id)]; return l.map(x => ({ bin: x }));
}
const AFTER: Record<Owner, string> = { savingsGoal: 'money/goals', debt: 'money/debts', bill: 'money/bills', asset: 'money/worth' };
/** Deletes at once when nothing hangs on it. Otherwise it asks once what happens to the entries. Undo brings everything back. */
export function openDelete(type: Owner, id: string): void {
  const name = store.find(type, id)?.data.name ?? 'It', n = entriesOf(type, id).length, held = type === 'asset' ? store.all('allocation').filter(a => a.data.account === id).length : 0;
  const done = (): void => { closeSheet(); if (here().includes(id)) go(here().startsWith('money/people') ? 'money/people' : AFTER[type]); };
  if (!n && !held) { void trySave(commit(ownOps(type, id)), `${name} moved to the bin.`).then(e => { if (!e) done(); }); return; }
  openSheet(() => <DeleteSheet type={type} id={id} name={name} n={n} held={held} done={done} />);
}
function DeleteSheet({ type, id, name, n, held, done }: { type: Owner; id: string; name: string; n: number; held: number; done: () => void }) {
  const [what, setWhat] = useState<'keep' | 'drop'>('keep'), [err, setErr] = useState<string | null>(null);
  const run = async (): Promise<void> => { const seen = new Set<string>(), ops = [...ownOps(type, id), ...(what === 'drop' ? entriesOf(type, id).flatMap(removeOps) : [])].filter(o => { const k = 'bin' in o ? o.bin : ''; if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; }), e = await trySave(commit(ops), `${name} moved to the bin.`); if (e) setErr(e); else done(); };
  return <Sheet title={`Delete ${name}?`} onClose={closeSheet} footer={<><Button onClick={closeSheet}>Keep it</Button><Button kind="danger" onClick={() => void run()}>Delete</Button></>}>
    {n > 0 && <><p>{WORDS[type] && here().startsWith('money/people') ? 'This' : `This ${WORDS[type]}`} has {plural(n, 'money entry', 'money entries')}.</p><Segmented label="What happens to them?" showLabel value={what} onValue={setWhat} options={[['keep', 'Keep them'], ['drop', 'Delete them too']]} /><p class="small muted">{what === 'keep' ? `Your account balances stay as they are.${type === 'asset' ? ' Its value leaves your net worth.' : ''}` : 'As if the money had never moved: your account balances change.'}</p></>}
    {held > 0 && <p>Money for a savings goal is set aside in it. That is taken back too.</p>}<p class="small muted">It stays in the bin for 30 days.</p>{err && <Err>{err}</Err>}</Sheet>;
}

const run = async (ops: Op[], said: string, setErr: (e: string) => void): Promise<void> => { const e = await trySave(commit(ops), said); if (e) setErr(e); else closeSheet(); };
/** One line of a goal's history, when no money entry belongs to it. */
export const openAllocation = (id: string): void => openSheet(() => <AllocationForm id={id} />);
function AllocationForm({ id }: { id: string }) {
  const r = store.find('allocation', id)!, [amount, setAmount] = useState<number | null>(r.data.amount), [at, setAt] = useState(r.data.account ?? ''), [day, setDay] = useState(r.day!), [err, setErr] = useState<string | null>(null), aside = r.data.kind === 'setAside';
  const save = (): void => {
    if (!amount || amount <= 0) { setErr('Type an amount.'); return; } if (!at) { setErr('Choose where it is.'); return; } if (aside && isAsset(at) && amount > freeNow(at, id)) { setErr(`Only ${rupees(freeNow(at, id))} of ${placeName(at)} is free.`); return; }
    void run([{ edit: id, day, change: ((d: object) => ({ ...d, amount, account: at })) as never }], 'Saved. The earlier version is kept.', setErr);
  };
  return <Sheet title={aside ? 'Money set aside' : 'Money released'} dirty={amount !== r.data.amount || at !== (r.data.account ?? '') || day !== r.day} onClose={closeSheet} footer={<><Button kind="danger" onClick={() => void run([{ bin: id }], 'Moved to the bin.', setErr)}>Delete</Button><Button kind="main" onClick={save}>Save</Button></>}><AmountField need label="Amount" value={amount} onValue={v => { setAmount(v); setErr(null); }} /><PlaceSelect label="Kept in" value={at} onValue={v => { setAt(v); setErr(null); }} /><DateField label="Day" past today={today.value} value={day} onValue={d => d && setDay(d)} />{err && <Err>{err}</Err>}</Sheet>;
}
/** A typed value of an investment. */
export const openValue = (id: string): void => openSheet(() => <ValueForm id={id} />);
function ValueForm({ id }: { id: string }) {
  const r = store.find('valuation', id)!, [value, setValue] = useState<number | null>(r.data.value), [day, setDay] = useState(r.day!), [err, setErr] = useState<string | null>(null);
  return <Sheet title={`Value of ${placeName(r.data.assetId)}`} dirty={value !== r.data.value || day !== r.day} onClose={closeSheet} footer={<><Button kind="danger" onClick={() => void run([{ bin: id }], 'Moved to the bin.', setErr)}>Delete</Button><Button kind="main" onClick={() => { if (value === null || value < 0) { setErr('Type the value.'); return; } void run([{ edit: id, day, change: ((d: object) => ({ ...d, value })) as never }], 'Saved. The earlier version is kept.', setErr); }}>Save</Button></>}><AmountField need label="Value" value={value} onValue={v => { setValue(v); setErr(null); }} /><DateField label="On" past today={today.value} value={day} onValue={d => d && setDay(d)} />{err && <Err>{err}</Err>}</Sheet>;
}
/** A balance check, with the corrections it made. */
export const openCheck = (id: string): void => openSheet(() => <CheckSheet id={id} />);
function CheckSheet({ id }: { id: string }) {
  const c = store.find('balanceCheck', id)!, fixes = store.all('txn').filter(t => t.data.checkId === id), [err, setErr] = useState<string | null>(null);
  return <Sheet title={`Check of ${dateYear(c.day!)}`} onClose={closeSheet} footer={<><Button kind="danger" onClick={() => void run([{ bin: id }, ...fixes.map((t): Op => ({ bin: t.id }))], 'Moved to the bin.', setErr)}>Delete</Button><Button kind="main" onClick={closeSheet}>Close</Button></>}><table class="data"><thead><tr><th>Account</th><th>Jarvis said</th><th>Really</th></tr></thead><tbody>{c.data.entries.map(x => <tr key={x.account}><th scope="row">{accountName(x.account)}</th><td>{rupees(x.expected)}</td><td>{rupees(x.actual)}</td></tr>)}</tbody></table>{fixes.length > 0 && <p class="small muted">Deleting it also takes back {plural(fixes.length, 'correction')}, so those balances change. To change one correction, open it under Transactions.</p>}{err && <Err>{err}</Err>}</Sheet>;
}
export const hasTwin = (id: string): boolean => { const t = twinId(id); return Boolean(t && store.find('txn', t)?.deletedAt === null); };
