// "Not needed this time": an old due date is passed over without an expense.
import type { DueItem } from '../../rules/book';
import { addDays, addMonths } from '../../rules/dates';
import { dateYear } from '../../rules/format';
import { Button, Sheet } from '../../design/ui';
import { store } from '../../app/boot';
import { closeSheet, openSheet } from '../shared/sheets';
import { save } from '../shared/data';
export const openSkip = (d: DueItem): void => openSheet(() => <Sheet title={`${d.name}: not needed this time?`} onClose={closeSheet} footer={<><Button onClick={closeSheet}>Cancel</Button><Button kind="main" onClick={() => { closeSheet(); void save(store.edit('bill', d.id, b => ({ ...b, rule: b.rule.freq === 'weekly' || b.rule.dayOfMonth ? b.rule : { ...b.rule, dayOfMonth: +b.start.slice(8) }, start: b.rule.freq === 'weekly' ? addDays(d.due, 7) : b.rule.freq === 'monthly' ? addDays(d.due, 1) : addMonths(`${d.due.slice(0, 7)}-01`, b.rule.freq === 'quarterly' ? 3 : 12) })), 'Passed over. No expense was made.'); }}>Pass over it</Button></>}><p>The payment due on {dateYear(d.due)} leaves the list. No expense is made, and later ones stay.</p></Sheet>);
