// Brain dump: every line becomes a suggestion that waits for a yes (FR-DAY-13). Rules only, no AI.
import { HeadActions } from '../../app/shell';
import { AreaNav } from '../../app/nav';
import { useEffect, useState } from 'preact/hooks';
import { AmountField, Button, Card, DateField, Empty, Err, Headline, Loading, Select, TextField, TimeField, toast } from '../../design/ui';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { canLogOn, fromMinutes, minutes } from '../../rules/dates';
import { clock, count, dateLong, rupees, sentence } from '../../rules/format';
import { sortLine } from '../../rules/parse';
import { MicButton } from '../shared/form';
import { guess, isSpend, OTHER } from '../../rules/keywords';
import { AccountSelect, CategorySelect } from '../money/forms';
import { accountName, categories, categoryName, defaultAccount, history, txnOp } from '../money/service';
import { sayError, useTypes } from '../shared/data';

type Kind = 'task' | 'appointment' | 'expense' | 'note';
export interface Row { line: string; at: number; kind: Kind; title: string; date: string | null; time: string; ask: string | null; open: boolean; err: string; amount: number | null; category: string; account: string }
export const NAMES: Record<Kind, string> = { task: 'Task', appointment: 'Appointment', expense: 'Expense', note: 'Note' };
export function suggest(line: string, at: number): Row | null {
  const past = history(), cats = categories(), s = sortLine(line, today.value, n => isSpend(n, past, cats)); if (!s) return null; const base = { line, at, open: false, err: '', date: null, time: '', ask: null, amount: null, category: '', account: defaultAccount() };
  if (s.kind === 'expense') { const g = guess(s.note, past, cats); return { ...base, kind: 'expense', title: s.note, amount: s.amount, date: s.date, category: g.category ?? '', account: g.account ?? base.account }; }
  return s.kind === 'task' || s.kind === 'appointment' ? { ...base, kind: s.kind, title: s.title || line, date: s.date, time: s.time ?? '', ask: s.askAmPm } : { ...base, kind: 'note', title: s.kind === 'note' ? s.text : line };
}
export const ready1 = (r: Row): boolean => Boolean(r.title.trim()) && (r.kind === 'note' || (r.kind === 'expense' ? Boolean(r.amount && r.amount > 0 && r.account && r.date && canLogOn(r.date, today.value)) : !r.ask && (r.kind !== 'appointment' || Boolean(r.date && r.time))));
export const opOf = (r: Row): Op => { const title = r.title.trim(); if (r.kind === 'expense') return txnOp({ kind: 'expense', amount: r.amount!, from: r.account, note: title, category: r.category || OTHER }, r.date!); return r.kind === 'note' ? { put: { type: 'note', data: { text: title, kind: 'note' } } } : r.kind === 'appointment' ? { put: { type: 'appointment', data: { title: title.slice(0, 200), date: r.date!, time: r.time } } } : { put: { type: 'task', data: { title: title.slice(0, 200), status: 'open', ...(r.date ? { date: r.date, ...(r.time ? { time: r.time } : {}) } : {}) } } }; };

export function Dump() {
  const loaded = useTypes(['task', 'appointment', 'note', 'settings', 'txn', 'account', 'category']), [text, setText] = useState<string | null>(null), [rows, setRows] = useState<Row[]>([]);
  useEffect(() => { void store.draft<string>('dump').then(d => setText(d ?? '')); }, []);
  const usual = loaded ? defaultAccount() : ''; // The accounts of a new device may arrive after the lines were sorted: cards without one take it then.
  useEffect(() => { if (usual) setRows(l => (l.some(r => !r.account) ? l.map(r => (r.account ? r : { ...r, account: usual })) : l)); }, [usual]);
  if (!loaded || text === null) return <Loading />;
  const type = (t: string): void => { setText(t); void store.setDraft('dump', t || undefined); };
  const sort = (): void => { const r = text.split('\n').map(suggest).filter((x): x is Row => x !== null); setRows(r); if (!r.length) toast('Write something first.'); };
  /** A line leaves the text only when it has been handled, so nothing disappears by itself. */
  const settle = (gone: Row[]): void => { const at = new Set(gone.map(r => r.at)), lines = text.split('\n'), keep = lines.map((l, i) => [l, i] as const).filter(([l, i]) => !at.has(i) || l.trim() !== gone.find(r => r.at === i)!.line.trim()), map = new Map(keep.map(([, i], n) => [i, n])); type(keep.map(([l]) => l).join('\n')); setRows(rows.filter(r => !gone.includes(r)).map(r => ({ ...r, at: map.get(r.at) ?? r.at }))); };
  const add = async (list: Row[]): Promise<void> => { if (!list.length) return; try { const d = await store.commit(list.map(opOf)); settle(list); const back = text; toast(list.length === 1 ? `${NAMES[list[0]!.kind]} added.` : `${sentence(count(list.length))} added.`, async () => { await d.undo(); type(back); setRows(rows); }); } catch (e) { toast(sayError(e)); } };
  const change = (r: Row, c: Partial<Row>): void => setRows(rows.map(x => (x === r ? { ...x, ...c, err: '' } : x))), ok = rows.filter(ready1);
  return <><Headline date="Lists" main="One thing per line. You check each one before it is saved." actions={<HeadActions />} /><AreaNav /><div class="g2">
    <Card title="Write"><div class="stack"><TextField label="Everything on your mind" area auto value={text} onValue={type} placeholder={'For example:\ncall the bank 2pm\ndentist tue 4'} /><MicButton reminder onText={t => type(text ? `${text}\n${t}` : t)} /><Button kind="main" onClick={sort}>Sort into tasks</Button></div></Card>
    <div class="stack" aria-live="polite">{rows.length > 0 && <div class="rowx between wrap"><span class="strong">{sentence(count(rows.length))} to check</span><Button small kind="main" disabled={!ok.length} onClick={() => void add(ok)}>{ok.length === rows.length ? 'Add all' : `Add all ready (${ok.length})`}</Button></div>}
      {rows.map((r, i) => <Card key={`${r.at}-${r.line}`} title={NAMES[r.kind]}><div class="stack-s">{r.open ? <>
        <Select label="Type" value={r.kind} onValue={k => change(r, { kind: k as Kind })} options={Object.entries(NAMES)} /><TextField label={r.kind === 'note' ? 'Text' : 'Title'} value={r.title} onValue={title => change(r, { title })} />{r.kind === 'expense' && <><AmountField label="Amount" value={r.amount} onValue={amount => change(r, { amount })} /><CategorySelect value={r.category} onValue={category => change(r, { category })} /><AccountSelect label="Paid from" value={r.account} onValue={account => change(r, { account })} /></>}{r.kind !== 'note' && <DateField label="Day" past={r.kind === 'expense'} today={today.value} clearable={r.kind === 'task'} value={r.date} onValue={date => change(r, { date })} />}{(r.kind === 'task' || r.kind === 'appointment') && <><TimeField label="Time" value={r.time} onValue={time => change(r, { time, ask: null })} /></>}</>
        : <><p class="strong">{r.kind === 'expense' && r.amount ? `${rupees(r.amount)} · ` : ''}{r.title}</p>{r.kind === 'expense' ? <p class="small muted">{[r.category ? categoryName(r.category) : 'Other', r.account ? accountName(r.account) : 'Add an account first', r.date && dateLong(r.date)].filter(Boolean).join(', ')}</p> : r.kind !== 'note' && <p class="small muted">{r.date ? `${dateLong(r.date)}${r.time ? ` at ${clock(r.time)}` : ''}` : 'No date, goes to the backlog'}</p>}</>}
        {r.ask && (r.kind === 'task' || r.kind === 'appointment') && <div class="field"><span class="lab">Which time?</span><div class="chips" role="group" aria-label={`Time for ${r.title}`}>{[r.ask, fromMinutes(minutes(r.ask) + 720)].map((t, k) => <button type="button" class="chip" onClick={() => change(r, { time: t.startsWith('12') && k === 0 ? fromMinutes(minutes(t) - 720) : t.startsWith('00') ? '12:' + t.slice(3) : t, ask: null })}>{`${+r.ask!.slice(0, 2)}${r.ask!.endsWith('00') ? '' : r.ask!.slice(2)} ${k ? 'pm' : 'am'}`}</button>)}</div></div>}
        {r.err && <Err>{r.err}</Err>}
        <div class="actions"><Button small kind="main" disabled={Boolean(r.ask) && (r.kind === 'task' || r.kind === 'appointment')} onClick={() => (ready1(r) ? void add([r]) : setRows(rows.map(x => (x === r ? { ...x, open: true, err: !r.title.trim() ? 'Type what it is.' : r.kind === 'expense' ? 'Check the amount, the account and the day.' : 'Choose a day and a time.' } : x))))}>Add</Button><Button small onClick={() => change(r, { open: !r.open })}>{r.open ? 'Close' : 'Change'}</Button><Button small onClick={() => settle([r])} aria-label={`Remove ${r.title}`}>Remove</Button></div></div><span class="vh">{i + 1} of {rows.length}</span></Card>)}
      {!rows.length && <Card title="Suggestions"><Empty>Press "Sort into tasks" and each line shows up here. Nothing is saved until you add it.</Empty></Card>}</div></div></>;
}
