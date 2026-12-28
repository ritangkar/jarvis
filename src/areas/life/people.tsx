import { AddHere } from '../shared/parts';
// People who matter: when to get in touch, birthdays, gifts (V3-10). Private notes of the owner; nothing is worked out about anyone.
import { Button, Card, DateField, Empty, Err, Item, Loading, Remind, Sheet, TextField } from '../../design/ui';
import { useState } from 'preact/hooks';
import type { RecType } from '../../data/schema.gen';
import type { Rec } from '../../data/db';
import { randomId } from '../../data/store';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { dateMid, dateYear, plural } from '../../rules/format';
import { addDays, diffDays, localDay } from '../../rules/dates';
import { nextYearly } from '../../rules/mind';
import { nextTalk, sayDue } from '../../rules/upkeep';
import { trySave, useTypes } from '../shared/data';
import { closeSheet, openSheet } from '../shared/sheets';
import { openEditor } from '../day/editor';
import { openContact, sayYears } from '../profile/index';
import { Page } from './index';

export const PEOPLE_TYPES: RecType[] = ['contact', 'importantDate', 'task', 'taskSeries', 'appointment', 'settings', 'goal'];
export const dueTalk = (c: Rec<'contact'>): string | null => nextTalk(c.data, localDay(new Date(c.createdAt)));
export const openTalk = (id: string): void => openSheet(() => <Talk id={id} />);
function Talk({ id }: { id: string }) {
  const c = store.find('contact', id)!, [day, setDay] = useState<string | null>(today.value), [text, setText] = useState(''), [next, setNext] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  const ok = async (): Promise<void> => { if (!day) { setErr('Choose a day.'); return; } const e = await trySave(store.edit('contact', id, d => { const { nextTalk: _n, ...rest } = d; return { ...rest, talks: { ...d.talks, [`k${randomId(6)}`]: { date: day, ...(text.trim() ? { text: text.trim() } : {}) } }, ...(next ? { nextTalk: next } : {}) }; }), 'Noted.'); if (e) setErr(e); else closeSheet(); };
  return <Sheet title={`In touch with ${c.data.name}`} dirty={Boolean(text)} onClose={closeSheet} footer={<Button kind="main" onClick={() => void ok()}>Save</Button>}><DateField label="Day" today={today.value} value={day} onValue={setDay} /><TextField label="What about? (optional)" area value={text} onValue={setText} /><DateField label="Next time" clearable today={today.value} value={next} onValue={setNext} hint={c.data.everyDays ? `Without a day it is ${plural(c.data.everyDays, 'day')} later.` : undefined} />{err && <Err>{err}</Err>}</Sheet>;
}
export function People() {
  const ready = useTypes(PEOPLE_TYPES), [group, setGroup] = useState(''); if (!ready) return <Loading />;
  const t = today.value, all = store.all('contact').sort((a, b) => a.data.name.localeCompare(b.data.name)), l = all.filter(c => !group || c.data.group === group), groups = [...new Set(all.flatMap(c => c.data.group ?? []))].sort(), due = all.map(c => ({ c, on: dueTalk(c) })).filter((x): x is { c: typeof x.c; on: string } => x.on !== null && x.on <= addDays(t, 14)).sort((a, b) => a.on.localeCompare(b.on));
  const dates = store.all('importantDate').map(d => ({ d, on: nextYearly(d.data.monthDay, t) })).filter(x => diffDays(t, x.on) <= 90).sort((a, b) => a.on.localeCompare(b.on)), promised = store.all('task').filter(x => x.data.contactId && (x.data.status ?? 'open') === 'open'), gifts = all.filter(c => c.data.gifts?.some(g => !g.done)), name = (id: string | undefined): string => store.find('contact', id)?.data.name ?? 'Someone';
  return <Page at="life/people" main={due.length ? `${plural(due.length, 'person', 'people')} to get in touch with.` : all.length ? `${plural(all.length, 'person', 'people')}.` : ''}><div class="stack"><div class="rowx wrap"><AddHere items={[{ label: 'Add a person', run: () => openContact() }]} empty={!all.length} /><Button icon="circle-check" onClick={() => openEditor(null, { date: today.value })}>Add a promise as a task</Button></div>
    <div class="cols even">{due.length > 0 && <Card title="Get in touch" aside={String(due.length)}><div class="rows">{due.map(({ c, on }) => <Item key={c.id} icon="message-square" title={<a class="plainlink" href={href(`profile/contacts/${c.id}`)}>{c.data.name}</a>} detail={sayDue(on, t)}><Button small onClick={() => openTalk(c.id)}>Done<span class="vh">: {c.data.name}</span></Button></Item>)}</div></Card>}
      <Card title="Birthdays and dates" aside={<a class="link" href={href('profile/dates')}>All</a>}>{dates.length ? <div class="rows">{dates.map(({ d, on }) => <Item key={d.id} href={d.data.contactId ? href(`profile/contacts/${d.data.contactId}`) : href('profile/dates')} icon={d.data.kind === 'birthday' ? 'cake' : 'gift'} title={d.data.name} detail={[dateMid(on), sayYears(d.data.kind, d.data.year ? +on.slice(0, 4) - d.data.year : null)].filter(Boolean).join(', ')} value={sayDue(on, t)} />)}</div> : <p class="muted">None in the next 90 days.</p>}</Card>
      {gifts.length > 0 && <Card title="Gift ideas"><div class="rows">{gifts.map(c => <Item key={c.id} href={href(`profile/contacts/${c.id}`)} icon="gift" title={c.data.name} detail={c.data.gifts!.filter(g => !g.done).map(g => g.text).join(', ')} />)}</div></Card>}
      {promised.length > 0 && <Card title="Promised"><div class="rows">{promised.map(x => <Item key={x.id} href={href(`task/${x.id}`)} icon="circle-check" title={x.data.title} detail={[`for ${name(x.data.contactId)}`, x.data.date ? dateYear(x.data.date) : 'no date'].join(', ')} />)}</div></Card>}
      <Card title="Everyone" aside={String(l.length)}>{groups.length > 0 && <div class="chips">{['', ...groups].map(g => <button type="button" key={g} class="chip" aria-pressed={group === g} onClick={() => setGroup(g)}>{g || 'All'}</button>)}</div>}{l.length ? <div class="rows">{l.map(c => <Item key={c.id} href={href(`profile/contacts/${c.id}`)} icon="user" title={c.data.name} detail={[c.data.relationship, c.data.everyDays ? `every ${plural(c.data.everyDays, 'day')}` : ''].filter(Boolean).join(', ') || undefined} />)}</div> : <Empty>Family and friends, and what you want to remember about them.</Empty>}</Card></div>
    <Remind icon="lock">Only you can read this. Write down only what the person would be fine with.</Remind></div></Page>;
}
