// Evening journal: two short questions, both can be skipped (FR-MND-05).
import { useState } from 'preact/hooks';
import { Button, Card, DateField, Empty, TextField } from '../../design/ui';
import { Icon } from '../../design/icon';
import { store, today } from '../../app/boot';
import { questionsFor } from '../../rules/mind';
import { dateLong, dateMid, plural } from '../../rules/format';
import { dayOf, saveDay } from '../shared/day';
import { trySave } from '../shared/data';
import { Err } from '../../design/ui';
import { openMoment } from '../life/timeline';
import { MindPage } from './tabs';

export const journalOf = (day: string): [string, { q: string; text: string }][] => Object.entries(dayOf(day).journal ?? {}).filter(([, j]) => j.text);
export function JournalForm({ day, onDone }: { day: string; onDone?: () => void }) {
  const saved = dayOf(day).journal ?? {}, asked = questionsFor(day), list = [...asked, ...Object.entries(saved).filter(([k]) => !asked.some(a => a.id === k)).map(([id, j]) => ({ id, q: j.q }))], [text, setText] = useState<Record<string, string>>(Object.fromEntries(list.map(p => [p.id, saved[p.id]?.text ?? '']))), [err, setErr] = useState<string | null>(null);
  const submit = async (): Promise<void> => { const e = await trySave(saveDay(day, d => { const j = { ...d.journal }; for (const p of list) { const t = text[p.id]!.trim(); if (t === (saved[p.id]?.text ?? '')) continue; if (t) j[p.id] = { q: saved[p.id]?.q ?? p.q, text: t }; else delete j[p.id]; } return { ...d, journal: j }; }), 'Written down.'); if (e) setErr(e); else onDone?.(); };
  return <div class="writing">{list.map(p => <TextField key={p.id} label={saved[p.id]?.q ?? p.q} area placeholder="Write as much or as little as you like"  value={text[p.id] ?? ''} onValue={v => setText({ ...text, [p.id]: v })} />)}{err && <Err>{err}</Err>}<div><Button kind="main" wide onClick={() => void submit()}>Save</Button></div></div>;
}
/** A line of the journal can also stand on the life timeline. Only the owner chooses which. */
const keepIt = (day: string) => { const kept = store.all('moment').some(m => m.data.sourceRef?.type === 'day' && m.data.sourceRef.id === `day_${day}`), text = journalOf(day)[0]?.[1].text ?? ''; return kept ? <p class="tiny muted">On your timeline</p> : <button type="button" class="link" onClick={() => openMoment(undefined, { title: text.split(/[.\n]/)[0]!.slice(0, 100), text, kind: 'journal', day, sourceRef: { type: 'day', id: `day_${day}` } })}>Keep on the timeline<span class="vh">: {dateMid(day)}</span></button>; };
export function Journal() {
  const t = today.value, [day, setDay] = useState(t), [q, setQ] = useState(''), w = q.toLowerCase().trim(), past = store.all('day').filter(d => Object.values(d.data.journal ?? {}).some(j => j.text && (!w || `${j.q} ${j.text}`.toLowerCase().includes(w)))).sort((a, b) => b.day!.localeCompare(a.day!));
  return <MindPage at="mind/journal" main={journalOf(t).length ? 'Written for today.' : 'Two short questions.'} second="Both can be skipped."><div class="cols two"><section class="page-paper" aria-label={dateLong(day)}><div class="paper-h"><h2>{dateLong(day)}</h2><details class="more"><summary class="link">Another day<Icon name="chevron-down" small /></summary><DateField label="Day" past today={t} value={day} onValue={d => d && setDay(d)} /></details></div><JournalForm key={day} day={day} /></section><div class="stack"><TextField label="Search the journal" value={q} onValue={setQ} />{past.length ? <><p class="small muted">{plural(past.length, 'day')}</p>{past.slice(0, 60).map(d => <Card key={d.id} title={dateMid(d.day!)} aside={<Button small onClick={() => { setDay(d.day!); window.scrollTo(0, 0); }}>Edit<span class="vh"> {dateMid(d.day!)}</span></Button>}>{keepIt(d.day!)}<dl class="qa">{Object.values(d.data.journal ?? {}).filter(j => j.text).map(j => <><dt>{j.q}</dt><dd class="prewrap">{j.text}</dd></>)}</dl></Card>)}</> : <Empty>{w ? 'Nothing found.' : 'Your days show up here.'}</Empty>}</div></div></MindPage>;
}
