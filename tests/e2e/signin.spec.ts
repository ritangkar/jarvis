import { expect, settled, test, type World } from './help';
const notes = (w: World): string[] => [...w.cloud.set('main').values()].filter(r => r.type === 'note').map(r => (r.data as { text: string }).text);

const add = async (p: import('@playwright/test').Page, t: string) => { await p.getByLabel('Write anything').fill(t); await p.getByRole('button', { name: 'Add test entry' }).click(); };

test('T-FR-SYS-01 sign in, say which device, sign out', async ({ world }) => {
  const p = await world.device({ signedIn: false, kind: 'phone' }); await p.addInitScript(() => localStorage.setItem('jarvis.device', '{"id":"dev_new"}'));
  await p.goto('#/test'); await expect(p.getByRole('heading', { level: 1 })).toContainText('Jarvis');
  await p.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('What is this device?');
  await p.getByRole('radio', { name: 'Phone' }).click(); await p.getByRole('button', { name: 'Continue' }).click();
  await expect(p.getByText('Connected')).toBeVisible();
  await p.getByRole('button', { name: 'Sign out' }).click();
  await expect(p.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
});
test('T-FR-SYS-04 T-FR-SYS-05 offline entry waits, then reaches the other device', async ({ world }) => {
  const a = await world.device(), b = await world.device({ kind: 'laptop' });
  await a.goto('#/test'); await b.goto('#/test'); await expect(a.getByText('Connected')).toBeVisible(); await expect(b.getByText('Connected')).toBeVisible();
  await settled(a); await a.context().setOffline(true); await add(a, 'Written offline');
  await expect(a.getByText('Saved here, waiting to sync')).toBeVisible(); await expect(a.getByText('Waiting (1)')).toBeVisible();
  expect(notes(world)).toEqual([]);
  await a.context().setOffline(false); await expect(a.getByText('Synced · this device')).toBeVisible();
  await b.getByRole('button', { name: 'Sync now' }).click(); await expect(b.getByText('Written offline')).toBeVisible(); await expect(b.getByText('another device')).toBeVisible();
});
test('T-FR-SYS-02 a refused account sees set-up and no records', async ({ world }) => {
  world.cloud.fault = () => 'refused';
  const p = await world.device({ signedIn: false }); await p.goto('#/test'); await p.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Finish set-up'); await expect(p.getByText('belongs to someone else')).toBeVisible();
  await p.getByText('Show the rules').click(); const rules = await p.getByLabel('Security rules').inputValue();
  expect(rules).toContain("uid == 'testOwner1'"); expect(rules).not.toContain('OWNER_UID');
  world.cloud.fault = () => 'none'; await p.getByRole('button', { name: 'Check again' }).click(); await expect(p.getByText('Connected')).toBeVisible();
});
test('T-FR-SYS-03 a laptop locks after two hours, also after sleep, and clears the device', async ({ world }) => {
  const p = await world.device({ kind: 'laptop' }); await p.goto('#/test'); await expect(p.getByText('Connected')).toBeVisible(); await add(p, 'Private words'); await expect(p.getByText('Synced · this device')).toBeVisible();
  await p.clock.fastForward('01:59:10'); await expect(p.getByText('Jarvis will lock in one minute.')).toBeVisible(); await p.getByRole('button', { name: 'Stay signed in' }).click();
  await p.clock.fastForward('02:00:20'); // the lid was closed
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Jarvis is locked'); await expect(p.getByText('removed from this device')).toBeVisible(); await expect(p.getByRole('button', { name: 'Continue with Google' })).toBeEnabled(); await p.waitForLoadState('load');
  expect(await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).not.toContain('jarvis-v1');
  await expect(p.locator('body')).not.toContainText('Private words');
  await p.getByRole('button', { name: 'Continue with Google' }).click(); await expect(p.getByText('Private words')).toBeVisible();
});
test('T-FR-SYS-03 a lock with waiting entries keeps them until they are sent', async ({ world }) => {
  const p = await world.device({ kind: 'laptop' }); await p.goto('#/test'); await expect(p.getByText('Connected')).toBeVisible();
  await settled(p); await p.context().setOffline(true); await add(p, 'Not sent yet'); await p.clock.fastForward('02:01:00');
  await expect(p.getByText('1 entry still waiting to sync')).toBeVisible(); expect(await p.content()).not.toContain('Not sent yet');
  await p.context().setOffline(false); await expect(p.getByText('removed from this device')).toBeVisible();
  expect(notes(world)).toEqual(['Not sent yet']);
});
test('T-FR-SYS-03 a phone stays signed in', async ({ world }) => {
  const p = await world.device(); await p.goto('#/test'); await expect(p.getByText('Connected')).toBeVisible(); await p.clock.fastForward('30:00:00'); await expect(p.getByRole('heading', { level: 1 })).toContainText('Test page');
});
