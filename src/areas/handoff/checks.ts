// Built-in checks: each really tries the thing, on this device, with invented data where data is needed.
import { online, store, sync, today, uid } from '../../app/boot';
import { authPort } from '../../auth/session';
import { safeToSpend } from '../../rules/money';
import { visiblePrompts, snooze } from '../../rules/prompts';
import { loadFoods, foodsReady, searchFoods } from '../body/service';
import { capRecId, type Capability } from './caps';

export interface Result { ok: boolean; note: string }
const rs = (n: number): number => n * 100;
export const CHECKS: Record<string, () => Promise<Result>> = {
  signin: async () => { const id = await (await authPort()).current(); return id && id === uid.value ? { ok: true, note: 'Google still knows this sign-in.' } : { ok: false, note: 'This device is signed out.' }; },
  sync: async () => { if (!online.value || !sync) return { ok: false, note: 'This needs the internet.' }; await sync.run(); const p = sync.phase.value; if (p !== 'idle') return { ok: false, note: `Sync stopped: ${p}.` }; return { ok: store.waiting.value === 0, note: store.waiting.value ? 'Something is still waiting.' : 'Everything went up, and the cloud answered.' }; },
  storage: async () => { const k = 'check', v = String(Math.random()); await store.setKv(k, v); const back = await store.kv<string>(k); await store.setKv(k, null); const s = await navigator.storage?.estimate?.(), free = s?.quota && s.usage !== undefined ? Math.round((s.quota - s.usage) / 1048576) : null; return back === v ? { ok: true, note: `Written and read back${free !== null ? `. About ${free.toLocaleString('en-IN')} MB free` : ''}.` } : { ok: false, note: 'What was written could not be read back.' }; },
  safe: async () => { const r = safeToSpend({ today: '2027-01-23', nextIncome: '2027-02-01', accounts: [{ id: 'b', type: 'bank', everyday: true, opening: rs(40000) }, { id: 'c', type: 'card', opening: rs(-6000) }], txns: [{ kind: 'expense', date: '2027-01-23', amount: rs(500), from: 'b' }], dues: [{ kind: 'bill', amount: rs(8000), due: '2027-01-28', account: 'b' }, { kind: 'loan', amount: rs(3000), due: '2027-01-30', account: 'b' }], goals: [{ planned: rs(5000), contributedThisPeriod: 0, reservedEveryday: 0 }] }); return r.state === 'ok' && r.allowance === rs(2000) && r.safe === rs(1500) ? { ok: true, note: 'The worked example gives ₹2,000, and ₹1,500 after spending ₹500.' } : { ok: false, note: 'The worked example gave another figure.' }; },
  foods: async () => { await loadFoods(); const r = await fetch('/jarvis/foods.json').then(x => x.json()) as unknown[], hit = searchFoods('bhat')[0]?.name; return foodsReady.value && r.length === 1672 && Boolean(hit) ? { ok: true, note: `1,672 foods, and "bhat" finds ${hit}.` } : { ok: false, note: `${r.length} foods instead of 1,672.` }; },
  prompts: async () => { const p = [{ key: 'b', order: 2 }, { key: 'a', order: 1 }], t = today.value, k = visiblePrompts(p, snooze({}, 'a', 1, t, 1), t).map(x => x.key).join(); return visiblePrompts(p, {}, t).map(x => x.key).join() === 'a,b' && k === 'b' ? { ok: true, note: 'In the right order, and a snoozed card stays away.' } : { ok: false, note: 'The order was not right.' }; },
};
/** Runs one check and keeps the outcome in the history. A failure shows at once. */
export async function runCheck(c: Capability): Promise<Result> {
  let r: Result; try { r = await CHECKS[c.check!]!(); } catch (e) { r = { ok: false, note: `It stopped: ${(e as Error).name}.` }; } const id = capRecId(c.id), old = store.find('capability', id)?.data, at = Date.now();
  await store.commit([{ put: { type: 'capability', id, data: { ...(old ?? {}), name: c.name, status: r.ok ? (old?.status === 'failed' || !old ? c.status : old.status) : 'failed', version: __APP_VERSION__, checkedAt: at, checkedBy: 'check', evidence: r.note, userOk: r.ok ? old?.userOk ?? false : false, history: [...(old?.history ?? []), { at, status: r.ok ? 'passed' : 'failed', by: 'check', note: r.note }].slice(-100) } } }]); return r;
}
