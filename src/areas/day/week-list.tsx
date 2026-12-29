// The week as seven lists, on a laptop (5.3, 6): tick, open, add, and drag a card to another day.
import { useState } from 'preact/hooks';
import { IconButton, Sheet } from '../../design/ui';
import { Icon } from '../../design/icon';
import { today } from '../../app/boot';
import { href } from '../../app/router';
import { clockFull, dateLong, dateMid, dayShort, plural, sentence } from '../../rules/format';
import { itemsOn, type PlanItem } from '../../rules/plan';
import type { DueItem } from '../../rules/book';
import { closeSheet, openSheet } from '../shared/sheets';
import { BillGroups } from '../money/due';
import { openEditor, openMove } from './editor';
import { dragging, dragProps, takeDragged } from './timeline';
import { move, planData, toggle } from './service';

export function WeekList({ days, dues }: { days: string[]; dues: (from: string, to: string) => DueItem[] }) {
  const p = planData(), t = today.value, [over, setOver] = useState('');
  const drop = (e: DragEvent, day: string): void => { e.preventDefault(); setOver(''); const i = takeDragged(); if (i && i.day !== day) void move(i, { day }); };
  return <div class="weekbox"><div class="card weeklist">{days.map(d => { const l = itemsOn(d, p), due = dues(d, d); return <section key={d} aria-label={dateLong(d)} class={`${d === t ? 'is-today' : ''} ${over === d ? 'over' : ''}`} onDragOver={e => { if (dragging()) { e.preventDefault(); if (over !== d) setOver(d); } }} onDragLeave={e => { if (!(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) setOver(''); }} onDrop={e => drop(e, d)}>
    <h2><a href={href('calendar', { v: 'day', d })}><span aria-hidden="true">{dayShort(d)}</span><b aria-hidden="true">{+d.slice(8)}</b><span class="vh">Open {dateLong(d)}</span></a></h2><div class="wnote">{d === t && <span>Today</span>}{due.length > 0 && <button type="button" onClick={() => openBills(d, due)}>{plural(due.length, due.every(x => x.kind === 'loan') ? 'payment' : 'bill')} due</button>}</div>
    {l.map(i => <Card key={i.id + (i.occ ?? '')} i={i} day={d} />)}<button type="button" class="wadd" aria-label={`Add to ${dateMid(d)}`} title="Add" onClick={() => openEditor(null, { date: d })}><Icon name="plus" /></button></section>; })}</div></div>;
}
function Card({ i, day }: { i: PlanItem; day: string }) {
  const when = i.time ? clockFull(i.time) : i.part ? sentence(i.part) : 'Any time', appt = i.kind === 'appointment';
  return <div class={`wcard ${i.done ? 'done' : ''}`} {...dragProps(i)}>{appt ? <span class="wtick"><Icon name="calendar" /></span> : <button type="button" role="checkbox" class="wtick" aria-checked={i.done} aria-label={i.title} onClick={() => void toggle(i)}><span class="box"><Icon name="check" /></span></button>}
    <button type="button" class="wopen" onClick={() => openEditor(i)}><span>{i.title}</span><small>{when}</small><span class="vh">{appt ? ', appointment' : i.done ? ', done' : ''}. Open</span></button><IconButton label={`Move ${i.title}`} icon="ellipsis" onClick={() => openMove(i, day)} /></div>;
}
const openBills = (d: string, list: DueItem[]): void => openSheet(() => <Sheet title={`Due ${dateMid(d)}`} onClose={closeSheet}><BillGroups list={list} first={50} foot={<a class="link" href={href('money/bills')}>All bills</a>} /></Sheet>);
