// The workout that is going on (5.3, 5): every exercise on one page, the muscle map, and the rest between sets.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button, Empty, Err, Headline, IconButton, Item, Menu, Scale, Sheet, toast, type MenuRow } from '../../design/ui';
import { Icon } from '../../design/icon';
import type { WorkoutItem, WorkoutSet } from '../../data/shapes';
import { newId } from '../../data/store';
import { nowMs, store } from '../../app/boot';
import { go, href } from '../../app/router';
import { count, dateMid, duration, plain, plural, sentence } from '../../rules/format';
import { bests, saySet, setsDone, startSets, type Best } from '../../rules/body';
import { REST, restLeft, RESTS, sayRest, setsLeft } from '../../rules/muscles';
import { closeSheet, openSheet } from '../shared/sheets';
import { save, sayError } from '../shared/data';
import { setPrefs } from '../shared/parts';
import { settings } from '../shared/settings';
import { exercises, running, sessions, setRunning, type Running } from './service';
import { openMuscles, RunningMap } from './muscle-map';
import { pickExercise, useExercises } from './workout';

const restSeconds = (): number => settings().prefs?.restSeconds ?? REST;
const change = (f: (r: Running) => Partial<Running>): void => { const r = running.value; if (r) setRunning({ ...r, ...f(r) }); };
const editItem = (k: number, f: (i: WorkoutItem) => WorkoutItem): void => change(r => ({ items: r.items.map((x, n) => (n === k ? f(x) : x)) }));
const editSet = (k: number, n: number, c: Partial<WorkoutSet>): void => editItem(k, i => ({ ...i, sets: i.sets.map((s, m) => (m === n ? { ...s, ...c } : s)) }));
/** A tick starts the rest, except after the last set. */
function tick(k: number, n: number): void {
  const done = !running.value!.items[k]!.sets[n]!.done; editItem(k, i => ({ ...i, skipped: false, sets: i.sets.map((s, m) => (m === n ? { ...s, done } : s)) }));
  change(r => (done ? { rest: setsLeft(r.items) && restSeconds() ? { end: Date.now() + restSeconds() * 1000 } : undefined } : {}));
}
export function Active() {
  const r = running.value, [end, setEnd] = useState(false), [err, setErr] = useState(''), [effort, setEffort] = useState<number | null>(null); useExercises(); void nowMs.value;
  const back = { href: href('body/workout'), name: 'Workout' };
  if (!r) return <><Headline back={back} date="Workout" main="No workout is running." /><Empty action={<a class="btn main" href={href('body/workout')}>Choose a routine</a>}>Start one, and it stays here until you finish it.</Empty></>;
  const past = sessions(), best = bests(past), n = setsDone(r.items), finish = async (): Promise<void> => { const id = newId('session'); try { const d = await store.commit([{ put: { type: 'session', id, day: r.day, data: { name: r.name, items: r.items, startedAt: r.startedAt, endedAt: Date.now(), ...(effort ? { effort } : {}), ...(r.routineId ? { routineId: r.routineId } : {}) } } }]); setRunning(null); toast('Workout saved.', d.undo); go(`body/sessions/${id}`); } catch (e) { setErr(sayError(e)); } };
  const addExercise = (): void => pickExercise(e => change(x => ({ items: [...x.items, { exerciseId: e.id, name: e.name, kind: e.kind, sets: startSets({ exerciseId: e.id, name: e.name, kind: e.kind, sets: [e.kind === 'timed' ? { seconds: 30 } : { reps: 10 }] }, '', sessions()).map(s => ({ ...s, done: false })) }] })));
  return <><Headline back={back} date={r.name} main={`${duration(Math.max(1, Math.round((nowMs.value - r.startedAt) / 60000)))}, ${plural(n, 'set')} done.`} actions={<button type="button" class="btn dark" onClick={() => setEnd(true)}>Finish</button>} />
    <div class="active"><RunningMap items={r.items} /><div class="moves">{r.items.map((i, k) => <Exercise key={k} i={i} k={k} best={best.get(i.exerciseId)} />)}{!r.items.length && <Empty>Add an exercise to begin.</Empty>}
      <div class="actions"><Button icon="plus" onClick={addExercise}>Add an exercise</Button><Button onClick={openRest}>Rest: {restSeconds() ? sayRest(restSeconds()) : 'off'}</Button></div></div>{r.rest && <Rest key={r.rest.end} r={r} />}</div>
    {end && <Sheet title="Finish the workout?" onClose={() => setEnd(false)} footer={<><Button kind="danger" onClick={() => { setEnd(false); setRunning(null); go('body/workout'); toast('Not saved.'); }}>Throw away</Button><Button kind="main" disabled={!n} onClick={() => void finish()}>Save workout</Button></>}><p>{n ? `${sentence(count(n))} ${n === 1 ? 'set' : 'sets'} done.` : 'No set is ticked yet. Only ticked sets are kept as done.'}</p><Scale label="How hard was it? (optional)" words={['Very easy', 'Easy', 'Medium', 'Hard', 'Very hard']} value={effort} onValue={setEffort} />{err && <Err>{err}</Err>}</Sheet>}</>;
}
/** The ticked sets of the last time this exercise was done. */
function lastTime(id: string): { day: string; sets: WorkoutSet[] } | null { const d = [...sessions()].sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at).find(s => s.items.some(x => x.exerciseId === id && !x.skipped && x.sets.some(t => t.done))), x = d?.items.find(y => y.exerciseId === id && y.sets.some(t => t.done)); return d && x ? { day: d.day, sets: x.sets.filter(s => s.done) } : null; }
/** The record as one set, when it is more than the last set of last time. */
function record(b: Best | undefined, last: WorkoutSet, kind: string): WorkoutSet | null {
  if (!b) return null; if (kind === 'timed') return (b.seconds ?? 0) > (last.seconds ?? 0) ? { seconds: b.seconds } : null; if (kind !== 'weight') return (b.reps ?? 0) > (last.reps ?? 0) ? { reps: b.reps } : null;
  return b.weightG && b.weightG > (last.weightG ?? 0) ? { weightG: b.weightG, reps: b.repsAt[b.weightG] } : null;
}
function Exercise({ i, k, best }: { i: WorkoutItem; k: number; best?: Best }) {
  const last = lastTime(i.exerciseId), end = last?.sets[last.sets.length - 1], top = end && record(best, end, i.kind), ex = exercises().find(e => e.id === i.exerciseId), own = store.find('exercise', i.exerciseId), more: MenuRow[] = [
    { label: 'Add a set', onClick: () => editItem(k, x => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? (x.kind === 'timed' ? { seconds: 30 } : { reps: 10 })), done: false }] })) }, ...(i.sets.length ? [{ label: 'Remove a set', onClick: () => openSheet(() => <RemoveSet k={k} />) }] : []),
    { label: i.skipped ? 'Do it after all' : 'Skip', onClick: () => editItem(k, x => ({ ...x, skipped: !x.skipped })) }, ...(ex?.how ? [{ label: 'How to do it', onClick: () => openSheet(() => <Sheet title={i.name} onClose={closeSheet}><p>{ex.how}</p></Sheet>) }] : []),
    ...(last ? [{ label: 'Last time', onClick: () => openSheet(() => <Sheet title={i.name} onClose={closeSheet}><p>Last time, {dateMid(last.day)}: {last.sets.map(s => saySet(s, i.kind)).join(', ')}</p></Sheet>) }] : []), ...(own && own.deletedAt === null ? [{ label: 'Name and muscles', onClick: () => openMuscles(i.exerciseId) }] : [])];
  return <section class="hcard move" aria-label={i.name}><div class="move-h"><h2>{i.name}</h2><span>{i.skipped ? 'Skipped' : top ? `Best ${saySet(top, i.kind)}` : end ? `Last ${saySet(end, i.kind)}` : 'First time'}</span><Menu small label={`More for ${i.name}`} items={more} /></div>
    {i.skipped ? <Button small onClick={() => editItem(k, x => ({ ...x, skipped: false }))}>Do it after all</Button> : i.sets.map((s, n) => <SetRow key={n} s={s} n={n} k={k} kind={i.kind} />)}{!i.skipped && !i.sets.length && <Button small icon="plus" onClick={more[0]!.onClick}>Add a set</Button>}</section>;
}
function RemoveSet({ k }: { k: number }) { const i = running.value?.items[k]; return <Sheet title={`${i?.name ?? 'Exercise'}, sets`} onClose={closeSheet} footer={<Button kind="main" onClick={closeSheet}>Done</Button>}>{i?.sets.length ? <div class="rows">{i.sets.map((s, n) => <Item key={n} title={`Set ${n + 1}`} detail={`${saySet(s, i.kind)}${s.done ? ', done' : ''}`}><IconButton label={`Remove set ${n + 1}`} icon="x" onClick={() => editItem(k, x => ({ ...x, sets: x.sets.filter((_, m) => m !== n) }))} /></Item>)}</div> : <p class="muted">No sets left.</p>}</Sheet>; }

type Num = { label: string; value: number | null; unit: string; step: number; max: number; put: (v: number) => void; decimals?: boolean };
/** A number that is pressed to be typed. */
function Typed({ v, strong }: { v: Num; strong?: boolean }) {
  const [text, setText] = useState<string | null>(null), back = useRef(false), btn = useRef<HTMLButtonElement>(null); useEffect(() => { if (text === null && back.current) { back.current = false; btn.current?.focus(); } }, [text]);
  const keep = (): void => { if (text === null) return; const n = Number(text.trim().replace(',', '.')); if (text.trim() && Number.isFinite(n) && n >= 0) v.put(Math.min(v.max, v.decimals ? Math.round(n * 1000) / 1000 : Math.round(n))); setText(null); };
  if (text !== null) return <input class="in typednum" aria-label={v.label} inputMode={v.decimals ? 'decimal' : 'numeric'} value={text} ref={e => { if (e && document.activeElement !== e && !back.current) { e.focus(); e.select(); } }} onInput={e => setText(e.currentTarget.value)} onBlur={keep} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); back.current = true; keep(); } else if (e.key === 'Escape') { e.stopPropagation(); back.current = true; setText(null); } }} />;
  const said = v.value === null ? '–' : plain(v.value, 2); return <button type="button" class={`num ${strong ? 'strong' : ''}`} ref={btn} onClick={() => setText(v.value === null ? '' : String(v.value))}><span class="vh">{v.label}, </span><span class="full">{said} {v.unit}</span>{!strong && <span class="brief">× {said}</span>}<span class="vh">, press to type</span></button>;
}
function Steps({ v }: { v: Num }) { const by = (d: number): void => v.put(Math.max(0, Math.min(v.max, Math.round(((v.value ?? 0) + d) * 1000) / 1000))); return <span class="numstep"><IconButton label={`${v.label}: less`} icon="minus" disabled={!v.value} onClick={() => by(-v.step)} /><Typed v={v} strong /><IconButton label={`${v.label}: more`} icon="plus" onClick={() => by(v.step)} /></span>; }
function SetRow({ s, n, k, kind }: { s: WorkoutSet; n: number; k: number; kind: string }) {
  const at = `Set ${n + 1}`, long = (s.seconds ?? 0) >= 600, reps: Num = { label: `${at} reps`, value: s.reps ?? null, unit: s.reps === 1 ? 'rep' : 'reps', step: 1, max: 1000, put: v => editSet(k, n, { reps: v }) };
  return <div class={`set1 ${kind === 'weight' ? '' : 'two'} ${s.done ? 'done' : ''}`}><span class="no" aria-hidden="true">{n + 1}</span>{kind === 'weight' ? <><Steps v={{ label: `${at} weight`, value: s.weightG === undefined ? null : s.weightG / 1000, unit: 'kg', step: 2.5, max: 500, decimals: true, put: v => editSet(k, n, { weightG: Math.round(v * 1000) }) }} /><Typed v={reps} /></> : kind === 'timed' ? <Steps v={long ? { label: `${at} time`, value: Math.round(s.seconds! / 6) / 10, unit: 'min', step: 1, max: 600, decimals: true, put: v => editSet(k, n, { seconds: Math.round(v * 60) }) } : { label: `${at} time`, value: s.seconds ?? null, unit: 's', step: 5, max: 7200, put: v => editSet(k, n, { seconds: v }) }} /> : <Steps v={reps} />}
    <button type="button" role="checkbox" class="tickset" aria-checked={Boolean(s.done)} aria-label={`${at}: ${saySet(s, kind)}`} onClick={() => tick(k, n)}><Icon name="check" /></button></div>;
}

// ---------- rest ----------
/** Works from the clock. When it ends with the page in view the phone gives one short shake, where it can. */
function Rest({ r }: { r: Running }) {
  const end = r.rest!.end, [now, setNow] = useState(Date.now()), left = restLeft(end, now), seen = useRef(left > 0), over = left === 0;
  useEffect(() => { const look = (): void => setNow(Date.now()), t = setInterval(look, 250); document.addEventListener('visibilitychange', look); return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); }; }, []);
  useEffect(() => { if (over && seen.current) { seen.current = false; if (Date.now() - end < 3000) { try { navigator.vibrate?.(200); } catch { /* not on this phone */ } } } }, [over]);
  const stop = (): void => change(() => ({ rest: undefined }));
  return <section class="restbar" aria-label="Rest"><span class="vh" role="status">{over ? 'Rest is over' : ''}</span>{over ? <><b>Rest is over</b><button type="button" onClick={stop}>Close</button></> : <><button type="button" class="left" onClick={openRest}><span>Rest</span><b>{sayRest(left)}</b><span class="vh"> left. Press to choose how long</span></button><button type="button" onClick={() => change(x => ({ rest: x.rest && { end: x.rest.end + 30_000 } }))}>+30 s</button><button type="button" onClick={stop}>Skip</button></>}</section>;
}
const openRest = (): void => openSheet(() => <Sheet title="Rest between sets" onClose={closeSheet}><div class="chips" role="group" aria-label="Rest">{RESTS.map(n => <button type="button" key={n} class="chip" aria-pressed={restSeconds() === n} onClick={() => { const was = restSeconds(); closeSheet(); if (n !== was) void save(setPrefs(p => ({ ...p, restSeconds: n })), n ? `Rest: ${sayRest(n)}.` : 'Rest timer off.'); change(r => (!n ? { rest: undefined } : r.rest && restLeft(r.rest.end, Date.now()) ? { rest: { end: r.rest.end + (n - was) * 1000 } } : {})); }}>{n ? `${n} seconds` : 'Off'}</button>)}</div><p class="small muted">It starts when you tick a set. No sound and no notification.</p></Sheet>);
