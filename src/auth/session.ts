// What the app needs from sign-in, so screens and tests never depend on Firebase itself.
import { readLocal } from './local';
import type { Cloud } from '../data/cloud';
export interface AuthPort {
  /** The signed-in user's ID as Firebase remembers it, or null. */
  current(): Promise<string | null>;
  popup(): Promise<string>;
  withToken(idToken: string): Promise<string>;
  signOut(): Promise<void>;
  /** A fresh Google sign-in, asked for before deleting everything. */
  confirmAgain(): Promise<void>;
  deleteAccount(): Promise<void>;
  cloud(uid: string): Cloud;
  message(e: unknown): string;
  configured: boolean;
}
let port: Promise<AuthPort> | null = null;
export function authPort(): Promise<AuthPort> {
  port ??= (async () => {
    if (import.meta.env.MODE === 'test') { const t = await (await import('../dev/test-port')).testPort(); if (t) return t; }
    return (await import('./firebase')).createFirebase({ prepareWindow: !readLocal('session') });
  })();
  port.catch(() => { port = null; }); // offline before the file was cached: try again next time
  return port;
}
