// Morning planning: leftovers, today, up to five priorities (FR-DAY-03, FR-DAY-04).
import { useState } from 'preact/hooks';
import { Button, Item, Sheet, toast } from '../../design/ui';
import { store, today } from '../../app/boot';
import { backlog, itemsOn, leftovers, type PlanItem } from '../../rules/plan';
import { count, dateMid, sentence } from '../../rules/format';
import { closeSheet, openSheet } from '../shared/sheets';
import { detail } from './plan-view';
import { drop, move, planData, setPlanned, setTop, topKeys } from './service';
import { openEditor } from './editor';

export function LeftoverRows({ list }: { list: PlanItem[] }) {
  return <ul class="stack">{list.map(i => <li key={i.id + (i.occ ?? '')} class="leftover"><div><span class="strong">{i.title}</span><small class="muted">From {dateMid(i.day!)}{i.kind === 'series' ? ', repeats' : ''}</small></div><div class="actions"><Button small kind="main" onClick={() => void move(i, { day: today.value })} aria-label={`${i.title}: today`}>Today</Button><Button small onClick={() => void move(i, { day: null })} aria-label={`${i.title}: later`}>Later</Button><Button small onClick={() => void drop(i)} aria-label={`${i.title}: drop`}>Drop</Button></div></li>)}</ul>;
}
/** Is there anything to plan? Offered once a day, on the first opening. */
export const worthPlanning = (day: string): boolean => { const p = planData(); return leftovers(day, p).length > 0 || itemsOn(day, p).length > 0 || backlog(p.tasks).length > 0; };
export const openPlanning = (): void => openSheet(() => <Planning />);
function Planning() {
  const day = today.value, p = planData(), left = leftovers(day, p), [step, setStep] = useState(left.length ? 0 : 1), items = itemsOn(day, p), open = items.filter(i => i.kind !== 'appointment' && !i.done), later = backlog(p.tasks), top = topKeys(day).filter(k => open.some(i => i.id === k));
  const finish = (): void => { closeSheet(); void setPlanned(day); }, titles = ['What was left', 'Today', 'Up to five that matter most'];
  const flip = (id: string): void => { const on = top.includes(id); if (!on && top.length >= 5) { toast('You already have five. Take one away first.'); return; } void store.commit([setTop(day, on ? [] : [id], on ? [id] : [])]); };
  return <Sheet wide title="Plan the day" onClose={finish} footer={<><Button onClick={finish}>Skip</Button>{step > 0 && <Button onClick={() => setStep(step - 1)}>Back</Button>}<Button kind="main" onClick={() => (step < 2 ? setStep(step + 1) : finish())}>{step < 2 ? 'Next' : 'Start the day'}</Button></>}>
    <p class="small muted">Step {step + 1} of 3</p><h3>{titles[step]}</h3>
    {step === 0 && (left.length ? <LeftoverRows list={left} /> : <p class="muted">Nothing is left over.</p>)}
    {step === 1 && <>{items.length ? <div class="rows">{items.map(i => <Item key={i.id + (i.occ ?? '')} icon={i.kind === 'appointment' ? 'calendar' : 'circle-check'} title={i.title} detail={[i.time, detail(i), i.done ? 'Done' : ''].filter(Boolean).join(' · ') || undefined} />)}</div> : <p class="muted">Nothing is planned for today yet.</p>}
      <div class="actions"><Button small icon="plus" onClick={() => { closeSheet(); openEditor(null, { date: day }); }}>Add a task</Button></div>{later.length > 0 && <><h3>Add from the backlog</h3><div class="rows">{later.slice(0, 12).map(i => <Item key={i.id} title={i.title} detail={detail(i) || undefined}><Button small aria-label={`Add ${i.title} to today`} onClick={() => void move(i, { day })}>Add</Button></Item>)}</div></>}</>}
    {step === 2 && (open.length ? <><p class="muted">{sentence(count(top.length))} of five chosen.</p><div class="chips" role="group" aria-label="Priorities">{open.map(i => <button type="button" class="chip" key={i.id + (i.occ ?? '')} aria-pressed={top.includes(i.id)} onClick={() => flip(i.id)}>{i.title}</button>)}</div></> : <p class="muted">There are no tasks to choose from.</p>)}</Sheet>;
}
