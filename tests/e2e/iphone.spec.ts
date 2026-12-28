// The installed iPhone app, imitated: full-page visit to Google and back. Google is a stand-in. A real iPhone is still needed.
import { devices } from '@playwright/test';
import { expect, test } from './help';
const { defaultBrowserType: _d, ...phone } = devices['iPhone 15']!;
const b64 = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');
test.describe('installed iPhone app', () => {
  for (const [name, change, good] of [['comes back signed in', {}, true], ['a wrong nonce is refused', { nonce: 'other' }, false]] as const)
    test(`T-FR-SYS-01 T-FR-SYS-13 ${name}`, async ({ world }) => {
      const p = await world.device({ signedIn: false, kind: 'phone', width: phone.viewport.width, height: phone.viewport.height, touch: true, clock: false }), c = p.context();
      await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
      let asked: URL | null = null;
      await c.route('https://accounts.google.com/**', async r => {
        asked = new URL(r.request().url()); const q = asked.searchParams, token = `h.${b64({ iss: 'https://accounts.google.com', aud: q.get('client_id'), nonce: q.get('nonce'), exp: Math.floor(Date.now() / 1000) + 3600, ...change })}.s`;
        await r.fulfill({ contentType: 'text/html', body: `<script>location.replace('http://127.0.0.1:4173/jarvis/#state=${q.get('state')}&id_token=${token}')</script>` });
      });
      await p.goto(''); await p.getByRole('button', { name: 'Continue with Google' }).tap();
      if (good) { await expect(p.getByRole('heading', { level: 1 })).toContainText('Welcome to Jarvis'); await p.evaluate(() => { location.hash = '#/test'; }); await expect(p.getByText('Connected')).toBeVisible(); } else await expect(p.getByText('could not be checked')).toBeVisible();
      expect(asked!.searchParams.get('redirect_uri')).toBe('https://ritangkar.github.io/jarvis/'); expect(asked!.searchParams.get('response_type')).toBe('id_token');
      expect(p.url()).not.toContain('id_token'); expect(await p.evaluate(() => localStorage.getItem('jarvis.auth'))).toBeNull();
      if (good) { await expect(p.getByText('Opened from the icon')).toBeVisible(); await p.reload(); await expect(p.getByText('Connected')).toBeVisible(); }
    });
});
test('T-FR-SYS-10 installed app: the fresh sign-in before deleting is a visit to Google, and comes back to the same page', async ({ world }) => {
  const p = await world.device({ width: 390, height: 844, touch: true, clock: false }), c = p.context(); await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true })); let visits = 0;
  await c.route('https://accounts.google.com/**', async r => { visits++; const q = new URL(r.request().url()).searchParams, token = `h.${b64({ iss: 'https://accounts.google.com', aud: q.get('client_id'), nonce: q.get('nonce'), exp: Math.floor(Date.now() / 1000) + 3600 })}.s`; await r.fulfill({ contentType: 'text/html', body: `<script>location.replace('http://127.0.0.1:4173/jarvis/#state=${q.get('state')}&id_token=${token}')</script>` }); });
  await p.goto('#/erase'); await p.getByRole('button', { name: 'Continue with Google' }).tap(); await expect(p.getByText('You are signed in again. One step is left.')).toBeVisible(); await expect(p.getByText('Confirmed.')).toBeVisible(); expect(visits).toBe(1); expect(p.url()).toMatch(/#\/erase$/); await p.reload(); await expect(p.getByRole('button', { name: 'Continue with Google' })).toBeVisible(); // only a sign-in of this very run counts
});
