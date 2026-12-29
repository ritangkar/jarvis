// Data quality: records that don't fit together (V3-14.2). It shows; the owner decides.
import { Button, Card, Empty, Item, Loading, Remind } from '../../design/ui';
import { TYPES, type RecType } from '../../data/schema.gen';
import type { AnyRec } from '../../data/db';
import type { Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { dateYear, plural } from '../../rules/format';
import { localDay } from '../../rules/dates';
import { check, ISSUES, type Issue, type QRec } from '../../rules/quality';
import { FIRST_CATEGORIES } from '../../rules/keywords';
import { FIRST_AREAS, settings } from '../shared/settings';
import { save, useTypes } from '../shared/data';
import { hrefOf, KINDS, titleOf } from '../shared/names';
import { Page } from './index';

const ALL = (Object.keys(TYPES) as RecType[]).filter(t => !['finding', 'image', 'backupLog', 'capability', 'importReport'].includes(t)), BUILT = new Set([...FIRST_CATEGORIES.map(c => c.id), ...FIRST_AREAS.map(a => a.id)]);
const qid = (i: Issue): string => `finding_q_${i.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 68)}`;
const note = (i: Issue, title: string, state: 'dismissed' | 'done'): Op => ({ put: { type: 'finding', id: qid(i), data: { rule: `quality:${i.kind}`, title: `${title}: ${i.text}`.slice(0, 200), calc: i.fix, period: 'Data quality', refs: [i.rec, ...(i.other ? [{ type: i.rec.type, id: i.other }] : [])], state, at: Date.now() } } });
export function Quality() {
  const ready = useTypes([...ALL, 'finding', 'image']); if (!ready) return <Loading />;
  const recs = ALL.flatMap(t => store.all(t) as AnyRec[]), byId = new Map(recs.map(r => [r.id, r])), put = new Set(store.all('finding').filter(f => f.data.state === 'dismissed').map(f => f.id));
  const used = new Set([...store.all('document').flatMap(d => d.data.files ?? []), ...store.all('item').flatMap(d => d.data.files ?? []), ...store.all('tripItem').flatMap(d => d.data.files ?? []), ...store.all('trip').flatMap(d => d.data.imageId ?? []), ...store.all('board').flatMap(b => Object.values(b.data.items ?? {}).flatMap(i => i.imageId ?? [])), ...Object.values(settings().prefs?.habitPics ?? {}).flatMap(p => p.image ?? [])]), loose = store.all('image').filter(i => !used.has(i.id));
  const list = check([...recs, ...store.all('image') as AnyRec[]] as unknown as QRec[], today.value, BUILT).filter(i => !put.has(qid(i))), kinds = Object.keys(ISSUES).filter(k => list.some(i => i.kind === k)), done = store.all('finding').filter(f => f.data.rule.startsWith('quality:')).sort((a, b) => b.data.at - a.data.at), name = (i: Issue): string => { const r = byId.get(i.rec.id); return r ? titleOf(r) : 'Record'; };
  return <Page at="insights/quality" main={list.length + loose.length ? `${plural(list.length + loose.length, 'thing')} to look at.` : 'Everything fits together.'} second={`${plural(recs.length, 'record')} checked.`}><div class="stack">
    <div class="cols even">{kinds.map(k => <Card key={k} title={ISSUES[k]} aside={String(list.filter(i => i.kind === k).length)}><div class="stack">{list.filter(i => i.kind === k).slice(0, 25).map(i => { const r = byId.get(i.rec.id), o = i.other ? byId.get(i.other) : undefined; return <div class="stack-s" key={i.id}><Item icon={KINDS[i.rec.type].icon} href={r ? hrefOf(r) ?? undefined : undefined} title={name(i)} detail={`${KINDS[i.rec.type].name} · ${i.text}`} />{o && <Item icon={KINDS[o.type].icon} href={hrefOf(o) ?? undefined} title={titleOf(o)} detail={`The other one, from ${dateYear(localDay(new Date(o.createdAt)))}`} />}<p class="small muted">{i.fix}</p>
      <div class="actions">{i.can && <Button small onClick={() => void save(store.commit([{ edit: i.rec.id, change: ((d: Record<string, unknown>) => { const { [i.can!.drop]: _x, ...rest } = d; return rest; }) as never }, note(i, name(i), 'done')]), 'The link was taken away.')}>Take the link away</Button>}<Button small onClick={() => void save(store.commit([note(i, name(i), 'dismissed')]), 'It stays as it is.')}>It's fine<span class="vh">: {name(i)}</span></Button></div></div>; })}</div></Card>)}
      {loose.length > 0 && <Card title="Copies nothing uses" aside={String(loose.length)}><p>Pictures and PDFs that no record shows any more. They take room in your free database.</p><div class="actions foot"><Button small kind="danger" onClick={() => void save(store.commit(loose.slice(0, 100).map((i): Op => ({ bin: i.id }))), 'Moved to the bin.')}>Move them to the bin</Button></div></Card>}</div>
    {!list.length && !loose.length && <Empty>No doubles, no broken links, no dates that don't fit.</Empty>}
    {done.length > 0 && <Card title="Decided before"><div class="rows">{done.slice(0, 30).map(f => <Item key={f.id} title={f.data.title} detail={`${f.data.state === 'done' ? 'Corrected' : 'Left as it is'} on ${dateYear(localDay(new Date(f.data.at)))}`}>{f.data.state === 'dismissed' && <Button small onClick={() => void save(store.remove(f.id), 'It is checked again.')}>Check again</Button>}</Item>)}</div></Card>}
    <Remind>Nothing is changed by itself. Every correction can be undone.</Remind></div></Page>;
}
