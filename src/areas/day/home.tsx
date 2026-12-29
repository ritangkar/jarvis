// The page of a single day: its strip, plan, habits, water, meals and check-in.
import { Button, Card, Headline, Loading } from '../../design/ui';
import { DayStrip } from '../../design/strip';
import { dayMarks, firstLook } from './evening';
import type { Mark } from '../../rules/strip';
import { itemsOn } from '../../rules/plan';
import { openEditor } from './editor';
import { openEntry } from '../money/forms';
import { nowMs, today } from '../../app/boot';
import { go, href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { addDays, FIRST_DAY, isDate, localTime, minutes } from '../../rules/dates';
import { dateLong, litres } from '../../rules/format';
import { useTypes } from '../shared/data';
import { dayOf } from '../shared/day';
import { HabitsCard } from '../habits/index';
import { DayPlan } from './plan-view';
import { Extras } from './extras';
import { planData, PLAN_TYPES, waterOn } from './service';
import { addWater } from './quick';
import { sayTotal } from '../../rules/body';
import { kcalOn } from '../body/service';
import { MedsCard } from '../body/medical';
import { hasCheckin, openCheckin, sayCheckin } from '../body/checkin';

/** In the evening, or in the morning for sleep; afterwards what was said. */
export function CheckinCard({ day, always }: { day: string; always?: boolean }) {
  const d = dayOf(day), h = +localTime(new Date(nowMs.value)).slice(0, 2), show = always || hasCheckin(d) || h >= 17 || (h >= 4 && h < 12); if (!show) return null; const said = sayCheckin(d);
  return <Card title="Check-in"><p class={said ? '' : 'muted'}>{said ? `${said.charAt(0).toUpperCase()}${said.slice(1)}.` : h < 12 && !always ? 'How did you sleep?' : 'Sleep, mood, energy and weight, all optional.'}</p><div class="actions foot"><Button small onClick={() => openCheckin(day)}>{said ? 'Change' : 'Check in'}</Button></div></Card>;
}
/** A press on the strip opens what is there. Glasses of water have nothing to open. */
function openMark(m: Mark, day: string): void {
  if (m.kind === 'pay' && m.id) { openEntry(m.id); return; } if (m.kind === 'eat') { go(`body/food/${day}`); return; } if (m.kind === 'bill') { go('money/bills'); return; }
  if (m.kind === 'plan') { const i = itemsOn(day, planData()).find(x => x.id === m.id && x.occ === m.occ); if (i) openEditor(i); }
}
/** Any day, for looking back and correcting (FR-SYS-17). */
export function DayPage({ parts }: { parts: string[] }) {
  const ready = useTypes(PLAN_TYPES), t = today.value, d = isDate(parts[0]) ? parts[0] : t; if (!ready) return <Loading />;
  const can = d <= t && (d >= FIRST_DAY || d === t), w = waterOn(d);
  return <><Headline date={d === t ? 'Today' : d > t ? 'Coming up' : 'Looking back'} main={`${dateLong(d)}.`} actions={<HeadActions />} /><DayStrip list={dayMarks(d)} fresh={d === t && firstLook(d)} onOpen={m => openMark(m, d)} now={d === t ? minutes(localTime(new Date(nowMs.value))) : null} /><div class="rowx wrap"><a class="btn small" href={href(`day/${addDays(d, -1)}`)}>Day before</a>{d !== t && <a class="btn small" href={href(`day/${t}`)}>Today</a>}<a class="btn small" href={href(`day/${addDays(d, 1)}`)}>Day after</a></div>
    <div class="g2 gap"><div class="stack"><DayPlan day={d} title="Plan" /><Extras day={d} /></div>{can ? <div class="stack"><HabitsCard day={d} /><Card title="Water" aside={w === null ? undefined : litres(w)}>{w === null && <p class="muted">No water logged.</p>}<WaterRow day={d} /></Card><Card title="Meals" aside={kcalOn(d) ? sayTotal(kcalOn(d)!, 'kcal') : undefined}><a class="btn small" href={href(`body/food/${d}`)}>Open the food day</a></Card><MedsCard day={d} /><CheckinCard day={d} always /></div> : <Card title="Logging">{d > t ? "You can't log for a day that hasn't come yet." : 'Records start on 1 January 2027.'}</Card>}</div></>;
}
const WaterRow = ({ day }: { day: string }) => <Button small icon="droplet" onClick={() => void addWater(day)}>Add a glass</Button>;
