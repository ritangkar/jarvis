// What was changed, when, and from what to what (V3-14.3). Read from the records and their earlier versions; nothing extra is stored.
import { useEffect, useState } from 'preact/hooks';
import { Card, Empty, Item, Loading, Remind, Select } from '../../design/ui';
import type { AnyRec, Reason, Version } from '../../data/db';
import { TYPES, type RecType } from '../../data/schema.gen';
import { store, sync, today } from '../../app/boot';
import { href } from '../../app/router';
import { clock, plural } from '../../rules/format';
import { localDay, localTime } from '../../rules/dates';
import { saidDate } from '../../design/ui';
import { diffRec } from '../../data/merge';
import { useTypes } from '../shared/data';
import { fieldName, KINDS, showValue, titleOf } from '../shared/names';
import { Page } from './index';

const ALL = Object.keys(TYPES) as RecType[], HIDE = new Set<RecType>(['finding', 'image', 'backupLog', 'settings', 'capability']);
interface Change { key: string; at: number; rec: AnyRec; what: string; how: string; here: boolean; fields: string[] }
const HOW: Record<Reason, string> = { edit: 'Changed', conflict: 'Replaced by a later change from another device', delete: 'Deleted', restore: 'Brought back', import: 'Changed by a report from Claude', undo: 'Undone' };
/** Where a new record came from, as far as it can be told. */
const from = (r: AnyRec): string => (r.id.startsWith('txn_csv_') ? 'Added from a bank statement' : /^txn_(bill|loan|emi|income)_/.test(r.id) ? 'Added by "Mark paid"' : 'Added');
const PRIVATE = new Set(['journal', 'notes', 'text', 'thoughts', 'letter', 'b64', 'prompt', 'report']);
export function Changes() {
  const ready = useTypes(ALL), [vers, setVers] = useState<Version[] | null>(null), [type, setType] = useState(''), [show, setShow] = useState(60), n = ready ? ALL.reduce((s, t) => s + store.withBin(t).length, 0) : 0;
  useEffect(() => { void store.lastVersions(400).then(setVers); }, [n, sync?.lastDone.value]); if (!ready || !vers) return <Loading />;
  const recs = new Map(ALL.filter(t => !HIDE.has(t)).flatMap(t => store.withBin(t) as AnyRec[]).map(r => [r.id, r])), out: Change[] = [], by = new Map<string, Version[]>(); for (const v of vers) by.set(v.recId, [...(by.get(v.recId) ?? []), v]);
  for (const r of recs.values()) { if (!type || r.type === type) out.push({ key: `${r.id}+`, at: r.createdAt, rec: r, what: from(r), how: '', here: r.editedBy === store.env.deviceId, fields: [] }); if (r.deletedAt !== null && !by.get(r.id)?.some(v => v.reason === 'delete')) out.push({ key: `${r.id}-`, at: r.deletedAt, rec: r, what: 'Deleted', how: '', here: r.editedBy === store.env.deviceId, fields: [] }); }
  for (const [id, l] of by) { const r = recs.get(id); if (!r) continue; const sorted = [...l].sort((a, b) => a.editedAt - b.editedAt); sorted.forEach((v, i) => { const after = sorted[i + 1]?.before ?? r, was = v.before, keys = was && after ? [...new Set(Object.keys(diffRec(was, after)).map(k => k.split('.')[0]!))].filter(k => !k.startsWith('@')) : [], D = (x: AnyRec | null, f: string): unknown => (x?.data as unknown as Record<string, unknown> | undefined)?.[f]; out.push({ key: v.opId, at: v.editedAt, rec: r, what: HOW[v.reason], how: '', here: v.editedBy === store.env.deviceId, fields: v.reason === 'delete' ? [] : keys.slice(0, 4).map(f => (PRIVATE.has(f) ? `${fieldName(f)} changed` : `${fieldName(f)}: ${showValue(r.type, f, D(was, f)).slice(0, 60)} → ${showValue(r.type, f, D(after, f)).slice(0, 60)}`)) }); }); }
  const list = out.filter(c => !type || c.rec.type === type).sort((a, b) => b.at - a.at), page = list.slice(0, show), days = [...new Set(page.map(c => localDay(new Date(c.at))))], kinds = [...new Set([...recs.values()].map(r => r.type))].sort((a, b) => KINDS[a].name.localeCompare(KINDS[b].name));
  return <Page at="insights/changes" main={`${plural(list.length, 'change')}.`} second="Newest first."><div class="stack"><Select label="Kind" none="Everything" value={type} onValue={v => { setType(v); setShow(60); }} options={kinds.map(k => [k, KINDS[k].name])} />
    {days.map(d => <Card key={d} title={saidDate(d, today.value)}><div class="rows">{page.filter(c => localDay(new Date(c.at)) === d).map(c => <Item key={c.key} href={href(`history/${c.rec.id}`)} icon={KINDS[c.rec.type].icon} title={titleOf(c.rec)} detail={<>{`${c.what}, ${clock(localTime(new Date(c.at)))}${c.here ? '' : ', on another device'}`}{c.fields.map(f => <><br />{f}</>)}</>} />)}</div></Card>)}
    {!list.length && <Empty>Nothing yet.</Empty>}{list.length > page.length && <button type="button" class="btn" onClick={() => setShow(show + 120)}>Show older</button>}<Remind>Notes, journal and other long texts are only named here. Open a line to compare the versions.</Remind></div></Page>;
}
