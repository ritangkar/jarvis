// Parts several areas share: attachments, tags, short lists, related records, other currencies, texts to copy, choosing several at once.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { pageAdd, type AddRow } from '../../app/add';
import { AmountField, Button, DateField, Err, Field, IconButton, Item, Loading, NumberField, Picker, Select, Sheet, TextField, TickRow, toast, Menu } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { AnyRec, Rec } from '../../data/db';
import { TYPES, type RecType } from '../../data/schema.gen';
import type { CustomField, EvidenceRef, Fx, Step } from '../../data/shapes';
import { newId, randomId, type Op } from '../../data/store';
import { store, sync, today } from '../../app/boot';
import { go } from '../../app/router';
import { CURRENCIES, toRupees } from '../../rules/ahead';
import { group, plural, rupees } from '../../rules/format';
import { MAX_BYTES, smallCopy } from '../views/picture';
import { save, sayError, settled } from './data';
import { detailOf, hrefOf, KINDS, titleOf } from './names';
import { closeSheet, openSheet } from './sheets';
import { setSettings, settings } from './settings';

const uid6 = (): string => randomId(6);

// ---------- attachments: small copies in the owner's own database ----------
export const FILE_NOTE = 'A copy of up to 200 KB is kept with your records. Pictures are made smaller. Keep larger files in Drive and add the link.';
async function readFile(f: File): Promise<{ mime: string; b64: string; w: number; h: number; name: string }> {
  const name = f.name.slice(0, 120); if (f.type.startsWith('image/')) return { ...(await smallCopy(f)), name };
  if (f.type !== 'application/pdf') throw new RangeError('Choose a picture or a PDF.'); if (f.size > MAX_BYTES) throw new RangeError(`This PDF has ${group(Math.round(f.size / 1024))} KB. Up to 200 KB can be kept here. Put it in Drive and add the link.`);
  const a = new Uint8Array(await f.arrayBuffer()); if (String.fromCharCode(...a.subarray(0, 5)) !== '%PDF-') throw new RangeError('This is not a PDF.'); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return { mime: 'application/pdf', b64: btoa(s), w: 1, h: 1, name };
}
export function FilesField({ ids, onIds, label = 'Copies' }: { ids: string[]; onIds: (ids: string[]) => void; label?: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const add = async (list: FileList | null): Promise<void> => {
    if (!list?.length) return; setBusy(true); setErr(null); const got: string[] = [];
    try { for (const f of [...list].slice(0, 10 - ids.length)) { const d = await readFile(f), id = newId('image'); await store.commit([{ put: { type: 'image', id, data: d } }]); got.push(id); } } catch (e) { setErr(sayError(e)); } if (got.length) onIds([...ids, ...got]); setBusy(false);
  };
  return <div class="field"><span class="lab">{label}</span>{ids.length > 0 && <FileRows ids={ids} onDrop={id => onIds(ids.filter(x => x !== id))} />}<div><label class={`btn small filebtn ${busy || ids.length >= 10 ? 'off' : ''}`}><Icon name="paperclip" small />{busy ? 'One moment…' : 'Add a picture or PDF'}<input type="file" multiple accept="image/*,application/pdf" class="vh" disabled={busy || ids.length >= 10} onChange={e => { const l = e.currentTarget.files; void add(l).then(() => {}); e.currentTarget.value = ''; }} /></label></div>{err && <Err>{err}</Err>}<span class="hint">{FILE_NOTE}</span></div>;
}
export function useFiles(ids: string[] | undefined): Rec<'image'>[] | null { const [l, set] = useState<Rec<'image'>[] | null>(null), key = (ids ?? []).join(); useEffect(() => { let on = true; void Promise.all((ids ?? []).map(i => store.get(i))).then(r => on && set(r.filter((x): x is Rec<'image'> => Boolean(x && x.type === 'image' && x.deletedAt === null)))); return () => { on = false; }; }, [key, sync?.lastDone.value]); return l; }
const blobOf = (r: Rec<'image'>): Blob => { const s = atob(r.data.b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: r.data.mime }); };
export function download(name: string, body: Blob | string, type = 'text/plain'): void { const a = document.createElement('a'); a.href = URL.createObjectURL(typeof body === 'string' ? new Blob([body], { type: `${type};charset=utf-8` }) : body); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120_000); }
export function FileRows({ ids, onDrop }: { ids?: string[]; onDrop?: (id: string) => void }) {
  const l = useFiles(ids); if (!ids?.length) return null; if (!l) return <Loading rows={1} />;
  return <div class="rows">{ids.map((id, i) => { const r = l.find(x => x.id === id), pdf = r?.data.mime === 'application/pdf', name = r?.data.name ?? `Copy ${i + 1}`; return r ? <div class="rowx" key={id}><div class="grow"><Item cue="open" onClick={() => (pdf ? download(name, blobOf(r)) : openSheet(() => <Sheet wide title={name} onClose={closeSheet} footer={<Button icon="download" onClick={() => download(name, blobOf(r))}>Download</Button>}><img class="shot" src={`data:${r.data.mime};base64,${r.data.b64}`} alt={name} /></Sheet>))} icon={pdf ? 'file-text' : 'image'} title={name} detail={`${pdf ? 'PDF' : 'Picture'}, ${group(Math.round((r.data.b64.length * 0.75) / 1024))} KB`} /></div>{onDrop && <IconButton label={`Remove ${name}`} icon="x" onClick={() => onDrop(id)} />}</div> : <p class="small muted" key={id}>{`Copy ${i + 1} is not on this device.`}</p>; })}</div>;
}

// ---------- words and lines ----------
export function TagsField({ label, value, onValue, hint, suggest = [] }: { label: string; value: string[]; onValue: (v: string[]) => void; hint?: string; suggest?: string[] }) {
  const [t, setT] = useState(''), add = (x: string): void => { const l = x.split(',').map(s => s.trim()).filter(Boolean); if (l.length) onValue([...new Set([...value, ...l])].slice(0, 50)); setT(''); }, open = suggest.filter(s => !value.includes(s) && s.toLowerCase().includes(t.trim().toLowerCase())).slice(0, 8);
  return <Field label={label} hint={hint ?? 'Enter or a comma adds one'}>{p => <div class="stack-s">{value.length > 0 && <div class="chips">{value.map(v => <button type="button" class="chip" key={v} aria-label={`Remove ${v}`} onClick={() => onValue(value.filter(x => x !== v))}>{v}<Icon name="x" small /></button>)}</div>}<input {...p} class="in" value={t} maxLength={80} autocomplete="off" onInput={e => { const v = e.currentTarget.value; if (v.includes(',')) add(v); else setT(v); }} onKeyDown={e => { if (e.key === 'Enter' && t.trim()) { e.preventDefault(); add(t); } }} onBlur={() => t.trim() && add(t)} />{open.length > 0 && <div class="chips">{open.map(s => <button type="button" class="chip" key={s} onClick={() => add(s)}>{s}</button>)}</div>}</div>}</Field>;
}
export function StepsField({ label, value, onValue, add = 'Add', ticks }: { label: string; value: Step[]; onValue: (v: Step[]) => void; add?: string; ticks?: boolean }) {
  const [t, setT] = useState(''), put = (): void => { if (!t.trim()) return; onValue([...value, { id: uid6(), text: t.trim() }]); setT(''); }, one = label.toLowerCase();
  return <div class="field"><span class="lab">{label}</span><ul class="stack-s">{value.map((s, i) => <li class="rowx" key={s.id}>{ticks && <input type="checkbox" class="cb" aria-label={`${s.text}: done`} checked={Boolean(s.done)} onChange={() => onValue(value.map(x => (x.id === s.id ? { ...x, done: !x.done } : x)))} />}<input class="in grow" aria-label={`${label} ${i + 1}`} value={s.text} maxLength={500} onInput={e => onValue(value.map(x => (x.id === s.id ? { ...x, text: e.currentTarget.value } : x)))} /><IconButton label={`Remove ${one} ${i + 1}`} icon="x" onClick={() => onValue(value.filter(x => x.id !== s.id))} /></li>)}</ul>
    <div class="rowx"><input class="in grow" aria-label={`New in ${one}`} placeholder={add} value={t} maxLength={500} onInput={e => setT(e.currentTarget.value)} onKeyDown={e => { if (e.key === 'Enter' && t.trim()) { e.preventDefault(); put(); } }} /><Button small disabled={!t.trim()} onClick={put}>Add</Button></div></div>;
}

// ---------- related records ----------
/** Loaded only when asked for. */
export const ABOUT: RecType[] = ['project', 'goal', 'trip', 'item', 'contact', 'visit', 'medicine', 'testResult', 'appointment', 'bill', 'debt', 'account', 'asset', 'learning', 'note', 'document'];
export const useAbout = (types: RecType[] = ABOUT): boolean => { const [ok, set] = useState(store.isLoaded(types)); useEffect(() => { if (!ok) void store.load(types).then(() => set(true)); }, []); return ok; };
const findAny = (r: EvidenceRef): AnyRec | undefined => (r.type in TYPES ? (store.find(r.type as RecType, r.id) as AnyRec | undefined) : undefined);
export function AboutField({ value, onValue, types = ABOUT, not }: { value: EvidenceRef[]; onValue: (v: EvidenceRef[]) => void; types?: RecType[]; not?: string }) {
  const ready = useAbout(types), [open, setOpen] = useState(false), has = new Set(value.map(v => v.id));
  return <div class="field"><span class="lab">Belongs to</span>{value.length > 0 && <div class="chips">{value.map(v => { const r = ready ? findAny(v) : undefined, n = r && r.deletedAt === null ? titleOf(r) : 'Not here any more'; return <button type="button" class="chip" key={v.id} aria-label={`Remove ${n}`} onClick={() => onValue(value.filter(x => x.id !== v.id))}>{n}<Icon name="x" small /></button>; })}</div>}
    {!open ? <div><Button small icon="link" onClick={() => setOpen(true)}>Connect a record</Button></div> : !ready ? <Loading rows={1} /> : <Picker auto label="Find a record" options={types.flatMap(t => (store.all(t) as AnyRec[]).filter(r => r.id !== not && !has.has(r.id)).map(r => ({ id: `${t}/${r.id}`, label: titleOf(r), detail: KINDS[t].name, icon: KINDS[t].icon }))).sort((a, b) => a.label.localeCompare(b.label))} onPick={k => { const [type, id] = k.split('/') as [string, string]; onValue([...value, { type, id }]); setOpen(false); }} />}</div>;
}
export function AboutList({ refs }: { refs?: EvidenceRef[] }) { const types = [...new Set((refs ?? []).map(r => r.type).filter(t => t in TYPES))] as RecType[], [, up] = useState(0); useEffect(() => { if (types.length && !store.isLoaded(types)) void store.load(types).then(() => up(n => n + 1)); }, [types.join()]); const l = (refs ?? []).flatMap(r => { const x = findAny(r); return x && x.deletedAt === null ? [x] : []; }); return l.length ? <div class="rows">{l.map(r => <Item key={r.id} href={hrefOf(r) ?? undefined} icon={KINDS[r.type].icon} title={titleOf(r)} detail={detailOf(r)} />)}</div> : null; }
/** Everything that names this record in "belongs to". */
export const papersOf = (id: string): Rec<'document'>[] => store.all('document').filter(d => d.data.about?.some(a => a.id === id)).sort((a, b) => a.data.name.localeCompare(b.data.name));

// ---------- another currency ----------
/** The rupee amount follows from the foreign one; the rate is always typed by the owner. */
export function FxField({ value, onValue, last }: { value: Fx | undefined; onValue: (fx: Fx | undefined, paise: number | null) => void; last?: Partial<Fx> }) {
  const [cur, setCur] = useState(value?.currency ?? ''), [amount, setAmount] = useState<number | null>(value ? value.amount / 100 : null), [rate, setRate] = useState<number | null>(value?.rate ?? null), [src, setSrc] = useState(value?.source ?? '');
  const out = (c: string, a: number | null, r: number | null, s: string): void => { if (!c) { onValue(undefined, null); return; } if (a && r && a > 0 && r > 0) { const fx: Fx = { amount: Math.round(a * 100), currency: c, rate: r, ...(s.trim() ? { source: s.trim() } : {}) }; onValue(fx, toRupees(fx)); } };
  return <div class="stack-s"><Select label="Paid in another currency" none="No, in rupees" value={cur} onValue={c => { const r = rate ?? (c === last?.currency ? last.rate ?? null : null); setCur(c); setRate(r); out(c, amount, r, src); }} options={[...new Set([...(last?.currency ? [last.currency] : []), ...CURRENCIES])].map(c => [c, c])} />
    {cur && <><div class="g2"><NumberField label={`Amount in ${cur}`} min={0} value={amount} onValue={v => { setAmount(v); out(cur, v, rate, src); }} /><NumberField label={`Rupees for 1 ${cur}`} min={0} step={0.5} value={rate} onValue={v => { setRate(v); out(cur, amount, v, src); }} /></div><TextField label="Where the rate is from (optional)" value={src} placeholder="For example: Card statement, exchange counter" onValue={s => { setSrc(s); out(cur, amount, rate, s); }} /><p class="hint" role="status">{amount && rate ? `Counts as ${rupees(Math.round(amount * 100 * rate))}.` : 'Type the amount and the rate you paid.'}</p></>}</div>;
}

// ---------- texts to take away ----------
export function TextOut({ text, file, edit, print }: { text: string; file: string; /** The owner may change the text before taking it; the change is not kept. */ edit?: boolean; print?: string }) {
  // An own version belongs to the text it was made from: other parts chosen, and the page is written anew.
  const [own, setOwn] = useState<{ from: string; text: string } | null>(null), now = own?.from === text ? own.text : text;
  const copy = async (): Promise<void> => { try { await navigator.clipboard.writeText(now); toast('Copied.'); } catch { toast('Your browser did not allow copying. Select the text and copy it.'); } };
  return <div class="stack"><textarea class="in mono" readOnly={!edit} aria-label="Text" rows={14} value={now} onFocus={e => { if (!edit) e.currentTarget.select(); }} onInput={e => edit && setOwn({ from: text, text: e.currentTarget.value })} />{print && <pre class="paper" aria-hidden="true">{now}</pre>}<div class="actions"><Button kind="main" icon="copy" onClick={() => void copy()}>Copy</Button><Button icon="download" onClick={() => download(file, now, 'text/markdown')}>Download</Button>{print && <Button icon="file-text" onClick={() => { const t = document.title; document.title = print; window.print(); document.title = t; }}>Print or PDF</Button>}</div></div>;
}

// ---------- the owner's own fields ----------
export const FIELD_ON: [string, string][] = [['document', 'Documents'], ['item', 'Things'], ['project', 'Projects']];
export const ownFields = (on: string): CustomField[] => (settings().prefs?.fields ?? []).filter(f => f.on === on);
export const setPrefs = (f: (p: NonNullable<ReturnType<typeof settings>['prefs']>) => NonNullable<ReturnType<typeof settings>['prefs']>) => setSettings(s => ({ ...s, prefs: f({ ...s.prefs }) }));
export const OwnList = ({ on, extra }: { on: string; extra?: Record<string, string> }) => { const l = ownFields(on).filter(f => extra?.[f.id]); return l.length ? <dl class="facts">{l.map(f => <div key={f.id}><dt>{f.label}</dt><dd>{extra![f.id]}</dd></div>)}</dl> : null; };
export const Facts = ({ list }: { list: [string, ComponentChildren][] }) => { const l = list.filter(([, v]) => v !== undefined && v !== '' && v !== null && v !== false); return l.length ? <dl class="facts">{l.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : null; };

// ---------- several at once ----------
export interface BulkRow { id: string; title: string; detail?: string; value?: string }
export interface BulkAct { label: string; danger?: boolean; ask?: 'date' | 'text' | 'none' | [string, string][]; askLabel?: string; ops: (id: string, value: string) => Op | null }
export const dropAct: BulkAct = { label: 'Delete', danger: true, ops: id => ({ bin: id }) };
export const openBulk = (title: string, rows: () => BulkRow[], acts: BulkAct[]): void => openSheet(() => <Bulk title={title} rows={rows()} acts={acts} />);
function Bulk({ title, rows, acts }: { title: string; rows: BulkRow[]; acts: BulkAct[] }) {
  const [on, setOn] = useState<ReadonlySet<string>>(new Set()), [q, setQ] = useState(''), [act, setAct] = useState<BulkAct | null>(null), [val, setVal] = useState(''), words = q.toLowerCase().split(/\s+/).filter(Boolean), list = rows.filter(r => words.every(w => `${r.title} ${r.detail ?? ''} ${r.value ?? ''}`.toLowerCase().includes(w))), shown = list.slice(0, 200), n = on.size, need = act?.ask && act.ask !== 'none';
  const run = async (): Promise<void> => { const ops = [...on].flatMap(id => act!.ops(id, val.trim()) ?? []); if (await save(store.commit(ops, { atomic: ops.length > 1 && ops.length <= 100 }), `${plural(ops.length, 'record')} ${act!.danger ? 'moved to the bin' : 'changed'}.`)) closeSheet(); };
  return <Sheet wide title={title} onClose={closeSheet} footer={act ? <><p class="grow strong" role="alert">{act.label}: {plural(n, 'record')}?</p><Button onClick={() => setAct(null)}>Not now</Button><Button kind={act.danger ? 'danger' : 'main'} disabled={Boolean(need && !val.trim())} onClick={() => void run()}>{act.danger ? 'Yes, delete' : 'Change them'}</Button></> : <>{acts.map(a => <Button key={a.label} small kind={a.danger ? 'danger' : 'soft'} disabled={!n} onClick={() => { setVal(''); setAct(a); }}>{a.label}</Button>)}</>}>
    {act && need ? (act.ask === 'date' ? <DateField label={act.askLabel ?? 'Day'} today={today.value} value={val || null} onValue={v => setVal(v ?? '')} /> : act.ask === 'text' ? <TextField label={act.askLabel ?? act.label} auto value={val} onValue={setVal} /> : <Select label={act.askLabel ?? act.label} none="Choose" value={val} onValue={setVal} options={act.ask as [string, string][]} />) : <><TextField label="Search" value={q} onValue={setQ} /><div class="rowx between wrap"><span class="small muted" role="status">{n} of {rows.length} chosen</span><span class="rowx"><Button small onClick={() => setOn(new Set([...on, ...shown.map(r => r.id)]))}>Choose all shown</Button><Button small disabled={!n} onClick={() => setOn(new Set())}>None</Button></span></div>
      <div class="rows">{shown.map(r => <TickRow key={r.id} done={on.has(r.id)} title={<span class="keep">{r.title}</span>} label={r.title} detail={r.detail} right={r.value} onToggle={() => setOn(s => { const x = new Set(s); if (x.has(r.id)) x.delete(r.id); else x.add(r.id); return x; })} />)}</div>{list.length > shown.length && <p class="small muted">The first 200 of {list.length}. Search to see others.</p>}</>}</Sheet>;
}
export { AmountField };
/** Beside every "Edit" on a record's own page. It goes to the bin at once, and Undo brings it back. */
/** Edit and Delete of a record in a list, behind one button. */
export function RecordMenu({ id, name, edit, to }: { id: string; name: string; edit: () => void; to?: string }) {
  return <Menu small label={`More for ${name}`} items={[{ label: 'Edit', onClick: edit }, { label: 'Delete', danger: true, onClick: () => void save(store.remove(id), `${name} moved to the bin.`).then(d => { if (d && to) go(to); }) }]} />;
}
export function RemoveButton({ id, to, small }: { id: string; to?: string; small?: boolean }) {
  const drop = (): void => { const r = (Object.keys(TYPES) as RecType[]).flatMap(t => store.withBin(t) as AnyRec[]).find(x => x.id === id); void save(store.remove(id), `${r ? titleOf(r) : 'It'} moved to the bin.`).then(d => { if (d && to) go(to); }); };
  return <Button small={small} icon="trash-2" kind="danger" onClick={drop}>Delete</Button>;
}
/** Tells the + what belongs on this page. With nothing here yet it also shows as a quiet button. */
export function AddHere({ items, empty }: { items: AddRow[]; empty?: boolean }) {
  const last = useRef(items); last.current = items; const names = items.map(i => i.label).join();
  useLayoutEffect(() => { const mine = items.map((x, n) => ({ ...x, run: () => last.current[n]?.run() })); pageAdd.value = mine; return () => { if (pageAdd.value === mine) pageAdd.value = []; }; }, [names]);
  // Before the first sync of this start nobody knows whether the page is really empty.
  return empty && settled() ? <div class="actions start">{items.map(i => <Button key={i.label} icon={i.icon ?? 'plus'} onClick={i.run}>{i.label}</Button>)}</div> : null;
}
