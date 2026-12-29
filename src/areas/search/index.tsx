import { Icon } from '../../design/icon';
import { placeOf } from '../../app/map';
// Search over everything on this device, and the box for "What can Jarvis do?" (FR-SYS-16, FR-HOF-01). What is typed never enters an address.
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Banner, Card, DateField, Empty, Item, Loading, Select, NavRow } from '../../design/ui';
import type { AnyRec } from '../../data/db';
import { TYPES, type RecType } from '../../data/schema.gen';
import { store, today } from '../../app/boot';
import { href, back } from '../../app/router';
import { localDay } from '../../rules/dates';
import { dateYear, plural } from '../../rules/format';
import { RecordIndex, type Doc } from '../../search/records';
import { useTypes } from '../shared/data';
import { hrefOf, KINDS, titleOf } from '../shared/names';
import { categoryName } from '../money/service';
import { findCaps, NoMatch, Status, wontDo } from '../handoff/capabilities';
import { standingOf, useCaps } from '../handoff/caps';
import { More } from '../shared/form';

const LEAVE = new Set<RecType>(['image', 'settings', 'backupLog', 'allocation', 'valuation', 'balanceCheck', 'capability', 'foodTarget', 'finding', 'rule', 'scenario']), ALL = (Object.keys(TYPES) as RecType[]).filter(t => !LEAVE.has(t)), index = new RecordIndex();
/** What was asked last. Kept in memory only. */
export const words = signal('');
/** The last things looked for, on this device only. */
const found = signal<string[]>([]);
const keepFound = (l: string[]): void => { found.value = l; void store.setKv('found', l); };
const remember = (q: string): void => { const t = q.trim(); if (t.length > 2) keepFound([t, ...found.value.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 8)); };
/** The piece of the text around the first word that was found. */
function piece(h: Doc, q: string): string { const w = q.replace(/"/g, '').trim().split(/\s+/)[0]?.toLowerCase() ?? '', at = w ? h.text.toLowerCase().indexOf(w) : -1; if (at < 0 || h.text.slice(0, 200).trim() === h.title) return ''; const a = Math.max(0, at - 30); return `${a ? '…' : ''}${h.text.slice(a, at + 70).replace(/\s+/g, ' ').trim()}${h.text.length > at + 70 ? '…' : ''}`; }
const SKIP = /(^|\.)(id|kind|status|url|b64|foodId|exerciseId|unit|meal|confidence|contentHash|prompt|figures|vars|slot|source|icon|color|colour|cadence|freq|part|state|type)$/i;
/** Every written word of a record; keys, codes and figures stay out. */
function textOf(v: unknown, key = ''): string { if (typeof v === 'string') return SKIP.test(key) || /^\d{4}-\d\d-\d\d$/.test(v) || /_[a-z0-9]{8,}$/.test(v) ? '' : v; if (Array.isArray(v)) return v.map(x => textOf(x, key)).filter(Boolean).join(' '); if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => (SKIP.test(k) || /Id$/.test(k) ? '' : textOf(x, k))).filter(Boolean).join(' '); return ''; }
export function docOf(r: AnyRec): Doc | null {
  const d = r.data as unknown as Record<string, unknown>, title = titleOf(r); let text = textOf(d); if (r.type === 'txn') text += ` ${categoryName(r.data.category)} ${r.data.amount / 100}`; if ((r.type === 'day' || r.type === 'mealDay') && !text.trim()) return null;
  return { id: r.id, type: r.type, area: r.type === 'note' && r.data.kind !== 'note' ? 'Work' : TYPES[r.type].area, title, text, tags: [...((d.tags as string[] | undefined) ?? []), ...((d.skills as string[] | undefined) ?? [])].map(t => t.toLowerCase()), date: r.day ?? (typeof d.date === 'string' ? d.date : localDay(new Date(r.createdAt))), stamp: `${r.opId}${r.editedAt}` };
}
const OFTEN = ['calendar', 'money/list', 'body/food', 'mind/notes', 'profile/documents'];
export function Search() {
  const ready = useTypes(ALL), caps = useCaps(), [area, setArea] = useState(''), [tag, setTag] = useState(''), [from, setFrom] = useState<string | null>(null), [to, setTo] = useState<string | null>(null), [more, setMore] = useState<Record<string, boolean>>({}), box = useRef<HTMLDivElement>(null), q = words.value; useEffect(() => { void store.kv<string[]>('found').then(l => { found.value = l ?? []; }); }, []); useEffect(() => { if (ready) box.current?.querySelector('input')?.focus(); }, [ready]);
  if (!ready) return <Loading />; const recs = new Map<string, AnyRec>(); for (const t of ALL) for (const r of store.all(t) as AnyRec[]) recs.set(r.id, r); index.update([...recs.values()].flatMap(r => docOf(r) ?? []));
  const hits = index.find({ words: q, area: area || undefined, tag: tag || undefined, from: from ?? undefined, to: to ?? undefined }), asked = Boolean(q.trim() || tag || from || to), wide = area ? index.find({ words: q, tag: tag || undefined, from: from ?? undefined, to: to ?? undefined }) : hits, groups = [...new Set(hits.map(h => h.area))], tags = index.tags(), can = q.trim() && !area && !tag ? findCaps(caps, q).slice(0, 4) : [];
  return <><h1 class="vh" tabIndex={-1}>Search {asked ? (hits.length ? `${plural(hits.length, 'match', 'matches')}.` : 'Nothing found.') : ''}</h1><div class="stack"><div class="searchbar" ref={box}><button type="button" class="ib" aria-label="Back" title="Back" onClick={() => back()}><Icon name="arrow-left" /></button><input class="in" type="search" aria-label="Search Jarvis" placeholder="Search Jarvis" value={q} enterKeyHint="search" autocomplete="off" onInput={e => { words.value = e.currentTarget.value; }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); back(); } }} /></div>{asked && <p class="small muted" role="status">{hits.length ? `${plural(hits.length, 'match', 'matches')}.` : 'Nothing found.'}</p>}
    {(asked || area) && <div class="chips" role="group" aria-label="Area">{['', ...new Set(wide.map(h => h.area))].map(a => <button type="button" class="chip" aria-pressed={area === a} onClick={() => setArea(a)}>{a || 'All areas'}{a ? ` (${wide.filter(h => h.area === a).length})` : ''}</button>)}</div>}
    {(asked || area) && <More label="Filter by date or tag"><div class="g2"><DateField label="From" clearable today={today.value} value={from} onValue={setFrom} /><DateField label="To" clearable today={today.value} value={to} onValue={setTo} /></div>{tags.length > 0 && <Select label="Tag" none="Any" value={tag} onValue={setTag} options={tags.map(t => [t, `#${t}`])} />}</More>}
    <div class="cols even">{groups.map(g => { const l = hits.filter(h => h.area === g), show = more[g] ? l.slice(0, 200) : l.slice(0, 8); return <Card key={g} title={g} aside={String(l.length)}><div class="rows" onClickCapture={() => remember(q)}>{show.map(h => { const r = recs.get(h.id)!; return <Item key={h.id} href={hrefOf(r) ?? undefined} icon={KINDS[r.type].icon} title={h.title} detail={`${KINDS[r.type].name} · ${dateYear(h.date)}${piece(h, q) ? ` · ${piece(h, q)}` : ''}${h.tags.length ? ` · ${h.tags.map(t => `#${t}`).join(' ')}` : ''}`} />; })}</div>{l.length > show.length && <button type="button" class="link" onClick={() => setMore({ ...more, [g]: true })}>Show all {l.length}<span class="vh"> in {g}</span></button>}</Card>; })}</div>
    {can.length > 0 && <Card title="What Jarvis can do"><div class="rows">{can.map(c => <Item key={c.id} href={href(c.where)} title={c.name} detail={c.description}><Status s={standingOf(c).status} /></Item>)}</div><a class="link" href={href('capabilities')}>All capabilities</a></Card>}
    {q.trim() && ((!hits.length && !can.length) || wontDo(q)) && <NoMatch q={q} />}{asked && !hits.length && !q.trim() && <Empty>No record matches these filters.</Empty>}{!asked && <><Banner name="search" tall={false} />{found.value.length > 0 && <Card title="Recent" aside={<button type="button" class="link" onClick={() => keepFound([])}>Clear</button>}><div class="chips">{found.value.map(x => <button type="button" class="chip" key={x} onClick={() => { words.value = x; }}>{x}</button>)}</div></Card>}<Card title="Go to">{OFTEN.map(p => { const at = placeOf(p)!; return <NavRow key={p} href={href(p)} icon={at.group.icon} name={at.page[1]} />; })}</Card><More label="Search tips"><ul class="stack-s small"><li>Titles, notes, tags, journal, meals and entries on this device are searched, also without internet.</li><li>Put words in "quotes" to find exactly them, side by side.</li><li>A tag starts with #, for example #walk.</li><li>You can also ask what Jarvis can do, for example "track sleep".</li></ul></More></>}</div></>;
}
