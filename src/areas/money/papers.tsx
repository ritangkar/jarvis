import { AddHere } from '../shared/parts';
// Tax papers and things of value (V3-5.5, V3-5.6). Kept as given: no tax is worked out, and no value is looked up.
import { useState } from 'preact/hooks';
import { Card, Empty, Item, Loading, Remind, Segmented, Select } from '../../design/ui';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateYear, plural, rupees } from '../../rules/format';
import { useTypes } from '../shared/data';
import { DocRow, fyOf, openDocument, TAX_TYPES, years } from '../profile/vault';
import { openItem } from '../household/things';
import { Page } from './index';

export function TaxPapers() {
  const ready = useTypes(['document', 'settings']), [fy, setFy] = useState(fyOf(today.value)); if (!ready) return <Loading />;
  const all = store.all('document').filter(d => d.data.kind === 'tax' && !d.data.archived), l = all.filter(d => !fy || d.data.fy === fy).sort((a, b) => (b.data.issued ?? '').localeCompare(a.data.issued ?? '') || a.data.name.localeCompare(b.data.name)), known = TAX_TYPES.filter(t => l.some(d => d.data.name.toLowerCase().includes(t.toLowerCase())));
  return <Page at="money/tax" main={`${plural(l.length, 'tax paper')}${fy ? ` for ${fy}` : ''}.`} second={!fy ? 'All years.' : undefined}><div class="cols two"><div class="stack"><div class="rowx wrap"><AddHere items={[{ label: 'Add a tax paper', run: () => openDocument(undefined, { kind: 'tax', ...(fy ? { fy } : {}) }) }]} empty={!l.length} /></div><Card title={fy ? `Year ${fy}` : 'All years'} aside={String(l.length)}>{l.length ? <div class="rows">{l.map(d => <DocRow key={d.id} d={d} />)}</div> : <Empty>Salary slips, Form 16, returns, receipts and proofs, kept by financial year.</Empty>}</Card></div>
    <div class="stack"><Card title="Year"><Select label="Financial year" none="All years" value={fy} onValue={setFy} options={years()} /></Card>{fy && <Card title="Often needed"><ul class="stack-s small">{TAX_TYPES.map(t => <li key={t}>{known.includes(t) ? '✓ ' : '– '}{t}</li>)}</ul><p class="small muted gap">A list of names to look for. Which ones you need depends on you.</p></Card>}<Remind>Jarvis keeps papers. It does not work out tax and gives no tax advice.</Remind></div></div></Page>;
}
const KINDS: [string, string][] = [['', 'All'], ['property', 'Property'], ['vehicle', 'Vehicles'], ['electronics', 'Electronics'], ['appliance', 'Appliances'], ['furniture', 'Furniture'], ['valuable', 'Valuables']];
export function Valuables() {
  const ready = useTypes(['item', 'document', 'settings']), [kind, setKind] = useState(''); if (!ready) return <Loading />;
  const all = store.all('item').filter(i => i.data.big && !i.data.archived), l = all.filter(i => !kind || i.data.kind === kind).sort((a, b) => (b.data.estimate ?? b.data.price ?? 0) - (a.data.estimate ?? a.data.price ?? 0)), sum = l.reduce((s, i) => s + (i.data.estimate ?? 0), 0), none = l.filter(i => i.data.estimate === undefined).length;
  return <Page at="money/things" main={sum ? `About ${rupees(sum)}, by your own estimates.` : l.length ? `${plural(l.length, 'thing')} of value.` : 'Nothing of value listed yet.'} second={none && sum ? `${plural(none, 'has', 'have')} no estimate.` : undefined}><div class="stack"><div class="rowx wrap"><AddHere items={[{ label: 'Add something of value', run: () => openItem(undefined, { big: true, kind: kind || 'property' }) }]} empty={!all.length} /></div>{all.length > 1 && <div class="filters wide-f"><Segmented label="Kind" value={kind} onValue={setKind} options={KINDS.filter(([k]) => !k || all.some(i => i.data.kind === k))} /></div>}
    <Card>{l.length ? <div class="rows">{l.map(i => <Item key={i.id} href={href(`household/things/${i.id}`)} icon="package" title={i.data.name} detail={[i.data.owner, i.data.price ? `bought for ${rupees(i.data.price)}${i.data.bought ? ` on ${dateYear(i.data.bought)}` : ''}` : '', i.data.estimateOn ? `estimated ${dateYear(i.data.estimateOn)}` : ''].filter(Boolean).join(', ')} value={i.data.estimate !== undefined ? rupees(i.data.estimate) : 'No estimate'} />)}</div> : <Empty>A home, a car, a camera: price, warranty, insurance and papers in one place.</Empty>}</Card><Remind>These are your own estimates, not market values. They are not part of your net worth. To count one there, add it as an investment under <a href={href('money/worth')}>Net worth</a>.</Remind></div></Page>;
}
