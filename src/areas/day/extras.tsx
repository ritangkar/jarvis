// Things from other areas that belong to a day: bills, important dates and follow-ups. Each has its own shape and words.
import { Card, Item } from '../../design/ui';
import type { IconName } from '../../design/icon';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays } from '../../rules/dates';
import { plural, rupees } from '../../rules/format';
import { nextYearly } from '../../rules/mind';
import { unpaidBills, unpaidLoans } from '../../rules/book';
import { book } from '../money/service';

export interface Extra { key: string; day: string; kind: string; shape: 'di' | 'tr' | 'st'; icon: IconName; title: string; detail: string; href: string }
/** Everything between two days, worked out once per screen. */
export function extrasBetween(from: string, to: string): Extra[] {
  const b = book(), far = to > addDays(today.value, 400) ? addDays(today.value, 400) : to;
  const out: Extra[] = [...unpaidBills(b, far), ...unpaidLoans(b, far)].filter(d => d.due >= from).map(d => ({ key: d.id + d.due, day: d.due, kind: d.kind === 'loan' ? 'Loan payment' : 'Bill', shape: 'di' as const, icon: 'receipt-indian-rupee' as IconName, title: d.name, detail: `${d.kind === 'loan' ? 'Loan payment' : 'Bill'} · ${rupees(d.amount)}`, href: href(d.kind === 'loan' ? `money/debts/${d.id}` : `money/bills/${d.id}`) }));
  for (const d of store.all('importantDate')) for (let on = nextYearly(d.data.monthDay, from); on <= to; on = nextYearly(d.data.monthDay, addDays(on, 1))) { const y = d.data.year ? +on.slice(0, 4) - d.data.year : 0; out.push({ key: d.id + on, day: on, kind: 'Important date', shape: 'tr', icon: d.data.kind === 'birthday' ? 'cake' : 'gift', title: d.data.name, detail: [d.data.kind === 'birthday' ? 'Birthday' : 'Important date', y > 0 ? (d.data.kind === 'birthday' ? `turns ${y}` : plural(y, 'year')) : ''].filter(Boolean).join(' · '), href: href('profile/dates') }); }
  for (const v of store.all('visit')) { const f = v.data.followUp, a = store.find('appointment', v.data.appointmentId); if (f && f >= from && f <= to && !(a && a.deletedAt === null)) out.push({ key: v.id + f, day: f, kind: 'Follow-up', shape: 'st', icon: 'stethoscope', title: v.data.doctor || v.data.reason, detail: 'Follow-up visit', href: href('body/medical/visits') }); }
  return out.sort((x, y) => x.day.localeCompare(y.day));
}
export const ExtraRows = ({ list }: { list: Extra[] }) => <div class="rows">{list.map(x => <Item key={x.key} href={x.href} icon={x.icon} title={x.title} detail={x.detail} />)}</div>;
export function Extras({ day }: { day: string }) { const l = extrasBetween(day, day); return l.length ? <Card title="Also on this day"><ExtraRows list={l} /></Card> : null; }
