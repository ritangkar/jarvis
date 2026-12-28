// A real update of the offline copy: the test build is served from its own small server, then changed.
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test } from './help';
const TYPE: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
test('T-FR-SYS-13 T-NFR-09 an update is offered, never taken over an open form, and used when the user says so', async ({ browser }) => {
  const dir = mkdtempSync(join(tmpdir(), 'jarvis-update-')); cpSync('dist-test', dir, { recursive: true });
  const server = createServer((q, r) => { const p = new URL(q.url!, 'http://x').pathname.replace(/^\/jarvis\//, '') || 'index.html'; try { const b = readFileSync(join(dir, p)); r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'text/plain', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end(); } }); await new Promise<void>(ok => server.listen(0, '127.0.0.1', ok));
  const c = await browser.newContext({ serviceWorkers: 'allow', reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }); await c.addInitScript(() => { (globalThis as { __jarvisTest?: unknown }).__jarvisTest = { uid: 'testOwner1' }; if (!localStorage.getItem('test.seeded')) { localStorage.setItem('test.seeded', '1'); localStorage.setItem('jarvis.device', '{"id":"dev_u","kind":"phone"}'); localStorage.setItem('jarvis.session', '"testOwner1"'); localStorage.setItem('jarvis.testAuth', 'testOwner1'); } });
  try {
    const p = await c.newPage(), url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/jarvis/`; await p.goto(url); await expect(p.getByRole('heading', { level: 1 })).toContainText('Welcome to Jarvis.'); await p.evaluate(() => navigator.serviceWorker.ready.then(() => {})); await p.waitForTimeout(300); await p.reload(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Welcome'); await expect.poll(() => p.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    appendFileSync(join(dir, 'sw.js'), '\n// a newer version'); await p.evaluate(() => { (window as unknown as { mark: number }).mark = 1; document.dispatchEvent(new Event('visibilitychange')); }); const bar = p.getByText('Update ready.'), use = p.getByRole('button', { name: 'Use it now', includeHidden: true }); await expect(bar).toBeVisible({ timeout: 10_000 }); const mark = () => p.evaluate(() => (window as unknown as { mark?: number }).mark ?? 0).catch(() => -1);
    await p.getByRole('group', { name: 'Quick log' }).getByRole('button', { name: 'Task' }).click(); await p.getByLabel('What needs doing?').fill('Half a thought'); await expect(use).toBeDisabled(); await p.waitForTimeout(500); expect(await mark()).toBe(1); await expect(p.getByLabel('What needs doing?')).toHaveValue('Half a thought'); await p.getByRole('button', { name: 'Close' }).click(); await p.getByRole('button', { name: 'Discard' }).click(); await use.click(); await expect.poll(mark).toBe(0); await expect(p.getByRole('heading', { level: 1 })).toContainText('Welcome'); await expect(bar).toHaveCount(0);
  } finally { await c.close(); server.close(); rmSync(dir, { recursive: true, force: true }); }
});
