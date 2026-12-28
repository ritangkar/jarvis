import { ToolHead } from '../../app/nav';
// Bin, old versions and entries that need attention (FR-SYS-05, FR-SYS-09, FR-SYS-14).
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Empty, Headline, Item, Loading, Remind, Sheet, toast } from '../../design/ui';
import type { AnyRec, OutItem, Version } from '../../data/db';
import { TYPES, type RecType } from '../../data/schema.gen';
import { back } from '../../app/router';
import { online, sync, syncNow } from '../../app/boot';
import { saveStuck } from '../../app/system';
import { save, sayError, store, today, useTypes } from '../shared/data';
import { detailOf, fieldName, hrefOf, KINDS, showValue, titleOf } from '../shared/names';
import { diffDays, localDay, localTime } from '../../rules/dates';
import { dateYear, plural } from '../../rules/format';

const ALL = Object.keys(TYPES) as RecType[], HIDE = new Set<RecType>(['day', 'mealDay', 'settings', 'image', 'backupLog']);
/** A goal, loan, bill or investment comes back with the entries that went to the bin in the same moment. */
const OWNERS = new Set<RecType>(['savingsGoal', 'debt', 'bill', 'asset', 'balanceCheck']), PARTS = new Set<RecType>(['txn', 'allocation', 'valuation']);
function partsOf(r: AnyRec, all: AnyRec[]): AnyRec[] {
  const near = all.filter(x => PARTS.has(x.type) && Math.abs(x.deletedAt! - r.deletedAt!) < 5000), names = (x: AnyRec, id: string): boolean => Object.values(x.data).includes(id), direct = near.filter(x => names(x, r.id)); return near.filter(x => direct.includes(x) || direct.some(y => names(x, y.id) || names(y, x.id)));
}
const moment = (ms: number): string => { const d = new Date(ms); return `${dateYear(localDay(d))}, ${localTime(d)}`; };

export function Bin() {
  const ready = useTypes(ALL), [sure, setSure] = useState<AnyRec | null>(null), [busy, setBusy] = useState(false);
  if (!ready) return <Loading />;
  const list = ALL.filter(t => !HIDE.has(t)).flatMap(t => store.withBin(t) as AnyRec[]).filter(r => r.deletedAt !== null).sort((a, b) => b.deletedAt! - a.deletedAt!);
  const left = (r: AnyRec): number => Math.max(0, 30 - diffDays(localDay(new Date(r.deletedAt!)), today.value));
  const drop = async (r: AnyRec): Promise<void> => { setBusy(true); try { if (!sync) throw Object.assign(new RangeError("You're offline. Connect to delete for good.")); await sync.dropNow(r.id); toast('Deleted for good.'); setSure(null); } catch (e) { toast((e as { code?: string }).code === 'offline' || !online.value ? "You're offline. Connect to delete for good." : (e as { code?: string }).code ? (e as Error).message : sayError(e)); } setBusy(false); };
  return <><ToolHead title="Bin" main={list.length ? `${plural(list.length, 'thing')}, kept for 30 days.` : 'Empty. What you delete stays here for 30 days.'} />
    {list.length > 0 && <Card><ul class="rows">{list.map(r => <li key={r.id}><Item icon={KINDS[r.type].icon} title={titleOf(r)} detail={`${detailOf(r)} · ${plural(left(r), 'day')} left`}><span class="rowx"><Button small onClick={() => { const more = OWNERS.has(r.type) ? partsOf(r, list) : []; void save(store.commit([r, ...more].map(x => ({ unbin: x.id })), { reason: 'restore' }), more.length ? `Restored, with ${plural(more.length, 'entry', 'entries')} deleted at the same time.` : 'Restored.'); }}>Restore</Button><Button small kind="danger" onClick={() => setSure(r)}>Delete for good</Button></span></Item></li>)}</ul></Card>}
    {sure && <Sheet title="Delete for good?" onClose={() => setSure(null)} footer={<><Button onClick={() => setSure(null)}>Keep it</Button><Button kind="danger" busy={busy} onClick={() => void drop(sure)}>Delete for good</Button></>}><p><strong>{titleOf(sure)}</strong> can't be brought back after this.</p></Sheet>}</>;
}

const WHY: Record<string, string> = { edit: 'Changed', conflict: 'Replaced by a later change on another device', delete: 'Deleted', restore: 'An older copy was brought back', import: 'Changed by a report', undo: 'Undone' };
export function OldVersions({ id }: { id: string }) {
  const [now, setNow] = useState<AnyRec | null | undefined>(undefined), [list, setList] = useState<Version[]>([]), [open, setOpen] = useState<Version | null>(null), [note, setNote] = useState('');
  const read = async (): Promise<void> => { setNow(await store.get(id) ?? null); setList(await store.versionsOf(id)); };
  useEffect(() => { void read(); if (sync) sync.fetchVersions(id).then(read).catch(() => setNote("You're offline. Copies made on other devices may be missing.")); }, [id]);
  if (now === undefined) return <Loading />;
  if (now === null) return <><Headline main="Not found." /><Empty action={<Button onClick={() => back()}>Go back</Button>}>This record is not on this device.</Empty></>;
  const fields = (v: Version): string[] => { const a = (v.before?.data ?? {}) as Record<string, unknown>, b = now.data as unknown as Record<string, unknown>; return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(f => JSON.stringify(a[f]) !== JSON.stringify(b[f])); };
  const D = (r: AnyRec | null, f: string): unknown => (r?.data as unknown as Record<string, unknown> | undefined)?.[f];
  return <><Headline date="Earlier versions" main={`${KINDS[now.type].name}: ${titleOf(now)}`} actions={<Button small icon="arrow-left" onClick={() => back()}>Back</Button>} />
    {note && <Remind icon="cloud-off">{note}</Remind>}
    <Card title="Now" aside={`Created ${moment(now.createdAt)}`}><Item icon="check" title={`Last changed ${moment(now.editedAt)}`} detail={now.editedBy === store.env.deviceId ? 'on this device' : 'on another device'} href={hrefOf(now) ?? undefined} /></Card>
    <div class="gap">{list.length ? <Card title="Before that"><ul class="rows">{list.map(v => <li key={v.opId}><Item cue="open" onClick={() => setOpen(v)} icon="history" title={moment(v.before?.editedAt ?? v.editedAt)} detail={`${WHY[v.reason]} on ${moment(v.editedAt)}${v.editedBy === store.env.deviceId ? ', this device' : ''}`} /></li>)}</ul></Card> : <Empty>There are no earlier versions.</Empty>}</div>
    {open && <Sheet wide title="Compare" onClose={() => setOpen(null)} footer={<><Button onClick={() => setOpen(null)}>Close</Button>{open.before && <Button kind="main" onClick={async () => { if (await save(store.revert(open), 'The older version is back.')) { setOpen(null); await read(); } }}>Bring this one back</Button>}</>}>
      <div class="scrollx" tabIndex={0} role="region" aria-label="Differences"><table class="data"><thead><tr><th scope="col">Field</th><th scope="col">Then</th><th scope="col">Now</th></tr></thead><tbody>
        {now.day !== open.before?.day && <tr><td>Date</td><td>{open.before?.day ? dateYear(open.before.day) : 'Empty'}</td><td>{now.day ? dateYear(now.day) : 'Empty'}</td></tr>}
        {fields(open).map(f => <tr key={f}><td>{fieldName(f)}</td><td>{showValue(now.type, f, D(open.before, f))}</td><td>{showValue(now.type, f, D(now, f))}</td></tr>)}</tbody></table></div>
      {!fields(open).length && now.day === open.before?.day && <p>The same as now.</p>}<p class="tiny muted">Bringing it back keeps today's version here too.</p></Sheet>}</>;
}

export function Attention() {
  const [list, setList] = useState<OutItem[] | null>(null); void store.attention.value; void store.waiting.value;
  const read = async (): Promise<void> => setList(await store.waitingItems()); useEffect(() => { void read(); }, [store.attention.value, store.waiting.value]);
  if (!list) return <Loading />;
  const stuck = list.filter(i => i.state === 'attention'), wait = list.filter(i => i.state === 'waiting');
  const again = async (i: OutItem): Promise<void> => { await store.retry(i.recId); await syncNow(); await read(); };
  return <><ToolHead title="Waiting entries" main={stuck.length ? `${plural(stuck.length, 'entry', 'entries')} could not be sent.` : wait.length ? `${plural(wait.length, 'entry', 'entries')} waiting.` : 'Everything is sent.'} />
    {stuck.length > 0 && <Card title="Needs attention"><p class="small muted">They are safe on this device. Change them, try again, or keep a copy.</p><ul class="rows">{stuck.map(i => <li key={i.opId}><Item icon="triangle-alert" title={titleOf(i.doc)} detail={i.error ?? 'It was refused.'}><span class="rowx"><Button small onClick={() => void again(i)}>Try again</Button>{hrefOf(i.doc) && <a class="btn small" href={hrefOf(i.doc)!}>Open</a>}</span></Item></li>)}</ul><div class="actions"><Button icon="download" onClick={() => void saveStuck()}>Download these entries</Button></div></Card>}
    {wait.length > 0 && <Card title="Waiting to sync" aside={<Button small onClick={() => void syncNow().then(read)}>Sync now</Button>}><ul class="rows">{wait.slice(0, 100).map(i => <li key={i.opId}><Item icon={KINDS[i.type].icon} title={titleOf(i.doc)} detail={`${detailOf(i.doc)} · ${moment(i.editedAt)}`} /></li>)}</ul></Card>}</>;
}
