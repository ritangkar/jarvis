import { expect, test } from './help';
import { seed } from './seed';
// Safari once kept the other theme's text colour on some elements after a change, for example at sunset.
test('T-FR-SYS-11 no text keeps the old colour when the device changes theme', async ({ world }) => {
  seed(world, [['day', 'day_2027-02-10', { planned: true, opened: true }, '2027-02-10'], ['task', 'task_1', { title: 'Send', date: '2027-02-10', status: 'open' }], ['task', 'task_2', { title: 'Timed', time: '11:00', date: '2027-02-10', status: 'open' }]]);
  const p = await world.device({ theme: 'dark', kind: 'laptop' }); await p.goto(''); await expect(p.getByText('Timed').first()).toBeVisible();
  const old = (dark: boolean) => p.evaluate(ink => [...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).color === ink && !e.closest('.now,.btn.main,.hero,.pill')).length, dark ? 'rgb(20, 22, 43)' : 'rgb(241, 242, 248)');
  for (const motion of ['reduce', 'no-preference'] as const) for (let i = 0; i < 4; i++) for (const c of ['light', 'dark'] as const) { await p.emulateMedia({ colorScheme: c, reducedMotion: motion }); await expect(p.locator('html')).toHaveAttribute('data-theme', c); await expect.poll(() => old(c === 'dark')).toBe(0); }
});
