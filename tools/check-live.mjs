// Tests the published page against the real Google and Firebase settings, as far as possible without an account.
// Reads only. Prints results, never a value or an address with a value in it.
import { chromium, devices, webkit } from '@playwright/test';
const APP = 'https://ritangkar.github.io/jarvis/', { FIREBASE_API_KEY: KEY, FIREBASE_PROJECT_ID: PROJECT, GOOGLE_WEB_CLIENT_ID: CLIENT, FIREBASE_AUTH_DOMAIN: DOMAIN } = process.env;
const BOX = 'input[type=email], input[name=identifier], #identifierId';
let bad = 0; const say = (ok, what, more = '') => { if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${what}${more ? ': ' + more : ''}`); };
const attempt = async (what, fn) => { try { await fn(); } catch (e) { say(false, what, `${e.name} ${String(e.message).split('\n')[0].replace(/https?:\S+/g, '(address)').slice(0, 160)}`); } };
/** Google puts its reason, for example redirect_uri_mismatch, in an "authError" part of the address. */
const googleError = u => { const raw = new URL(u).searchParams.get('authError'); if (!raw && !u.includes('/oauth/error')) return ''; const t = Buffer.from(decodeURIComponent(raw ?? ''), 'base64').toString('latin1'); return t.match(/[a-z]+(_[a-z]+)+/)?.[0] ?? 'unknown error'; };

await attempt('Firebase settings', async () => {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects?key=${KEY}`, { headers: { referer: APP } }), j = await r.json();
  say(r.ok, 'Firebase accepts the API key', r.ok ? '' : String(j.error?.status)); if (r.ok) say(j.authorizedDomains?.includes('ritangkar.github.io'), 'ritangkar.github.io is an authorised domain (guide B3.7)');
  const g = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json', referer: APP }, body: JSON.stringify({ providerId: 'google.com', continueUri: APP }) }), k = await g.json();
  say(g.ok && !!k.authUri, 'Google sign-in is switched on (guide B3)', g.ok ? '' : String(k.error?.message).split(' ')[0]);
  if (k.authUri) say(new URL(k.authUri).searchParams.get('client_id') === CLIENT, 'the Web client ID is the one Firebase uses');
});
await attempt('Database', async () => {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/owners/nobody/meta/state`);
  say(r.status === 403, 'the database exists and refuses someone who is not signed in', r.status === 403 ? '' : `answer ${r.status}${r.status === 404 ? ', so it is missing or open' : ''}`);
});
// Asks Google about each address it must send people back to. The names below hold no value.
for (const [what, uri, type] of [['the app address, for the installed app (guide B4)', APP, 'id_token'], ['the app address without its last slash', APP.slice(0, -1), 'id_token'], ['the Firebase address …/__/auth/handler, for the browser window', `https://${DOMAIN}/__/auth/handler`, 'code'], ['the same on web.app', `https://${PROJECT}.web.app/__/auth/handler`, 'code'], ['localhost', 'http://localhost', 'code']]) await attempt(what, async () => {
  const q = new URLSearchParams({ client_id: CLIENT, redirect_uri: uri, response_type: type, scope: 'openid email', nonce: 'check', state: 'check', prompt: 'select_account' });
  const r = await fetch(`https://accounts.google.com/o/oauth2/v2/auth?${q}`), err = googleError(r.url), needed = /B4|browser window/.test(what);
  if (needed) say(!err, `Google may send people back to ${what}`, err); else console.log(`  note: ${what}: ${err || 'approved'}`);
});
console.log(`  note: the Firebase address belongs to ${DOMAIN === `${PROJECT}.firebaseapp.com` ? 'this project' : 'another project or a different ending'}`);
for (const [name, engine] of [['Safari engine', webkit], ['Chrome engine', chromium]]) for (const installed of [true, false]) {
  const what = `${name}, iPhone size, ${installed ? 'opened from the icon' : 'in the browser'}`;
  await attempt(what, async () => {
    const b = await engine.launch(); try {
      const { defaultBrowserType: _d, ...phone } = devices['iPhone 15']; const c = await b.newContext(phone);
      if (installed) await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
      const p = await c.newPage(); const broken = []; p.on('console', m => { if (p.url().startsWith(APP) && /Content Security Policy/i.test(m.text())) broken.push(m.text().match(/'([a-z-]+)[ ']/)?.[1] ?? 'policy'); });
      await p.goto(APP); const go = p.getByRole('button', { name: 'Continue with Google' }); await go.waitFor(); await p.waitForTimeout(4000);
      let g = p; if (installed) { await go.click(); await p.waitForURL(/accounts\.google\.com/, { timeout: 20000 }); } else { [g] = await Promise.all([p.waitForEvent('popup', { timeout: 20000 }), go.click()]); await g.waitForURL(/accounts\.google\.com/, { timeout: 20000 }); }
      await g.waitForLoadState('domcontentloaded'); await g.locator(BOX).first().waitFor({ timeout: 10000 }).catch(() => {}); const err = googleError(g.url());
      const field = await g.locator(BOX).count() || (await g.getByRole('heading', { name: 'Sign in', exact: true }).count()); say(!err && field > 0, `${what}: Google shows its sign-in page`, err || (field ? '' : `no e-mail box; the page says "${((await g.locator('h1,h2,[role=heading]').allInnerTexts()).join(' / ') || await g.title()).replace(/\S+@\S+|\S+\.(com|app|io)\S*/g, '(…)').slice(0, 160)}"`)); if (broken.length) say(false, `${what}: the content policy blocked something`, [...new Set(broken)].join(', '));
    } finally { await b.close(); }
  });
}
console.log(bad ? `${bad} problem(s)` : 'All live checks passed. Signing in itself still needs a real account and a real phone.'); process.exit(bad ? 1 : 0);
