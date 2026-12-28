import { expect, noSideScroll, test } from './help';
test('T-FR-SYS-09 T-FR-SYS-14 bin, restore, old versions and undo of a restore', async ({ world }) => {
  const p = await world.device(); await p.goto('#/test'); await p.getByLabel('Write anything').fill('Blue paint'); await p.getByRole('button', { name: 'Add test entry' }).click(); await expect(p.getByText('Synced · this device')).toBeVisible();
  await p.getByRole('button', { name: 'Remove test entries' }).click(); await p.goto('#/bin'); await expect(p.getByText('30 days left')).toBeVisible();
  await p.getByRole('button', { name: 'Restore' }).click(); await expect(p.getByText('Empty. What you delete stays here')).toBeVisible(); await p.getByRole('button', { name: 'Undo' }).click(); await expect(p.getByText('30 days left')).toBeVisible();
  await p.getByRole('button', { name: 'Restore' }).click(); const id = [...world.cloud.set('main').keys()].find(k => k.startsWith('note'))!;
  await p.goto(`#/history/${id}`); await expect(p.getByText('Deleted on')).toBeVisible(); await noSideScroll(p);
});
test('T-FR-SYS-05 the older version from another device can be seen and brought back', async ({ world }) => {
  const a = await world.device(); await a.goto('#/test'); await a.getByLabel('Write anything').fill('First'); await a.getByRole('button', { name: 'Add test entry' }).click(); await expect(a.getByText('Synced · this device')).toBeVisible();
  const id = [...world.cloud.set('main').keys()].find(k => k.startsWith('note'))!, r = world.cloud.set('main').get(id)!;
  await world.cloud.transact('main', async tx => { tx.put({ ...r, opId: 'op_other', editedAt: r.editedAt + 5000, editedBy: 'dev_b', data: { ...(r.data as object), text: 'Second' } } as never); tx.putVersion({ opId: 'op_other', recId: id, type: 'note', editedAt: r.editedAt + 5000, editedBy: 'dev_b', reason: 'conflict', before: r }); });
  await a.getByRole('button', { name: 'Sync now' }).click(); await expect(a.getByText('Second')).toBeVisible();
  await a.goto(`#/history/${id}`); await a.getByText('Replaced by a later change').click(); await expect(a.getByRole('cell', { name: 'First' })).toBeVisible(); await a.getByRole('button', { name: 'Bring this one back' }).click(); await a.goto('#/test'); await expect(a.getByText('First')).toBeVisible();
});
test('T-FR-SYS-04 a refused entry is kept, explained, and can be sent again', async ({ world }) => {
  world.cloud.refuse = r => r.type === 'note'; const p = await world.device(); await p.goto('#/test'); await p.getByRole('button', { name: 'Add test entry' }).click(); await expect(p.getByText('Needs attention (1)')).toBeVisible();
  await p.goto('#/sync'); await expect(p.getByText('could not be sent')).toBeVisible(); world.cloud.refuse = () => false; await p.getByRole('button', { name: 'Try again' }).click(); await expect(p.getByText('Everything is sent.')).toBeVisible();
});
test('T-FR-SYS-11 T-FR-SYS-18 T-FR-VIS-04 settings: theme stays, glass size, areas, days opened', async ({ world }) => {
  const p = await world.device(); await p.goto('#/insights/status'); await expect(p.getByText('1 of the last 7')).toBeVisible(); await p.goto('#/settings/appearance'); await noSideScroll(p);
  await p.getByRole('radio', { name: 'Dark' }).click(); await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark'); await p.reload(); await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark');
  await p.goto('#/settings/tracking'); await p.getByLabel('New area').fill('Garden'); await p.getByRole('button', { name: 'Add', exact: true }).click(); await expect(p.getByRole('button', { name: /^Garden/ })).toBeVisible();
  await p.getByRole('button', { name: /^Mind/ }).click(); await p.getByRole('dialog').getByLabel('Name').fill('Calm'); await p.getByRole('dialog').getByRole('button', { name: 'Save' }).click(); await expect(p.getByRole('button', { name: /^Calm/ })).toBeVisible();
  await p.getByLabel('Glass size (ml)').fill('300'); await expect.poll(() => (world.cloud.set('main').get('settings')?.data as { glassMl?: number })?.glassMl).toBe(300);
});
