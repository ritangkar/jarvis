// Shopping and other simple lists (FR-DAY-09).
import { useRef, useState } from 'preact/hooks';
import { Button, Card, Empty, Headline, IconButton, Item, Loading, Sheet, TextField, TickRow } from '../../design/ui';
import type { ListData } from '../../data/schema.gen';
import type { ListItem } from '../../data/shapes';
import { randomId } from '../../data/store';
import { store } from '../../app/boot';
import { go, href } from '../../app/router';
import { AreaNav } from '../../app/nav';
import { HeadActions } from '../../app/shell';
import { plural } from '../../rules/format';
import { save, trySave, useTypes } from '../shared/data';
import { wide } from '../shared/wide';
import { restockOps } from '../household/pantry';
import { closeSheet, openSheet } from '../shared/sheets';

const lists = () => store.all('list').filter(l => !l.data.archived && !l.data.tripId && l.data.kind !== 'template').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || a.createdAt - b.createdAt);
const items = (d: ListData): [string, ListItem][] => Object.entries(d.items ?? {}).sort(([, a], [, b]) => Number(Boolean(a.done)) - Number(Boolean(b.done)) || (a.order ?? 0) - (b.order ?? 0));
export function Lists({ parts }: { parts: string[] }) {
  const ready = useTypes(['list', 'stock']); if (!ready) return <Loading />;
  const all = lists(), one = all.find(l => l.id === parts[0]) ?? (wide.value ? all[0] : undefined), left = (d: ListData): number => items(d).filter(([, i]) => !i.done).length;
  const index = <Card title="Lists">{all.length ? <nav aria-label="Lists" class="rows">{all.map(l => <Item key={l.id} href={href(`lists/${l.id}`)} icon="list-checks" title={l.data.name} detail={left(l.data) ? `${left(l.data)} left` : items(l.data).length ? 'All ticked' : 'Empty'} />)}</nav> : <Empty>No lists yet. Groceries are a good first one.</Empty>}<div class="actions foot"><Button icon="plus" kind={all.length ? 'soft' : 'main'} onClick={() => openSheet(() => <NameForm />)}>New list</Button></div></Card>;
  return <><Headline date={one && !wide.value ? <a href={href('lists')}>Lists</a> : 'Lists'} main={one ? `${one.data.name}.` : all.length ? `${plural(all.length, 'list')}.` : 'No lists yet.'} second={one ? (left(one.data) ? `${left(one.data)} left.` : items(one.data).length ? 'All ticked.' : undefined) : undefined} actions={<HeadActions />} /><AreaNav />
    {wide.value ? <div class="cols listpanes">{index}{one && <OneList key={one.id} id={one.id} data={one.data} />}</div> : one ? <OneList key={one.id} id={one.id} data={one.data} /> : index}</>;
}
const inPantry = (t: string): boolean => store.all('stock').some(s => s.data.name.toLowerCase() === t.toLowerCase());
function OneList({ id, data }: { id: string; data: ListData }) {
  const [text, setText] = useState(''), box = useRef<HTMLInputElement>(null), rows = items(data), ticked = rows.filter(([, i]) => i.done).length, stocked = rows.filter(([, i]) => i.done && inPantry(i.text)).length;
  const edit = (f: (i: Record<string, ListItem>) => Record<string, ListItem>, said: string): Promise<unknown> => save(store.edit('list', id, d => ({ ...d, items: f({ ...d.items }) })), said);
  const add = async (): Promise<void> => {
    const lines = text.split(/[\n,]/).map(s => s.trim()).filter(Boolean); if (!lines.length) return; setText(''); box.current?.focus(); let n = Math.max(0, ...rows.map(([, i]) => i.order ?? 0));
    await edit(m => { for (const l of lines) { const q = /^(.*\S)\s+(?:x\s*)?(\d+(?:\.\d+)?\s*(?:kg|g|l|ml|pcs|packets?|dozen)?)$/i.exec(l); m[`i${randomId(8)}`] = { text: (q ? q[1]! : l).slice(0, 200), ...(q ? { qty: q[2]!.trim() } : {}), order: ++n }; } return m; }, lines.length > 1 ? `${lines.length} things added.` : `${lines[0]} added.`);
  };
  return <Card title={data.name} aside={rows.length > 0 && `${ticked} of ${rows.length}`}><form class="rowx" onSubmit={e => { e.preventDefault(); void add(); }}><input ref={box} class="in grow" aria-label="Add to the list" placeholder="Add, for example milk 2" value={text} maxLength={1000} enterKeyHint="done" onInput={e => setText(e.currentTarget.value)} /><Button type="submit" kind="main">Add</Button></form>
    {rows.length ? <div class="rows">{rows.map(([k, i]) => <TickRow key={k} done={Boolean(i.done)} title={i.text} detail={i.qty} onToggle={() => void edit(m => ({ ...m, [k]: { ...m[k]!, done: !i.done } }), i.done ? `${i.text}: back on the list.` : `${i.text}: ticked.`)} right={<IconButton label={`Remove ${i.text}`} icon="x" onClick={() => void edit(m => { delete m[k]; return m; }, `${i.text} removed.`)} />} />)}</div> : <Empty>Nothing on this list yet.</Empty>}
    <div class="actions foot">{ticked > 0 && <>{stocked > 0 && <Button small onClick={() => void save(store.commit([...restockOps(data.items ?? {}), { edit: id, change: ((d: ListData) => ({ ...d, items: Object.fromEntries(Object.entries(d.items ?? {}).filter(([, i]) => !(i.done && inPantry(i.text)))) })) as never }], { atomic: true }), 'Into the pantry, and off the list.')}>Into the pantry ({stocked})</Button>}<Button small onClick={() => void edit(m => Object.fromEntries(Object.entries(m).filter(([, i]) => !i.done)), 'Ticked things cleared.')}>Clear ticked</Button><Button small onClick={() => void edit(m => Object.fromEntries(Object.entries(m).map(([k, i]) => [k, { ...i, done: false }])), 'Ready to use again.')}>Use again</Button></>}<Button small icon="pen-line" onClick={() => openSheet(() => <NameForm id={id} name={data.name} />)}>Rename</Button><Button small kind="danger" onClick={() => void save(store.remove(id), 'List moved to the bin.').then(d => d && go('lists'))}>Delete</Button></div></Card>;
}
function NameForm({ id, name = '' }: { id?: string; name?: string }) {
  const [v, setV] = useState(name), [err, setErr] = useState<string | null>(null);
  const ok = async (): Promise<void> => { const n = v.trim(); if (!n) { setErr('Give the list a name.'); return; } const w = id ? store.edit('list', id, d => ({ ...d, name: n })) : store.add('list', { name: n, order: lists().length }), e = await trySave(w, id ? 'Renamed.' : 'List added.'); if (e) setErr(e); else { closeSheet(); if (!id) go(`lists/${(await w).ids[0]}`); } };
  return <Sheet title={id ? 'Rename list' : 'New list'} onClose={closeSheet} footer={<Button kind="main" onClick={() => void ok()}>{id ? 'Save' : 'Add'}</Button>}><TextField label="Name" auto value={v} onValue={x => { setV(x); setErr(null); }} onEnter={() => void ok()} error={err} placeholder="Groceries" /></Sheet>;
}
