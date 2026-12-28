// Runs the real security rules in Google's emulator (13-Data-Model, section 5).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { fillRules } from '../../src/auth/rules-text';
import { TYPES, type RecType } from '../../src/data/schema.gen';
import { SAMPLES } from '../samples';

const OWNER = 'ownerUid123', OTHER = 'otherUid456', template = readFileSync('firebase/firestore.rules.template', 'utf8');
let env: RulesTestEnvironment;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-jarvis', firestore: { host: '127.0.0.1', port: 8085, rules: fillRules(template, OWNER) } }); });
afterAll(async () => { await env.cleanup(); });
const as = (uid: string | null) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const path = (id: string, uid = OWNER, set = 'main') => `owners/${uid}/sets/${set}/records/${id}`;
const env0 = (type: string, data: unknown, o: Record<string, unknown> = {}) => ({ id: 'r1', type, v: 1, day: '2027-01-08', createdAt: 1000, editedAt: 2000, editedBy: 'dev', syncedAt: serverTimestamp(), opId: 'op1', deletedAt: null, data, ...o });
const seed = (p: string, d: Record<string, unknown>) => env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), p), d); });
const state = (o = {}) => seed(`owners/${OWNER}/meta/state`, { schema: 1, activeSet: 'main', deleting: false, changedAt: new Date(), ...o });
beforeEach(async () => { await env.clearFirestore(); await state(); });

describe('FR-SYS-02 NFR-03: every type', () => {
  test.each(Object.keys(TYPES) as RecType[])('%s: the owner may, nobody else may, and the shape is checked', async type => {
    const d = SAMPLES[type], own = doc(as(OWNER), path('r1'));
    await assertSucceeds(setDoc(own, env0(type, d))); await assertSucceeds(getDoc(own));
    await assertSucceeds(setDoc(own, env0(type, d, { editedAt: 3000, opId: 'op2' })));
    for (const who of [null, OTHER]) {
      const db = as(who), r = doc(db, path('r1'));
      await assertFails(getDoc(r)); await assertFails(getDocs(collection(db, `owners/${OWNER}/sets/main/records`)));
      await assertFails(setDoc(doc(db, path('r2')), env0(type, d, { id: 'r2' }))); await assertFails(setDoc(r, env0(type, d, { editedAt: 4000 }))); await assertFails(deleteDoc(r));
    }
    await assertFails(setDoc(doc(as(OWNER), path('r3')), env0(type, { ...d, surprise: 1 }, { id: 'r3' })));
    for (const f of TYPES[type].required) { const { [f]: _gone, ...rest } = d as Record<string, unknown>; await assertFails(setDoc(doc(as(OWNER), path('r3')), env0(type, rest, { id: 'r3' }))); }
  });
});
/** A value of the right kind for every field a type has: the largest shape Firestore ever has to check in one write. */
const VALUE: Record<string, unknown> = { short: 'x', text: 'x', blob: 'x', date: '2027-01-08', time: '10:00', month: '2027-01', id: 'x_1', bool: true, int: 5, num: 1.5, links: [], strs: ['x'] };
test.each(Object.keys(TYPES) as RecType[])('V3-RULES NFR-03: %s with every field filled stays under the limit of steps', async type => {
  const full = { ...Object.fromEntries(Object.entries(TYPES[type].kinds).map(([f, k]) => [f, VALUE[k] ?? {}])), ...SAMPLES[type] }; await assertSucceeds(setDoc(doc(as(OWNER), path('r1')), env0(type, full)));
  await assertSucceeds(setDoc(doc(as(OWNER), path('r1')), env0(type, full, { editedAt: 3000, opId: 'op2' })));
});
test('FR-SYS-02: another account is refused on its own path too', async () => {
  await assertFails(setDoc(doc(as(OTHER), path('r1', OTHER)), env0('task', SAMPLES.task))); await assertFails(getDoc(doc(as(OTHER), `owners/${OTHER}/meta/state`)));
  await assertFails(setDoc(doc(as(OTHER), 'anything/else'), { a: 1 })); await assertFails(setDoc(doc(as(OWNER), 'anything/else'), { a: 1 }));
});
test('FR-SYS-02: the rules before set-up refuse everyone', async () => {
  const raw = await initializeTestEnvironment({ projectId: 'demo-raw', firestore: { host: '127.0.0.1', port: 8085, rules: template } });
  await assertFails(getDoc(doc(raw.authenticatedContext(OWNER).firestore(), `owners/${OWNER}/meta/state`))); await raw.cleanup();
});
describe('NFR-03: bad envelopes and values', () => {
  const bad: [string, RecType | "nope", object, Record<string, unknown>][] = [
    ['unknown type', 'nope', {}, {}], ['client-made syncedAt', 'task', {}, { syncedAt: new Date() }], ['bad date', 'task', {}, { day: '8 Jan' }], ['id differs from path', 'task', {}, { id: 'zz' }],
    ['extra envelope field', 'task', {}, { extra: 1 }], ['far future edit', 'task', {}, { editedAt: Date.now() + 3 * 864e5 }], ['decimal money', 'txn', { amount: 10.5 }, {}], ['negative money', 'txn', { amount: -100 }, {}],
    ['zero money', 'txn', { amount: 0 }, {}], ['decimal balance', 'account', { opening: 1.5 }, {}], ['negative budget', 'budget', { limit: -1 }, {}], ['decimal bill', 'bill', { amount: 1.5 }, {}], ['text loan', 'debt', { opening: '5' }, {}],
    ['zero goal', 'savingsGoal', { target: 0 }, {}], ['picture too large', 'image', { b64: 'A'.repeat(280001) }, {}], ['unknown capability status', 'capability', { status: 'great' }, {}],
  ];
  test.each(bad)('%s is refused', async (_n, type, data, over) => { await assertFails(setDoc(doc(as(OWNER), path('r1')), env0(type, { ...(SAMPLES as any)[type], ...data }, over))); });
  test('a negative adjustment is allowed, and a picture at the limit', async () => {
    await assertSucceeds(setDoc(doc(as(OWNER), path('r1')), env0('txn', { kind: 'adjustment', amount: -900, to: 'a' })));
    await assertSucceeds(setDoc(doc(as(OWNER), path('r2')), env0('image', { ...SAMPLES.image, b64: 'A'.repeat(280000) }, { id: 'r2' })));
  });
  test('type and createdAt never change', async () => {
    await setDoc(doc(as(OWNER), path('r1')), env0('task', SAMPLES.task));
    await assertFails(setDoc(doc(as(OWNER), path('r1')), env0('task', SAMPLES.task, { createdAt: 5 }))); await assertFails(setDoc(doc(as(OWNER), path('r1')), env0('list', SAMPLES.list)));
  });
});
describe('FR-SYS-09 FR-SYS-10: removing for good', () => {
  const del = () => deleteDoc(doc(as(OWNER), path('r1')));
  test('live refused, binned allowed', async () => { await seed(path('r1'), env0('task', SAMPLES.task)); await assertFails(del()); await seed(path('r1'), env0('task', SAMPLES.task, { deletedAt: 5 })); await assertSucceeds(del()); });
  test('allowed in an old set and during account deletion', async () => {
    await seed(path('r1'), env0('task', SAMPLES.task)); await state({ activeSet: 'r2' }); await assertSucceeds(del());
    await seed(path('r1'), env0('task', SAMPLES.task)); await state({ deleting: true }); await assertSucceeds(del());
  });
  test('the pointer can go only while deleting', async () => { const m = () => deleteDoc(doc(as(OWNER), `owners/${OWNER}/meta/state`)); await assertFails(m()); await state({ deleting: true }); await assertSucceeds(m()); });
});
describe('FR-SYS-14: old versions', () => {
  const v = (id: string, o = {}) => ({ opId: id, recId: 'r1', type: 'txn', editedAt: Date.now(), editedBy: 'dev', syncedAt: serverTimestamp(), reason: 'edit', before: { a: 1 }, ...o });
  const at = (id: string, uid: string | null = OWNER) => doc(as(uid), `owners/${OWNER}/sets/main/versions/${id}`);
  test('can be added, never edited, and removed only after a year', async () => {
    await assertSucceeds(setDoc(at('o1'), v('o1'))); await assertFails(setDoc(at('o1'), v('o1', { reason: 'undo' }))); await assertFails(deleteDoc(at('o1')));
    await seed(`owners/${OWNER}/sets/main/versions/o2`, v('o2', { editedAt: Date.now() - 366 * 864e5 })); await assertSucceeds(deleteDoc(at('o2')));
    for (const who of [null, OTHER]) { await assertFails(getDoc(at('o1', who))); await assertFails(setDoc(at('o9', who), v('o9'))); }
    await assertFails(setDoc(at('o3'), v('o3', { reason: 'other' }))); await assertFails(setDoc(at('o4'), v('o4', { extra: 1 })));
  });
});
test('13 s5.7: one transaction may hold 100 records and 100 versions', async () => {
  const db = as(OWNER);
  await assertSucceeds(runTransaction(db, async tx => {
    for (let i = 0; i < 100; i++) await tx.get(doc(db, path(`t${i}`)));
    for (let i = 0; i < 100; i++) {
      tx.set(doc(db, path(`t${i}`)), env0('txn', SAMPLES.txn, { id: `t${i}` }));
      tx.set(doc(db, `owners/${OWNER}/sets/main/versions/v${i}`), { opId: `v${i}`, recId: `t${i}`, type: 'txn', editedAt: 5, editedBy: 'dev', syncedAt: serverTimestamp(), reason: 'edit', before: null });
    }
  }));
});
test('10 s8.2: a restore batch of 200 records is allowed, and removing 200 from an old set', async () => {
  const db = as(OWNER), b = writeBatch(db); for (let i = 0; i < 200; i++) b.set(doc(db, path(`t${i}`, OWNER, 'r2')), env0('importReport', SAMPLES.importReport, { id: `t${i}` })); await assertSucceeds(b.commit());
  const d = writeBatch(db); for (let i = 0; i < 200; i++) d.delete(doc(db, path(`t${i}`, OWNER, 'r2'))); await assertSucceeds(d.commit());
});
test('13 s5.8: OWNER_UID never survives filling in', () => { expect(fillRules(template, OWNER)).not.toContain('OWNER_UID'); expect(() => fillRules(template, "x' || true")).toThrow(); });
