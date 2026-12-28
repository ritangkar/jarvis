// Things from other areas that belong to a day: bills now, dates and follow-ups later. Each has its own shape and words.
import { Card, Item } from '../../design/ui';
import type { IconName } from '../../design/icon';
import { today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays } from '../../rules/dates';
import { rupees } from '../../rules/format';
import { unpaidBills, unpaidLoans } from '../../rules/book';
import { book } from '../money/service';

export interface Extra { key: string; day: string; kind: string; shape: 'di' | 'tr' | 'st'; icon: IconName; title: string; detail: string; href: string }
/** Everything between two days, worked out once per screen. */
export function extrasBetween(from: string, to: string): Extra[] {
  const b = book(), far = to > addDays(today.value, 400) ? addDays(today.value, 400) : to;
  return [...unpaidBills(b, far), ...unpaidLoans(b, far)].filter(d => d.due >= from).map(d => ({ key: d.id + d.due, day: d.due, kind: d.kind === 'loan' ? 'Loan payment' : 'Bill', shape: 'di' as const, icon: 'receipt-indian-rupee' as IconName, title: d.name, detail: `${d.kind === 'loan' ? 'Loan payment' : 'Bill'} · ${rupees(d.amount)}`, href: href(d.kind === 'loan' ? `money/debts/${d.id}` : `money/bills/${d.id}`) }));
}
export const ExtraRows = ({ list }: { list: Extra[] }) => <div class="rows">{list.map(x => <Item key={x.key} href={x.href} icon={x.icon} title={x.title} detail={x.detail} />)}</div>;
export function Extras({ day }: { day: string }) { const l = extrasBetween(day, day); return l.length ? <Card title="Also on this day"><ExtraRows list={l} /></Card> : null; }
