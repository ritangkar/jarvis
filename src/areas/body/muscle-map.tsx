// The muscle map: front and back, each muscle in the shade of its sets (5.3, 5.2). The drawing was made for Jarvis. The line under it says the same in words.
import { useState } from 'preact/hooks';
import { Button, Segmented, Sheet, Item, TextField } from '../../design/ui';
import type { WorkoutItem } from '../../data/shapes';
import { store, today } from '../../app/boot';
import { plural } from '../../rules/format';
import { countSets, FULL, inSpan, keyOf, MUSCLES, muscleName, sayAll, sayMuscles, shadeOf, type Counts, type Muscle, type Span } from '../../rules/muscles';
import { sentence } from '../../rules/format';
import { closeSheet, openSheet } from '../shared/sheets';
import { trySave } from '../shared/data';
import { exercises, sessions } from './service';

/** One half of each view; the other half is the same, turned over. */
const HALF = 'M60 30 L53 32 L52 40 C46 44 34 44 29 50 C23 56 23 66 21 78 C19 90 16 100 13 116 L9 134 C7 142 12 146 16 140 L20 122 C25 108 29 98 31 86 L33 70 C35 84 38 92 38 104 C35 116 33 128 34 142 C35 164 39 176 40 190 C39 206 41 222 45 240 L39 249 C39 252 54 252 55 249 L55 240 C57 220 57 206 56 192 C57 176 59 160 60 148 Z';
const FRONT: [Muscle, string][] = [['shoulders', 'M51 43 C41 43 30 46 27 57 C27 63 29 66 32 67 C34 58 40 51 48 47 Z'], ['chest', 'M58 48 L48 49 C40 52 36 59 36 66 C39 74 50 76 58 71 Z'], ['biceps', 'M31 70 C26 73 24 80 24 89 C27 93 31 91 32 86 C34 79 34 74 33 70 Z'], ['forearms', 'M23 93 C19 100 16 108 14 118 L19 120 C24 110 28 102 30 93 Z'], ['core', 'M58 75 L47 78 C42 79 41 85 42 92 C42 104 45 117 58 127 Z'], ['quads', 'M39 122 C35 134 36 152 40 170 C44 178 52 178 55 170 C58 156 59 142 57 134 C50 130 44 127 39 122 Z'], ['calves', 'M42 188 C39 200 41 216 45 232 L52 232 C55 216 56 202 54 188 C50 192 45 192 42 188 Z']];
const BACK: [Muscle, string][] = [['back', 'M58 36 L53 43 L46 48 C38 53 36 60 37 69 C39 84 44 97 48 105 L58 109 Z'], ['shoulders', 'M44 46 C36 46 29 49 27 57 C27 63 29 66 32 67 C33 59 37 52 44 46 Z'], ['triceps', 'M31 70 C26 73 24 80 24 89 C27 93 31 91 32 86 C34 79 34 74 33 70 Z'], ['forearms', 'M23 93 C19 100 16 108 14 118 L19 120 C24 110 28 102 30 93 Z'], ['glutes', 'M58 114 C48 110 39 116 37 128 C37 138 44 144 52 143 C57 142 58 138 58 134 Z'], ['hamstrings', 'M38 146 C37 157 39 170 42 180 C46 186 53 186 55 178 C58 166 59 155 58 146 C50 150 43 149 38 146 Z'], ['calves', 'M42 189 C37 202 40 216 46 230 L51 230 C57 214 57 202 55 189 C50 194 45 194 42 189 Z']];
function Body({ x, parts, of, lines }: { x: number; parts: [Muscle, string][]; of: (m: Muscle) => number; lines?: boolean }) {
  const half = <><path class="m-body" d={HALF} />{parts.map(([m, d]) => <path key={m} class={`m-part s${of(m)}`} data-m={m} d={d} />)}</>;
  return <g transform={`translate(${x} 0)`}><rect class="m-body" x={54} y={24} width={12} height={14} /><ellipse class="m-body" cx={60} cy={16} rx={11} ry={14} />{half}<g transform="translate(120 0) scale(-1 1)">{half}</g>{lines && <path class="m-lines" d="M42 90h36M43 102h34M46 114h28" />}</g>;
}
export const musclesOf = (id: string): string[] | undefined => exercises().find(e => e.id === id)?.muscles;
/** Only the owner's own exercises can be without muscles, and only those can be given some. */
const mine = (ids: string[]): string[] => ids.filter(id => { const e = store.find('exercise', id); return e && e.deletedAt === null; });
export function MuscleMap({ counts, span, empty }: { counts: Counts; span: Span; empty: string }) {
  const without = mine(counts.without), say = sayMuscles(counts, span);
  return <div class="mmap"><svg viewBox="0 0 280 256" width={300} height={274} role="img" aria-label={`Front and back of a body. ${sayAll(counts)}`}><Body x={8} parts={FRONT} of={m => shadeOf(counts, m, span)} lines /><Body x={152} parts={BACK} of={m => shadeOf(counts, m, span)} /></svg>
    <p role="status">{say || empty}</p><div class="mkey">{keyOf(span).map((t, i) => <span key={t}><i class={`s${i + 1}`} />{t}</span>)}</div>
    {without.length > 0 && <button type="button" class="link" onClick={() => (without.length === 1 ? openMuscles(without[0]!) : openSheet(() => <Sheet title="Muscles worked" onClose={closeSheet}><div class="rows">{without.map(id => <Item key={id} title={store.find('exercise', id)!.data.name} onClick={() => openMuscles(id)} />)}</div></Sheet>))}>{plural(without.length, 'exercise has', 'exercises have')} no muscles chosen</button>}</div>;
}
const TABS: [Span, string][] = [['today', 'Today'], ['7', '7 days'], ['30', '30 days']];
/** The map of a running workout: today counts it with everything else saved today, the other two add the saved workouts of that time. */
export function RunningMap({ items }: { items: WorkoutItem[] }) {
  const [span, setSpan] = useState<Span>('today'), saved = inSpan(sessions(), span, today.value).flatMap(s => s.items);
  return <section class="hcard" aria-label="Muscles"><Segmented label="Muscles over" value={span} onValue={setSpan} options={TABS} /><MuscleMap counts={countSets([...saved, ...items], musclesOf)} span={span} empty="Tick a set and its muscles fill in." /></section>;
}

// ---------- the muscles of an own exercise ----------
/** Several can be chosen. The first one is the main one. */
export function MusclePicker({ value, onValue }: { value: string[]; onValue: (v: string[]) => void }) {
  return <div class="field" role="group" aria-label="Muscles worked"><div class="labline"><span>Muscles worked</span><span class="need">optional</span></div><div class="chips">{[...MUSCLES, FULL].map(m => <button type="button" key={m} class="chip" aria-pressed={value.includes(m)} onClick={() => onValue(value.includes(m) ? value.filter(x => x !== m) : [...value, m])}>{sentence(muscleName(m))}{value[0] === m && value.length > 1 ? <small>, main</small> : null}</button>)}</div><span class="hint">The first one you press is the main one.</span></div>;
}
export const openMuscles = (id: string): void => openSheet(() => <MusclesForm id={id} />);
function MusclesForm({ id }: { id: string }) {
  const e = store.find('exercise', id)!, [v, setV] = useState(e.data.muscles ?? []), [name, setName] = useState(e.data.name), [err, setErr] = useState<string | null>(null);
  return <Sheet title="Your exercise" dirty={name !== e.data.name || v.join() !== (e.data.muscles ?? []).join()} onClose={closeSheet} footer={<Button kind="main" onClick={async () => { if (!name.trim()) { setErr('Give it a name.'); return; } const bad = await trySave(store.edit('exercise', id, d => { const o = { ...d, name: name.trim(), muscles: v }; if (!v.length) delete (o as { muscles?: string[] }).muscles; return o; }), 'Saved.'); if (bad) setErr(bad); else closeSheet(); }}>Save</Button>}><TextField label="Name" value={name} onValue={n => { setName(n); setErr(null); }} error={err} /><MusclePicker value={v} onValue={setV} /></Sheet>;
}
