// Week, month and year (FR-MND-06 to FR-MND-08). Figures are worked out again until the review is saved.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button, Card, Empty, Err, Item, Loading, Remind, TextField } from '../../design/ui';
import type { Json } from '../../data/shapes';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { addDays, FIRST_DAY, isDate, monthOf } from '../../rules/dates';
import { dateShort, dateYear, duration, monthLong, pct, plain, plural, rupees } from '../../rules/format';
import { daysIn, figuresFor, latestReady, periodBefore, periodEnd, periodStart, tooLittle, type Avg, type Figures, type Period } from '../../rules/review';
import { trySave, useTypes } from '../shared/data';
import type { Look } from '../../rules/lookback';
import { LOOK_TYPES, LookCards, lookNow, YearByYear } from './lookback';
import { letterDue, letterOf } from '../views/letter';
import { reviewInput } from './service';
import { MindPage } from './tabs';

export const reviewId = (p: Period, start: string): string => `review_${p}_${start}`;
const NAMES: Record<Period, string> = { week: 'Week', month: 'Month', year: 'Year' };
export const sayPeriod = (p: Period, start: string): string => (p === 'week' ? `${dateShort(start)} to ${dateYear(periodEnd(p, start))}` : p === 'month' ? monthLong(monthOf(start)) : start.slice(0, 4));
export function Reviews({ parts }: { parts: string[] }) {
  const [p, start] = parts as [Period, string]; if (['week', 'month', 'year'].includes(p) && isDate(start)) return <Review key={p + start} p={p} start={periodStart(p, start)} />;
  const t = today.value, saved = store.all('review').filter(r => r.data.figures || r.data.thoughts).sort((a, b) => b.data.start.localeCompare(a.data.start)), ready = (['week', 'month', 'year'] as Period[]).map(x => [x, latestReady(x, t)] as const).filter(([x, s]) => periodEnd(x, s) >= FIRST_DAY);
  return <MindPage at="mind/reviews" main="Look back." second="Built from your logs."><div class="cols even"><Card title="Ready">{ready.length ? <div class="rows">{ready.map(([x, s]) => <Item key={x} href={href(`mind/reviews/${x}/${s}`)} icon="book-open" title={`${NAMES[x]}: ${sayPeriod(x, s)}`} detail={store.find('review', reviewId(x, s))?.data.figures ? 'Saved' : 'Not looked at yet'} />)}</div> : <Empty>The first week is ready on Monday.</Empty>}</Card><Card title="So far"><div class="rows">{(['week', 'month', 'year'] as Period[]).map(x => <Item key={x} href={href(`mind/reviews/${x}/${periodStart(x, t)}`)} icon="clock" title={`This ${x}`} detail={sayPeriod(x, periodStart(x, t))} />)}</div></Card><Card title="Saved">{saved.length ? <div class="rows">{saved.map(r => <Item key={r.id} href={href(`mind/reviews/${r.data.period}/${r.data.start}`)} title={`${NAMES[r.data.period as Period]}: ${sayPeriod(r.data.period as Period, r.data.start)}`} />)}</div> : <Empty>Saved reviews stay as they were.</Empty>}</Card></div></MindPage>;
}
const than = (now: number, was: number | undefined, say: (n: number) => string): string => (was === undefined ? '' : now === was ? ', the same as before' : `, ${say(Math.abs(now - was))} ${now > was ? 'more' : 'less'} than before`);
function Review(q: { p: Period; start: string }) { return useTypes(LOOK_TYPES) ? <OneReview {...q} /> : <Loading />; }
function OneReview({ p, start }: { p: Period; start: string }) {
  const id = reviewId(p, start), old = store.find('review', id)?.deletedAt === null ? store.find('review', id)!.data : undefined, frozen = old?.figures as Figures | undefined, x = reviewInput(), f = frozen ?? figuresFor(p, start, x), [text, setText] = useState(old?.thoughts ?? ''), [err, setErr] = useState<string | null>(null), before = periodBefore(p, start), past = p !== 'week' && periodEnd(p, before) >= FIRST_DAY ? figuresFor(p, before, x) : null, b = past && !tooLittle(past) ? past : null, over = periodEnd(p, start) < today.value, look = (frozen as (Figures & { more?: Look }) | undefined)?.more ?? lookNow(f.from, f.to);
  const put = async (figures: Figures, said: string): Promise<void> => { const e = await trySave(store.commit([{ put: { type: 'review', id, data: { ...old, period: p, start, figures: { ...figures, more: lookNow(figures.from, figures.to) } as unknown as Json, ...(text.trim() ? { thoughts: text.trim() } : {}) } } }]), said); setErr(e); };
  const row = (n: string, v: ComponentChildren) => <tr><th scope="row">{n}</th><td>{v}</td></tr>, avg = (a: Avg | null, say: (n: number) => string): string => (a ? `${say(a.avg)}, from ${plural(a.days, 'day')}` : 'No entries');
  return <MindPage at="mind/reviews" date={<><a href={href('mind/reviews')}>Reviews</a><span>{sayPeriod(p, start)}</span></>} main={f.tasksDone ? `You finished ${plural(f.tasksDone, 'task')}.` : `${plural(f.loggedDays, 'day')} with entries.`} second={f.partial ? 'So far.' : undefined}>
    {tooLittle(f) && <Remind>Only {plural(f.loggedDays, 'day')} {f.loggedDays === 1 ? 'has' : 'have'} entries, so this is a short one.</Remind>}<p class="small muted">Covers {dateYear(f.from)} to {dateYear(f.to)}, {plural(f.loggedDays, 'day')} with entries out of {daysIn(f)}.{frozen ? ' Saved figures.' : ''}</p>
    <div class="cols even gap"><Card title="Tasks and habits"><table class="data"><tbody>{row('Tasks done', `${f.tasksDone} of ${f.tasksPlanned}${b ? than(f.tasksDone, b.tasksDone, String) : ''}`)}{row('Days with all of them done', f.fullDays)}{f.habits.map(h => row(h.name, `${h.done} of ${h.target}${h.met ? ', met' : ''}`))}</tbody></table></Card>
      <Card title="Money">{f.money ? <table class="data"><tbody>{row('Money in', rupees(f.money.income))}{row('Spending', `${rupees(f.money.spending)}${b?.money ? than(f.money.spending, b.money.spending, rupees) : ''}`)}{row('Of this, bills', rupees(f.money.bills))}{row('Kept', <strong>{rupees(f.money.kept)}</strong>)}{row('Balance check', f.checkedOn ? `Done on ${dateShort(f.checkedOn)}` : 'Not done')}</tbody></table> : <p class="muted">Money is not set up.</p>}{!f.checkedOn && f.money && over && <a class="btn small" href={href('money/check')}>Check balances</a>}</Card>
      <Card title="Body"><table class="data"><tbody>{row('Food logged', plural(f.foodDays, 'day'))}{row('Water logged', plural(f.waterDays, 'day'))}{row('Workouts', `${f.workouts}${b ? than(f.workouts, b.workouts, String) : ''}`)}{row('Sleep', avg(f.sleep, n => duration(Math.round(n))))}{row('Energy', avg(f.energy, n => `${plain(n, 1)} of 5`))}{row('Mood', avg(f.mood, n => `${plain(n, 1)} of 5`))}</tbody></table>{f.records.length > 0 && <ul class="small gap">{f.records.map(r => <li>Record: {r}</li>)}</ul>}</Card>
      <Card title="Goals and work">{f.goals.length + f.achieved.length + f.achievements.length ? <ul class="stack-s">{f.achieved.map(g => <li><strong>Achieved:</strong> {g}</li>)}{f.goals.map(g => <li>{g.title}: {pct(g.from)} to {pct(g.to)}</li>)}{f.achievements.map(a => <li>Achievement: {a}</li>)}</ul> : <p class="muted">Nothing moved here.</p>}</Card>
      <LookCards l={look} />{p === 'year' && b && <YearByYear now={f} was={b} a={look} b={lookNow(b.from, b.to)} />}
      {p === 'week' && (letterOf(start) || letterDue(today.value) === start) && <Card title="Letter">{letterOf(start) ? <><p class="clamp">{letterOf(start)!.lines.filter(l => l.slot === 'win' || l.slot === 'fact1').map(l => l.text).join(' ')}</p><a class="link" href={href(`views/letter/${start}`)}>Read the letter</a></> : <a class="btn small" href={href(`views/letter/${start}`)}>Read the letter</a>}</Card>}
      <Card title="Your thoughts"><div class="stack"><TextField label={`What do you want to remember about this ${p}?`} area value={text} onValue={setText} />{err && <Err>{err}</Err>}<div class="actions"><Button kind="main" wide onClick={() => void put(f, 'Review saved.')}>{old ? 'Save' : 'Save the review'}</Button>{frozen && <Button onClick={() => void put(figuresFor(p, start, x), 'Figures updated.')}>Update figures</Button>}</div>{old && <a class="link" href={href(`history/${id}`)}>Earlier versions</a>}</div></Card></div>
    <div class="rowx wrap gap"><a class="btn small" href={href(`mind/reviews/${p}/${before}`)}>The {p} before</a>{over && <a class="btn small" href={href(`mind/reviews/${p}/${periodStart(p, nextOf(p, start))}`)}>The {p} after</a>}</div></MindPage>;
}
const nextOf = (p: Period, start: string): string => addDays(periodEnd(p, start), 1);
