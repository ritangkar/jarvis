import { AddHere } from '../shared/parts';
// Servicing and preventive care: what comes back, with your own interval (V3-7.3, V3-6.4).
import { useState } from 'preact/hooks';
import { AmountField, Button, Card, DateField, Empty, Err, Item, Remind, Sheet, Switch, TextField } from '../../design/ui';
import type { UpkeepData } from '../../data/schema.gen';
import type { Rec } from '../../data/db';
import { newId, randomId, type Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateYear, plural, rupees } from '../../rules/format';
import { dueState, lastDone, nextDue, sayDue, sayEvery, UNITS } from '../../rules/upkeep';
import { trySave, useTypes } from '../shared/data';
import { openCrud } from '../shared/crud';
import { closeSheet, openSheet } from '../shared/sheets';
import { AccountSelect, CategorySelect } from '../money/forms';
import { defaultAccount, MONEY_TYPES, txnOp } from '../money/service';
import { Page } from './index';

export type Up = Rec<'upkeep'>;
const KINDS: [string, string][] = [['service', 'Service'], ['home', 'Home'], ['vehicle', 'Vehicle'], ['care', 'Preventive care']];
export const CARE = ['Dental check-up', 'Eye examination', 'General check-up', 'Vaccination', 'Routine screening'];
export function openUpkeep(id?: string, initial: Partial<UpkeepData> = {}): void {
  const care = (store.find('upkeep', id)?.data.kind ?? initial.kind) === 'care';
  openCrud({ type: 'upkeep', id, title: id ? 'Edit' : care ? 'New check-up' : 'New service', draft: !Object.keys(initial).length, initial: { kind: 'service', unit: 'months', every: 12, start: today.value, ...initial }, note: care ? <Remind>Use the interval your doctor gave you. Jarvis suggests none.</Remind> : undefined, fields: [{ key: 'name', label: 'What?', need: 'Type what it is.', placeholder: care ? 'Dental check-up' : 'Clean the filter', suggest: () => (care ? CARE : []) }, { key: 'kind', label: 'Kind', kind: 'select', options: care ? [['care', 'Preventive care']] : KINDS.filter(k => k[0] !== 'care') }, { key: 'itemId', label: 'For', kind: 'select', none: 'Nothing listed', options: () => store.all('item').filter(i => !i.data.archived).map(i => [i.id, i.data.name]), show: v => v.kind !== 'care' && store.all('item').length > 0 }, { key: 'every', label: 'Every', kind: 'number', min: 1, max: 1000, need: 'Type a number.' }, { key: 'unit', label: 'Unit', kind: 'choice', options: UNITS }, { key: 'start', label: 'First time', kind: 'date', need: 'Choose a day.', hint: 'Once it was done, the next date follows from that.' }, { key: 'provider', label: care ? 'With' : 'Done by', more: true, placeholder: care ? 'Dr Sen' : 'Service centre' }, { key: 'links', label: 'Links', kind: 'links', more: true }, { key: 'notes', label: 'Notes', kind: 'area', more: true }, { key: 'archived', label: 'Not any more', kind: 'switch', more: true }] });
}
export function UpkeepRow({ u }: { u: Up }) {
  const t = today.value, on = nextDue(u.data), s = dueState(on, t), it = store.find('item', u.data.itemId);
  return <Item onClick={undefined} icon={u.data.kind === 'care' ? 'stethoscope' : u.data.kind === 'vehicle' ? 'car' : 'wrench'} title={<button type="button" class="asbtn" onClick={() => openUp(u.id)}>{u.data.name}</button>} detail={[`${s === 'late' ? 'Was due' : 'Due'} ${sayDue(on, t)}, ${dateYear(on)}`, sayEvery(u.data.every, u.data.unit).toLowerCase(), it?.data.name].filter(Boolean).join(', ')}><Button small onClick={() => openDone(u.id)}>Done<span class="vh">: {u.data.name}</span></Button></Item>;
}
/** One time it was done. A cost can become an expense in the same step, once. */
export const openDone = (id: string): void => openSheet(() => <DoneForm id={id} />);
function DoneForm({ id }: { id: string }) {
  const u = store.find('upkeep', id)!, ready = useTypes(MONEY_TYPES), [day, setDay] = useState<string | null>(today.value), [cost, setCost] = useState<number | null>(null), [note, setNote] = useState(''), [spend, setSpend] = useState(true), [account, setAccount] = useState(''), [cat, setCat] = useState(u.data.kind === 'care' ? 'category_health' : u.data.kind === 'vehicle' ? 'category_transport_vehicle' : 'category_home_repairs'), [err, setErr] = useState<string | null>(null); if (!ready) return null;
  const from = account || defaultAccount(), ok = async (): Promise<void> => {
    if (!day) { setErr('Choose the day.'); return; } if (cost && spend && !from) { setErr('Choose an account.'); return; } const txn = cost && spend ? newId('txn') : undefined, ops: Op[] = [{ edit: id, change: ((d: UpkeepData) => ({ ...d, log: { ...d.log, [`l${randomId(6)}`]: { date: day, ...(cost ? { cost } : {}), ...(note.trim() ? { note: note.trim() } : {}), ...(txn ? { txnId: txn } : {}) } } })) as never }];
    if (txn) ops.push(txnOp({ kind: 'expense', amount: cost!, from, category: cat, note: u.data.name, ...(u.data.itemId ? { itemId: u.data.itemId } : {}) }, day, txn)); const e = await trySave(store.commit(ops, { atomic: ops.length > 1 }), txn ? 'Done, and the expense is added.' : 'Done.'); if (e) setErr(e); else closeSheet();
  };
  return <Sheet title={u.data.name} dirty={Boolean(cost || note)} onClose={closeSheet} footer={<Button kind="main" onClick={() => void ok()}>Done</Button>}><DateField label="Done on" today={today.value} value={day} onValue={setDay} /><AmountField label="Cost (optional)" value={cost} onValue={setCost} />{Boolean(cost) && <><Switch label="Add it to my expenses" value={spend} onValue={setSpend} />{spend && <><AccountSelect label="Paid from" value={from} onValue={setAccount} /><CategorySelect value={cat} onValue={setCat} /></>}</>}<TextField label="Note" area value={note} onValue={setNote} />{err && <Err>{err}</Err>}</Sheet>;
}
const openUp = (id: string): void => openSheet(() => { const u = store.find('upkeep', id); if (!u) return <></>; const d = u.data, log = Object.entries(d.log ?? {}).sort((a, b) => b[1].date.localeCompare(a[1].date)); return <Sheet title={d.name} onClose={closeSheet} footer={<><Button onClick={() => openUpkeep(id)}>Edit</Button><Button kind="main" onClick={() => openDone(id)}>Done</Button></>}><p>{sayEvery(d.every, d.unit)}. Next on {dateYear(nextDue(d))}.</p>{d.provider && <p class="small muted">{d.provider}</p>}{d.notes && <p class="prewrap small">{d.notes}</p>}<h3>History</h3>{log.length ? <div class="rows">{log.map(([k, l]) => <Item key={k} href={l.txnId ? href(`money/entry/${l.txnId}`) : undefined} title={dateYear(l.date)} detail={l.note} value={l.cost ? rupees(l.cost) : undefined}><Button small onClick={() => void trySave(store.edit('upkeep', id, x => { const m = { ...x.log }; delete m[k]; return { ...x, log: m }; }), 'Removed from the history.')}>Remove</Button></Item>)}</div> : <p class="muted">Not done yet.</p>}</Sheet>; });
export function UpkeepList({ care }: { care: boolean }) {
  const t = today.value, l = store.all('upkeep').filter(u => (u.data.kind === 'care') === care && !u.data.archived).sort((a, b) => nextDue(a.data).localeCompare(nextDue(b.data))), old = store.all('upkeep').filter(u => (u.data.kind === 'care') === care && u.data.archived), by = (s: string): Up[] => l.filter(u => dueState(nextDue(u.data), t) === s);
  return <div class="stack"><AddHere items={[{ label: care ? 'Add a check-up' : 'Add a service', run: () => openUpkeep(undefined, { kind: care ? 'care' : 'service' }) }]} empty={!store.all('upkeep').some(u => (u.data.kind === 'care') === Boolean(care))} /><div class="cols even">{([['late', 'Late'], ['soon', 'Next 30 days'], ['later', 'Later']] as const).map(([s, n]) => by(s).length > 0 && <Card key={s} title={n} aside={String(by(s).length)}><div class="rows">{by(s).map(u => <UpkeepRow key={u.id} u={u} />)}</div></Card>)}{old.length > 0 && <Card title="Not any more"><div class="rows">{old.map(u => <Item key={u.id} onClick={() => openUpkeep(u.id)} title={u.data.name} detail={lastDone(u.data) ? `Last ${dateYear(lastDone(u.data)!)}` : undefined} />)}</div></Card>}</div>{!l.length && <Empty>{care ? 'Dentist, eyes, vaccinations: with the interval your doctor named.' : 'Filters, air conditioners, the car. Jarvis shows them before they are due.'}</Empty>}</div>;
}
export function UpkeepPage() { const t = today.value, l = store.all('upkeep').filter(u => u.data.kind !== 'care' && !u.data.archived), late = l.filter(u => dueState(nextDue(u.data), t) === 'late').length, next = l.map(u => ({ u, on: nextDue(u.data) })).sort((a, b) => a.on.localeCompare(b.on))[0]; return <Page at="household/upkeep" main={late ? `${plural(late, 'service')} late.` : next ? `${next.u.data.name} ${sayDue(next.on, t)}.` : 'Nothing to service yet.'}><UpkeepList care={false} /></Page>; }
