// Checks the finished files: first load at most 180 KB, only allowed addresses, no test code, a strict content policy.
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AI } from './check-source.mjs';
const dir = process.argv[2] ?? 'dist', LIMIT = 180 * 1024;
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dir), html = readFileSync(join(dir, 'index.html'), 'utf8').replaceAll('&#39;', "'"), js = files.filter(f => f.endsWith('.js'));
let bad = 0; const say = m => { console.error('✗ ' + m); bad++; };

const first = [...html.matchAll(/(?:src|href)="\/jarvis\/([^"]+\.js)"/g)].map(m => join(dir, m[1]));
const size = first.reduce((s, f) => s + gzipSync(readFileSync(f)).length, 0);
if (!first.length) say('no first script found');
if (size > LIMIT) say(`first load is ${(size / 1024).toFixed(1)} KB, more than 180 KB`);

// Addresses the app may contact, then names that only appear as text inside libraries.
export const ALLOWED = ['firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'securetoken.googleapis.com', 'apis.google.com', 'accounts.google.com'];
const TEXT_ONLY = ['www.w3.org', 'drive.google.com', 'docs.google.com', 'console.firebase.google.com', 'console.cloud.google.com', 'github.com', 'ritangkar.github.io', 'firebase.google.com', 'dexie.org', 'bit.ly', 'tinyurl.com', 'preactjs.com', 'goo.gl', 'example.com', 'www.googleapis.com', 'localhost', 'www.google.com', 'www.gstatic.com', 'staging-identitytoolkit.sandbox.googleapis.com', 'staging-securetoken.sandbox.googleapis.com', 'firebaseinstallations.googleapis.com', 'errors.preactjs.com', 'raw.githubusercontent.com', 'firebaselogging-pa.googleapis.com', 'openjsf.org', 'npms.io', 'lodash.com', 'opensource.org', 'www.apache.org', 'developers.google.com', 'g.co', '…', 'www.googletagmanager.com', 'securetoken.google.com'];
const seen = new Set();
for (const f of js) { const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,}|localhost)/gi)) seen.add(m[1].toLowerCase());
  // Firebase's own list of package labels names its AI package. The package itself is not in the app.
  if (AI.test(t.replace('"@firebase/ai":`fire-vertex`', ''))) say(`${f}: AI library or address`);
  if (process.argv[3] !== '--test' && /__jarvisTest|connectFirestoreEmulator\(\w+,\w+\.split|OWNER_UID.{0,3}ownerUid/.test(t)) say(`${f}: test code in the published app`); }
for (const h of seen) if (!ALLOWED.includes(h) && !TEXT_ONLY.includes(h) && !h.endsWith('.firebaseapp.com')) say(`unknown address in the app: ${h}`);

const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
if (!csp) say('no content policy');
else for (const need of ["default-src 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'none'"]) if (!csp.includes(need)) say(`content policy lacks ${need}`);
if (csp && /unsafe-(inline|eval)|\*/.test(csp)) say('content policy is too open');
if (/<script(?![^>]*src=)/.test(html)) say('inline script in index.html');
const total = files.reduce((s, f) => s + statSync(f).size, 0);
console.log(bad ? `${bad} problem(s)` : `✓ first load ${(size / 1024).toFixed(1)} KB of 180, ${files.length} files, ${(total / 1048576).toFixed(2)} MB`);
process.exit(bad ? 1 : 0);
