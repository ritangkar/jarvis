// Insights: what the rules noticed, the rules themselves, data quality, changes and the state of the system.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Button, Card, Empty, Headline, Item, Loading, NumberField, AmountField, Remind, Select, Sheet, Switch, Tabs, TextField } from '../../design/ui';
import { Icon } from '../../design/icon';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { clock, dateYear, plural } from '../../rules/format';
import { localDay, localTime } from '../../rules/dates';
import { stdId, TEMPLATES, type Act, type Hit, type RuleSet, type Template, sayRuleSet } from '../../rules/insight';
import { newId } from '../../data/store';
import { save, settled, trySave, useTypes } from '../shared/data';
import { AboutList } from '../shared/parts';
import { closeSheet, openSheet } from '../shared/sheets';
import { Changes } from './changes';
import { Quality } from './quality';
import { Status } from './status';
import { hits, INSIGHT_TYPES, look, rules, setState, stateOf, type Finding } from './service';

const TABS: [string, string][] = [['insights', 'Insights'], ['insights/rules', 'Rules'], ['insights/quality', 'Data quality'], ['insights/changes', 'Changes'], ['insights/status', 'System']];
export const Page = ({ at, main, second, children }: { at: string; main: string; second?: string; children: ComponentChildren }) => <><Headline date="Insights" main={main} second={second} actions={<HeadActions />} /><Tabs label="Insights" current={href(at)} items={TABS.map(([p, t]) => [href(p), t])} />{children}</>;
const when = (ms: number): string => `${dateYear(localDay(new Date(ms)))}, ${clock(localTime(new Date(ms)))}`;
export function Insights({ parts }: { parts: string[] }) {
  switch (parts[0]) { case 'rules': return <Rules />; case 'quality': return <Quality />; case 'changes': return <Changes />; case 'status': return <Status />; default: return <Found />; }
}

function Found() {
  const ready = useTypes(INSIGHT_TYPES), [group, setGroup] = useState(''), ok = ready && settled(); useEffect(() => { if (ok) void look(); }, [ok, today.value]);
  if (!ready) return <Loading />;
  const all = hits(), now = all.filter(h => stateOf(h.id) !== 'dismissed'), fresh = now.filter(h => stateOf(h.id) !== 'seen'), seen = now.filter(h => stateOf(h.id) === 'seen'), live = new Set(all.map(h => h.id)), before = store.all('finding').filter(f => f.data.rule !== 'statement' && !f.data.rule.startsWith('quality:') && (!live.has(f.id) || f.data.state === 'dismissed')).sort((a, b) => b.data.at - a.data.at), groups = [...new Set(now.map(h => h.rule.template.group))], show = (l: Hit[]): Hit[] => l.filter(h => !group || h.rule.template.group === group);
  return <Page at="insights" main={fresh.length ? `${plural(fresh.length, 'new thing')} to look at.` : now.length ? 'Nothing new.' : 'Nothing stands out.'} second={`From ${rules().filter(r => r.on).length} rules and your own entries.`}><div class="stack">
    {groups.length > 1 && <div class="chips" role="group" aria-label="Area">{['', ...groups].map(g => <button type="button" key={g} class="chip" aria-pressed={group === g} onClick={() => setGroup(g)}>{g || 'All'}</button>)}</div>}
    {show(fresh).length > 0 && <section aria-label="New" class="cols even">{show(fresh).map(h => <HitCard key={h.id} h={h} />)}</section>}
    {!now.length && <Empty>The rules compare weeks and months, so they need some entries first. An empty page is a good page.</Empty>}
    {show(seen).length > 0 && <Card title="Seen"><div class="rows">{show(seen).map(h => <Item key={h.id} icon="check" title={h.title} detail={h.detail} onClick={() => openHit(h)} />)}</div></Card>}
    {before.length > 0 && <Card title="Earlier" aside={String(before.length)}><div class="rows">{before.slice(0, 30).map(f => <Item key={f.id} title={f.data.title} detail={`${when(f.data.at)}${f.data.state === 'dismissed' ? ' · dismissed' : ''}`} onClick={() => openOld(f)} />)}</div></Card>}
    <Remind>Fixed sums over what you logged. Two things that happen together need not cause each other, and nothing here is advice.</Remind></div></Page>;
}
const answer = (h: Hit | Finding, s: 'seen' | 'dismissed' | 'new', said: string): void => void save(setState(h, s), said);
const HitCard = ({ h }: { h: Hit }) => <Card title={h.title} aside={h.rule.template.group}><p>{h.detail}</p><p class="small muted">{h.why}</p><div class="actions foot"><Button small kind="main" onClick={() => openHit(h)}>Look closer<span class="vh">: {h.title}</span></Button><Button small onClick={() => answer(h, 'seen', 'Marked as seen.')}>Got it</Button><Button small onClick={() => answer(h, 'dismissed', 'Dismissed. This case won\'t come back.')}>Dismiss</Button></div></Card>;
interface Facts { title: string; detail?: string; calc?: string; period?: string; why?: string; at?: number; rule: string; refs?: { type: string; id: string }[] }
const Body = ({ f }: { f: Facts }) => <><p>{f.detail}</p><dl class="facts"><div><dt>Worked out</dt><dd>{f.calc}</dd></div><div><dt>Days compared</dt><dd>{f.period}</dd></div><div><dt>Why it matters</dt><dd>{f.why}</dd></div><div><dt>Rule</dt><dd>{f.rule}</dd></div><div><dt>First noticed</dt><dd>{f.at ? when(f.at) : 'Just now'}</dd></div></dl>{f.refs && f.refs.length > 0 && <><h3>The entries behind it</h3><AboutList refs={f.refs} /></>}</>;
const openHit = (h: Hit): void => openSheet(() => <Sheet title={h.title} onClose={closeSheet} footer={<><Button onClick={() => { answer(h, 'dismissed', 'Dismissed.'); closeSheet(); }}>Dismiss</Button><Button kind="main" onClick={() => { answer(h, 'seen', 'Marked as seen.'); closeSheet(); }}>Got it</Button></>}><Body f={{ ...h, rule: h.rule.name, at: store.find('finding', h.id)?.data.at }} /></Sheet>);
const openOld = (f: Finding): void => openSheet(() => <Sheet title={f.data.title} onClose={closeSheet} footer={<Button onClick={() => { answer(f, 'new', 'Back among the new ones, if it still holds.'); closeSheet(); }}>Show it again</Button>}><Body f={{ ...f.data, rule: rules().find(r => r.id === f.data.rule)?.name ?? 'A rule that was removed' }} /></Sheet>);

// ---------- the rules ----------
const historyOf = (id: string): Finding[] => store.all('finding').filter(f => f.data.rule === id).sort((a, b) => b.data.at - a.data.at);
function Rules() {
  const ready = useTypes(INSIGHT_TYPES), [ran, setRan] = useState<number | null>(null); useEffect(() => { void store.kv<number>('rulesRun').then(v => setRan(v ?? null)); }, [store.isLoaded(['finding']) && store.all('finding').length]); if (!ready) return <Loading />;
  const l = rules(), groups = [...new Set(TEMPLATES.map(t => t.group))];
  return <Page at="insights/rules" main={`${l.filter(r => r.on).length} rules are on.`} second={ran ? `Last run ${when(ran)}.` : undefined}><div class="stack"><div class="rowx wrap"><Button kind="main" icon="plus" onClick={() => openSheet(() => <Choose />)}>Add a rule</Button><Button icon="refresh-cw" onClick={() => void look().then(() => setRan(Date.now()))}>Run them now</Button></div>
    <div class="cols even">{groups.map(g => <Card key={g} title={g}><div class="rows">{l.filter(r => r.template.group === g).map(r => { const h = historyOf(r.id); return <div class="rulerow" key={r.id}><button type="button" class="item" onClick={() => openRule(r)}><span class="body">{r.name}<small>{sayRuleSet(r)}{h.length ? ` · ${plural(h.length, 'time')}, last on ${dateYear(localDay(new Date(h[0]!.data.at)))}` : ''}</small></span></button><button type="button" role="switch" class="switch bare" aria-checked={r.on} aria-label={`${r.name} on`} onClick={() => void save(putRule(r, { on: !r.on }), r.on ? `${r.name} is off.` : `${r.name} is on.`)}><i aria-hidden="true" /></button></div>; })}</div></Card>)}</div>
    <Remind>A rule only notices and tells you. It never changes a record, and it can only do what is listed here.</Remind></div></Page>;
}
const putRule = (r: RuleSet, c: { on?: boolean; name?: string; act?: Act; with?: Record<string, number> }) => store.commit([{ put: { type: 'rule', id: r.id, data: { template: r.template.id, on: r.on, act: r.act, with: r.with, ...(r.name !== r.template.name ? { name: r.name } : {}), ...c } } }]);
const openRule = (r: RuleSet, isNew = false): void => openSheet(() => <RuleForm r={r} isNew={isNew} />);
function RuleForm({ r, isNew }: { r: RuleSet; isNew: boolean }) {
  const t = r.template, [v, setV] = useState({ name: r.name, act: r.act, on: r.on, with: { ...r.with } as Record<string, number | null> }), [err, setErr] = useState<string | null>(null), [dirty, setDirty] = useState(false), set = (c: Partial<typeof v>): void => { setV({ ...v, ...c }); setDirty(true); setErr(null); }, past = historyOf(r.id);
  const submit = async (): Promise<void> => { if (!v.name.trim()) { setErr('Give the rule a name.'); return; } for (const p of t.params) { const n = v.with[p.key]; if (n === null || n === undefined || n < p.min || n > p.max) { setErr(p.money ? `${p.label}: type an amount.` : `${p.label}: between ${p.min} and ${p.max}.`); return; } } const e = await trySave(putRule(r, { name: v.name.trim(), act: v.act, on: v.on, with: v.with as Record<string, number> }), isNew ? 'Rule added.' : 'Saved.'); if (e) setErr(e); else closeSheet(); };
  return <Sheet title={isNew ? 'New rule' : r.name} dirty={dirty} onClose={closeSheet} footer={<>{r.own && !isNew && <Button kind="danger" onClick={() => void save(store.remove(r.id), 'Rule removed.').then(d => d && closeSheet())}>Delete</Button>}{!r.own && store.find('rule', r.id)?.deletedAt === null && <Button onClick={() => void save(store.remove(r.id), 'As it was at first.').then(d => d && closeSheet())}>Reset</Button>}<Button kind="main" onClick={() => void submit()}>{isNew ? 'Add' : 'Save'}</Button></>}>
    <p>{t.explain}</p><dl class="facts"><div><dt>Looks</dt><dd>{t.when}</dd></div><div><dt>Why</dt><dd>{t.why}</dd></div></dl><TextField label="Name" value={v.name} maxLength={80} onValue={name => set({ name })} />
    {t.params.map(p => (p.money ? <AmountField key={p.key} label={p.label} value={v.with[p.key] ?? null} onValue={n => set({ with: { ...v.with, [p.key]: n } })} /> : <NumberField key={p.key} label={p.label} unit={p.unit} min={p.min} max={p.max} value={v.with[p.key] ?? null} onValue={n => set({ with: { ...v.with, [p.key]: n } })} />))}
    <Select label="When it notices something" value={v.act} onValue={a => set({ act: a as Act })} options={[['today', 'Show a card on Today'], ['insight', 'Only list it under Insights']]} /><Switch label="On" value={v.on} onValue={on => set({ on })} />{err && <p class="err" role="alert"><Icon name="triangle-alert" /><span>{err}</span></p>}
    {past.length > 0 && <><h3>What it noticed</h3><div class="rows">{past.slice(0, 12).map(f => <Item key={f.id} title={f.data.title} detail={when(f.data.at)} />)}</div></>}</Sheet>;
}
const Choose = () => <Sheet title="Which kind of rule?" onClose={closeSheet}><p class="muted">Each kind is a fixed calculation. You choose the numbers and the name.</p><div class="rows">{TEMPLATES.map((t: Template) => <Item key={t.id} title={t.name} detail={t.explain} onClick={() => openRule({ id: newId('rule'), name: t.name, template: t, on: true, act: t.act, with: Object.fromEntries(t.params.map(p => [p.key, p.first])), own: true }, true)} />)}</div></Sheet>;
export const ruleNumber = (template: string, key: string): number | null => { const r = rules().find(x => x.id === stdId(template)); return r?.on ? r.with[key] ?? null : null; };
