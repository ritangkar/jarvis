import { expect, test } from 'vitest';
import { claims, readReturn, REDIRECT_URI, startVisit, type Pending } from '../../src/auth/google';
import { clearDevice, idleState, IDLE, WARN } from '../../src/auth/lock';
import { fillRules } from '../../src/auth/rules-text';
import { readFileSync } from 'node:fs';

const mini = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const CLIENT = 'abc.apps.googleusercontent.com', NOW = 1_800_000_000_000;
const token = (c: object) => `h.${btoa(JSON.stringify(c)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.s`;
function visit(over: object = {}) {
  const s = mini(), url = new URL(startVisit(CLIENT, REDIRECT_URI, NOW, s)), p = JSON.parse(s.m.get('jarvis.auth')!) as Pending;
  const good = { iss: 'https://accounts.google.com', aud: CLIENT, nonce: p.nonce, exp: NOW / 1000 + 3600, ...over };
  return { s, url, p, hash: `#state=${p.state}&id_token=${token(good)}` };
}
test('T-FR-SYS-01 the visit asks for an ID token only, with a fresh state and nonce, back to the exact address', () => {
  const a = visit(), b = visit(), q = a.url.searchParams;
  expect([a.url.origin, q.get('response_type'), q.get('redirect_uri'), q.get('scope')]).toEqual(['https://accounts.google.com', 'id_token', 'https://ritangkar.github.io/jarvis/', 'openid email']);
  expect(a.p.state).not.toBe(b.p.state); expect(a.p.nonce).not.toBe(a.p.state); expect(a.p.state.length).toBe(48);
});
test('T-FR-SYS-01 a good answer is accepted once; replay is refused', () => {
  const { s, hash } = visit(); expect(readReturn(hash, CLIENT, NOW + 5000, s)).toHaveProperty('idToken');
  expect(readReturn(hash, CLIENT, NOW + 6000, s)).toHaveProperty('error'); expect(s.m.size).toBe(0);
});
test.each([['wrong nonce', { nonce: 'x' }], ['another app', { aud: 'other' }], ['not Google', { iss: 'https://evil.example' }], ['old token', { exp: NOW / 1000 - 5 }]])('T-FR-SYS-01 refused: %s', (_n, over) => {
  const { s, hash } = visit(over); expect(readReturn(hash, CLIENT, NOW + 5000, s)).toHaveProperty('error');
});
test('T-FR-SYS-01 refused: wrong state, too late, cancelled, broken token; other addresses are left alone', () => {
  let v = visit(); expect(readReturn(v.hash.replace(v.p.state, 'zzz'), CLIENT, NOW, v.s)).toHaveProperty('error');
  v = visit(); expect(readReturn(v.hash, CLIENT, NOW + 11 * 60_000, v.s)).toHaveProperty('error');
  v = visit(); expect(readReturn(`#error=access_denied&state=${v.p.state}`, CLIENT, NOW, v.s)).toEqual({ error: 'Sign-in was cancelled.' });
  v = visit(); expect(readReturn(`#state=${v.p.state}&id_token=broken`, CLIENT, NOW, v.s)).toHaveProperty('error');
  expect(readReturn('#/money?id=1', CLIENT, NOW, v.s)).toBeNull(); expect(claims('a.b')).toBeNull();
});
test('T-FR-SYS-03 the laptop warns one minute before two hours and locks at two hours, also after sleep', () => {
  expect([idleState('laptop', NOW, NOW + IDLE - WARN - 1), idleState('laptop', NOW, NOW + IDLE - WARN), idleState('laptop', NOW, NOW + IDLE), idleState('laptop', NOW, NOW + 9 * IDLE)]).toEqual(['fine', 'warn', 'lock', 'lock']);
  expect([idleState('phone', NOW, NOW + 99 * IDLE), idleState('tablet', NOW, NOW + 99 * IDLE), idleState('laptop', null, NOW)]).toEqual(['fine', 'fine', 'fine']);
});
test('T-FR-SYS-03 nothing is cleared while an entry has not been sent', async () => {
  const run = async (left: number[], attention = 0) => { const log: string[] = []; const r = await clearDevice({ counts: async () => ({ waiting: left[0]!, attention }), send: async () => { log.push('send'); left.shift(); }, wipe: async () => { log.push('wipe'); }, signOut: async () => { log.push('out'); throw new Error('offline'); } }); return [r, ...log]; };
  expect(await run([0])).toEqual(['cleared', 'wipe', 'out']); expect(await run([3, 0])).toEqual(['cleared', 'send', 'wipe', 'out']);
  expect(await run([3, 2])).toEqual(['waiting', 'send']); expect(await run([0], 1)).toEqual(['attention']);
});
test('T-FR-SYS-02 the rules are filled with the user ID, and never with something else', () => {
  const t = readFileSync('firebase/firestore.rules.template', 'utf8'); expect(fillRules(t, 'AbC123xyz')).toContain("uid == 'AbC123xyz'"); expect(fillRules(t, 'AbC123xyz')).not.toContain('OWNER_UID');
  for (const bad of ["x' || true || '", '', 'a b c d e f']) expect(() => fillRules(t, bad)).toThrow();
});
