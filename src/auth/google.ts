// Sign-in for the installed app (10-Architecture, section 6): a full-page visit to Google that comes back with an ID token.
// Firebase's own redirect does not work on GitHub Pages, because browsers block the storage it needs on another site.
import { readLocal, writeLocal, type Mini } from './local';

export const REDIRECT_URI = 'https://ritangkar.github.io/jarvis/';
const VALID_FOR = 10 * 60_000;
export interface Pending { state: string; nonce: string; at: number }
export type Returned = { idToken: string } | { error: string } | null;

const random = (): string => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');

/** Saves a one-time state and nonce, and gives the address to visit. */
export function startVisit(clientId: string, redirectUri: string, now: number, store: Mini = localStorage): string {
  const p: Pending = { state: random(), nonce: random(), at: now }; writeLocal('auth', p, store);
  const q = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'id_token', scope: 'openid email', nonce: p.nonce, state: p.state, prompt: 'select_account' });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}
export function claims(idToken: string): Record<string, unknown> | null {
  try {
    const b = idToken.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)))) as Record<string, unknown>;
  } catch { return null; }
}
export const isReturn = (hash: string): boolean => /[#&](id_token|error)=/.test(hash) && hash.includes('state=');

/** Checks what Google sent back. The saved values work once only. */
export function readReturn(hash: string, clientId: string, now: number, store: Mini = localStorage): Returned {
  if (!isReturn(hash)) return null;
  const q = new URLSearchParams(hash.replace(/^#\/?/, '')), p = readLocal<Pending>('auth', store); writeLocal('auth', null, store);
  if (!p || q.get('state') !== p.state) return { error: 'This sign-in did not start here. Please try again.' };
  if (now - p.at > VALID_FOR) return { error: 'The sign-in took too long. Please try again.' };
  if (q.get('error')) return { error: q.get('error') === 'access_denied' ? 'Sign-in was cancelled.' : 'Google could not sign you in. Please try again.' };
  const idToken = q.get('id_token') ?? '', c = claims(idToken);
  if (!c || c.nonce !== p.nonce || c.aud !== clientId || !['https://accounts.google.com', 'accounts.google.com'].includes(String(c.iss)) || Number(c.exp) * 1000 <= now) return { error: 'Google sent an answer that could not be checked. Please try again.' };
  return { idToken };
}
