// The everyday balance until the next income (ADD-04).
import { useState } from 'preact/hooks';
import { Button, Card, Empty, Item, Remind, Segmented } from '../../design/ui';
import { ChartCard, LineChart } from '../../design/charts';
import { today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, addMonths, monthDay } from '../../rules/dates';
import { dateMid, dateMonth, dateShort, plural, rupees } from '../../rules/format';
import { unpaidBills, unpaidLoans } from '../../rules/book';
import { forecast, usualPerDay, type Due } from '../../rules/forecast';
import { accountName, accounts, balanceNow, book, history, isEveryday, view } from './service';
import { openIncomePlan } from './forms';
import { Page } from './index';

/** What is owed on each card, on its next payment day. */
export function cardDues(until: string): (Due & { id: string })[] {
  const t = today.value, bal = balanceNow(); return accounts().filter(a => a.data.type === 'card' && a.data.dueDay && (bal[a.id] ?? 0) < 0).map(a => { const d = monthDay(+t.slice(0, 4), +t.slice(5, 7), a.data.dueDay!); return { id: a.id, day: d >= t ? d : addMonths(d, 1, a.data.dueDay), amount: -bal[a.id]!, name: `${accountName(a.id)}, all dues` }; }).filter(d => d.day <= until);
}
export function ForecastPage() {
  const t = today.value, v = view(), b = book(), bal = balanceNow(), on = accounts().filter(a => isEveryday(a.id)), ids = new Set(on.map(a => a.id)), until = v.next && v.next > t ? addDays(v.next, -1) : addDays(t, 30), usual = usualPerDay(history(), t, ids), [spend, setSpend] = useState<'no' | 'usual'>('no');
  if (!on.length) return <Page at="money/forecast" main="Nothing to look ahead with."><Empty action={<a class="btn main" href={href('money/accounts')}>Add an account</a>}>Add an everyday account and its balance first.</Empty></Page>;
  const cards = accounts().filter(a => a.data.type === 'card' && (bal[a.id] ?? 0) < 0), noDay = cards.filter(a => !a.data.dueDay);
  const dues: Due[] = [...[...unpaidBills(b, until), ...unpaidLoans(b, until)].filter(d => d.account === null || ids.has(d.account)).map(d => ({ day: d.due, amount: d.amount, name: d.name })), ...cardDues(until)].sort((x, y) => x.day.localeCompare(y.day)), start = on.reduce((s, a) => s + (bal[a.id] ?? 0), 0), per = spend === 'usual' && usual ? usual.perDay : 0, f = forecast(start, t, until, dues, per), end = f.steps[f.steps.length - 1]!, below = f.steps.find(s => s.balance < 0);
  return <Page at="money/forecast" main={below ? `Below zero from ${dateMonth(below.day)}.` : `${rupees(end.balance)} left on ${dateMonth(until)}.`} second={per ? 'With your usual spending.' : 'After payments only.'}><div class="cols two"><div class="stack">
    <Card><Segmented label="Count" value={spend} onValue={setSpend} options={[['no', 'Payments only'], ['usual', 'With usual spending']]} />{spend === 'usual' && <p class="small muted gap">{usual ? `${rupees(usual.perDay)} a day: your average from the last ${plural(usual.days, 'day')}, without bills.` : 'There is less than a week of spending to work out an average, so it is not counted.'}</p>}</Card>
    <ChartCard question={v.next && v.next > t ? 'What will be left before the next income?' : 'What will be left in the next 30 days?'} head={['Day', 'Balance', 'Payments']} rows={f.steps.map(s => [dateMid(s.day), rupees(s.balance), s.due.map(d => `${d.name} ${rupees(d.amount)}`).join(', ') || '–'])} answer={`Lowest on ${dateMonth(f.low.day)}: ${rupees(f.low.balance)}.`}><LineChart expectedFrom={0} what="Everyday balance" points={f.steps.map(s => ({ key: s.day, label: dateMid(s.day), short: dateShort(s.day), value: s.balance }))} fmt={rupees} axis={n => (Math.abs(n) >= 1e5 ? `${Math.round(n / 1e5)}k` : rupees(n))} /></ChartCard></div>
    <div class="stack"><Card title="Payments until then" aside={dues.length ? rupees(dues.reduce((s, d) => s + d.amount, 0)) : undefined}>{dues.length ? <div class="rows">{dues.map((d, i) => <Item key={i} title={d.name} detail={d.day < t ? `Was due ${dateMonth(d.day)}, counted today` : dateMid(d.day)} value={rupees(d.amount)} />)}</div> : <Empty>Nothing is due.</Empty>}{noDay.length > 0 && <p class="small muted">Not counted: {noDay.map(a => accountName(a.id)).join(', ')}. The payment due day is missing.</p>}</Card><Card title="Starts from" aside={rupees(start)}><div class="rows">{on.map(a => <Item key={a.id} href={href(`money/accounts/${a.id}`)} title={a.data.name} value={rupees(bal[a.id] ?? 0)} />)}</div></Card>{!v.next && <Card title="Income date"><p class="small">Without it this shows the next 30 days.</p><Button small onClick={() => openIncomePlan()}>Add income date</Button></Card>}<Remind>A guide from what you have logged, not financial advice. Money set aside for goals is still in this balance.</Remind></div></div></Page>;
}
