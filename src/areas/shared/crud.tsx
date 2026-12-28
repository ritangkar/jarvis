// One form for simple records: medicines, visits, contacts, targets and so on. Same behaviour everywhere: draft, checks in words, bin, earlier versions.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { AmountField, Button, DateField, Err, NumberField, Segmented, Select, Sheet, Switch, TextField, TimeField } from '../../design/ui';
import type { DataOf, RecType } from '../../data/schema.gen';
import type { EvidenceRef, Fx, Link, Step } from '../../data/shapes';
import { newId, type Op } from '../../data/store';
import { store, today } from '../../app/boot';
import { href } from '../../app/router';
import { badLink, cleanLinks, LinksEditor, MicButton, More, useForm } from './form';
import { closeSheet, openSheet } from './sheets';
import { trySave } from './data';
import { AboutField, FilesField, FxField, ownFields, StepsField, TagsField } from './parts';

type V = Record<string, unknown>;
export interface FieldDef {
  key: string; label: string; kind?: 'text' | 'area' | 'date' | 'past' | 'time' | 'select' | 'choice' | 'number' | 'switch' | 'links' | 'money' | 'tags' | 'steps' | 'about' | 'files' | 'fx' | 'custom';
  need?: string; hint?: ComponentChildren; options?: [string, string][] | ((v: V) => [string, string][]); none?: string; show?: (v: V) => boolean; more?: boolean; min?: number; max?: number; step?: number; unit?: string; mic?: boolean; placeholder?: string; suggest?: () => string[];
  /** Stored value = shown value × scale, for example grams for kilograms. */ scale?: number; types?: RecType[]; ticks?: boolean; /** Kept under this name inside "extra". */ own?: string; render?: (v: V, set: (c: V) => void) => ComponentChildren;
}
export interface CrudOptions<T extends RecType> {
  type: T; id?: string; title: string; fields: FieldDef[]; initial?: V; said?: string; note?: ComponentChildren;
  /** The field called "day" is the record's own date. */ dated?: boolean; check?: (v: V) => string | null; finish?: (data: V, v: V) => V; also?: (id: string, data: V, isNew: boolean) => Op[]; recId?: string; onSaved?: (id: string) => void; noDelete?: boolean; draft?: boolean; /** Also shows the owner's own fields for this kind. */ own?: string;
}
export const openCrud = <T extends RecType>(o: CrudOptions<T>): void => openSheet(() => <CrudForm o={o as unknown as CrudOptions<RecType>} />);
const LISTS = ['links', 'tags', 'steps', 'about', 'files'];
function CrudForm({ o: given }: { o: CrudOptions<RecType> }) {
  const [o] = useState<CrudOptions<RecType>>(() => (given.own ? { ...given, fields: [...given.fields, ...ownFields(given.own).map((f): FieldDef => ({ key: `own:${f.id}`, own: f.id, label: f.label, more: true }))] } : given));
  const old = o.id ? store.find(o.type, o.id) : undefined, src: V = { ...(old?.data as V | undefined), ...(old && o.dated ? { day: old.day } : {}) }, first: V = {};
  for (const f of o.fields) { const v = f.own ? (src.extra as Record<string, string> | undefined)?.[f.own] : old ? src[f.key] : o.initial?.[f.key]; first[f.key] = f.kind === 'number' ? (typeof v === 'number' ? v / (f.scale ?? 1) : null) : f.kind && LISTS.includes(f.kind) ? v ?? [] : f.kind === 'switch' ? Boolean(v) : f.kind === 'date' || f.kind === 'past' || f.kind === 'money' ? v ?? null : f.kind === 'custom' || f.kind === 'fx' ? v : v ?? ''; }
  const form = useForm<V>(first, old || o.draft === false ? undefined : `new-${o.type}`), { v, set } = form, [err, setErr] = useState<{ key: string; text: string } | null>(null); if (!form.ready) return null;
  const close = (): void => { form.clear(); closeSheet(); }, change = (c: V): void => { set(c); setErr(null); };
  const submit = async (): Promise<void> => {
    // Starting values without a field of their own, such as a status, are kept too.
    let data: V = old ? { ...(old.data as unknown as V) } : Object.fromEntries(Object.entries(o.initial ?? {}).filter(([k, x]) => x !== '' && x !== undefined && !o.fields.some(f => f.key === k))), day: string | null | undefined = o.dated ? null : undefined;
    for (const f of o.fields) {
      if (f.show && !f.show(v)) { delete data[f.key]; continue; } let x = v[f.key]; if (typeof x === 'string') x = x.trim(); const empty = x === '' || x === null || x === undefined;
      if (f.need && empty) { setErr({ key: f.key, text: f.need }); return; }
      if (f.kind === 'number' && !empty) { const n = x as number; if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) { setErr({ key: f.key, text: `Between ${f.min ?? 0} and ${f.max}.` }); return; } x = Math.round(n * (f.scale ?? 1) * 1000) / 1000; if (f.scale) x = Math.round(x as number); }
      if (f.kind === 'links') { const bad = badLink(x as Link[]); if (bad) { setErr({ key: f.key, text: bad }); return; } x = cleanLinks(x as Link[]); }
      if (f.kind === 'tags' || f.kind === 'about' || f.kind === 'files') { if (!(x as unknown[]).length) x = undefined; } if (f.kind === 'steps') { const l = (x as Step[]).filter(y => y.text.trim()); x = l.length ? l : undefined; }
      if (f.own) { const e = { ...(data.extra as Record<string, string> | undefined) }; if (empty) delete e[f.own]; else e[f.own] = String(x); if (Object.keys(e).length) data.extra = e; else delete data.extra; continue; }
      if (f.key === 'day' && o.dated) { day = x as string | null; continue; }
      if (empty || x === undefined || x === false) delete data[f.key]; else data[f.key] = x;
    }
    const bad = o.check?.(v); if (bad) { setErr({ key: '', text: bad }); return; } if (o.finish) data = o.finish(data, v); for (const k of Object.keys(data)) if (data[k] === undefined) delete data[k];
    const id = o.id ?? o.recId ?? newId(o.type), ops: Op[] = [{ put: { type: o.type, id, ...(o.dated ? { day } : {}), data: data as unknown as DataOf[RecType] } } as Op, ...(o.also?.(id, data, !old) ?? [])], e = await trySave(store.commit(ops, { atomic: ops.length > 1 }), o.said ?? (old ? 'Saved.' : 'Added.')); if (e) setErr({ key: '', text: e }); else { close(); o.onSaved?.(id); }
  };
  const draw = (f: FieldDef, i: number): ComponentChildren => {
    if (f.show && !f.show(v)) return null; const e = err?.key === f.key ? err.text : null, p = { label: f.label, hint: f.hint, error: e, need: Boolean(f.need), opt: !f.need && !f.more && !/optional/i.test(f.label) && ['text', 'area', 'date', 'past', 'time', 'number', 'money', undefined].includes(f.kind) }, x = v[f.key], up = (n: unknown): void => change({ [f.key]: n }), opts = typeof f.options === 'function' ? f.options(v) : f.options ?? [];
    switch (f.kind) {
      case 'area': return <><TextField {...p} area value={String(x ?? '')} placeholder={f.placeholder} onValue={up} />{f.mic && <MicButton onText={t => up(x ? `${String(x)} ${t}` : t)} />}</>;
      case 'date': return <DateField {...p} clearable={!f.need} today={today.value} value={x as string | null} onValue={up} />; case 'past': return <DateField {...p} past today={today.value} value={x as string | null} onValue={up} />;
      case 'time': return <TimeField {...p} value={String(x ?? '')} onValue={up} />; case 'select': return <Select {...p} none={f.none} value={String(x ?? '')} onValue={up} options={opts} />; case 'choice': return <Segmented label={f.label} showLabel value={String(x ?? '')} onValue={up} options={opts} />;
      case 'number': return <NumberField {...p} unit={f.unit} min={f.min} max={f.max} step={f.step} value={x as number | null} onValue={up} />; case 'switch': return <Switch label={f.label} detail={f.hint} value={Boolean(x)} onValue={up} />;
      case 'links': return <><LinksEditor links={x as Link[]} onLinks={up} />{e && <Err>{e}</Err>}</>; case 'money': return <AmountField {...p} value={x as number | null} onValue={up} />; case 'tags': return <TagsField label={f.label} hint={typeof f.hint === 'string' ? f.hint : undefined} value={x as string[]} suggest={f.suggest?.()} onValue={up} />; case 'steps': return <StepsField label={f.label} add={f.placeholder} ticks={f.ticks} value={x as Step[]} onValue={up} />; case 'about': return <AboutField value={x as EvidenceRef[]} types={f.types} not={o.id} onValue={up} />; case 'files': return <FilesField label={f.label} ids={x as string[]} onIds={up} />;
      case 'fx': return <FxField value={x as Fx | undefined} onValue={(fx, paise) => change({ [f.key]: fx, ...(paise ? { amount: paise } : {}) })} />; case 'custom': return <>{f.render?.(v, change)}{e && <Err>{e}</Err>}</>;
      default: return <><TextField {...p} auto={i === 0} value={String(x ?? '')} placeholder={f.placeholder} onValue={up} onEnter={() => void submit()} />{f.suggest && !x && f.suggest().length > 0 && <div class="chips">{f.suggest().slice(0, 6).map(s => <button type="button" class="chip" onClick={() => up(s)}>{s}</button>)}</div>}{f.mic && <MicButton onText={t => up(x ? `${String(x)} ${t}` : t)} />}</>;
    }
  };
  const main = o.fields.filter(f => !f.more), extra = o.fields.filter(f => f.more);
  return <Sheet title={o.title} dirty={form.dirty} onClose={close} footer={<>{old && !o.noDelete && <Button kind="danger" onClick={() => void trySave(store.remove(o.id!), 'Moved to the bin.').then(e => (e ? setErr({ key: '', text: e }) : close()))}>Delete</Button>}<Button kind="main" onClick={() => void submit()}>{old ? 'Save' : 'Add'}</Button></>}>
    {o.note}{form.restored && !old && <p class="small muted" role="status">This is what you were typing last time.</p>}{main.map((f, i) => <div key={f.key} class="stack-s">{draw(f, i)}</div>)}{extra.length > 0 && <More open={Boolean(old) && extra.some(f => { const x = v[f.key]; return Array.isArray(x) ? x.length > 0 : Boolean(x); })}>{extra.map(f => <div key={f.key} class="stack-s">{draw(f, 1)}</div>)}</More>}
    {err && err.key === '' && <Err>{err.text}</Err>}{old && <a class="link" href={href(`history/${o.id}`)} onClick={closeSheet}>Earlier versions</a>}</Sheet>;
}
