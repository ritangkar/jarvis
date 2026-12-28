import { expect, test } from './help';
import { seed } from './seed';
import { addDays } from '../../src/rules/dates';
test('T-NFR-05 T-NFR-06 a year of records, processor slowed four times: opens under 2 s, a log shows under 0.2 s', async ({ world, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can slow the processor');
  seed(world, [...Array.from({ length: 400 }, (_, i) => { const d = addDays('2027-02-10', -i); return ['day', `day_${d}`, { planned: true, opened: true, water: { a: 250, b: 250 }, habits: { habit_1: true, habit_2: i % 3 === 0 }, mood: 3 }, d] as [string, string, object, string]; }), ...Array.from({ length: 1500 }, (_, i) => ['task', `task_${i}`, { title: `Job ${i}`, date: addDays('2027-02-10', -(i % 400)), status: i % 400 ? 'done' : 'open' }] as [string, string, object]), ['habit', 'habit_1', { name: 'Read', area: 'mind', cadence: 'daily', target: 1, start: '2026-01-10' }], ['habit', 'habit_2', { name: 'Gym', area: 'health', cadence: 'weekly', target: 2, start: '2026-01-10' }]]);
  const p = await world.device({ clock: false, now: '2027-02-10T10:00:00+05:30' }); await p.clock.setFixedTime(new Date('2027-02-10T10:00:00+05:30')); await p.goto(''); await expect(p.getByText('Job 0', { exact: true })).toBeVisible({ timeout: 15000 }); await p.waitForTimeout(500);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const t0 = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.getByText('Job 0', { exact: true }).waitFor(); const start = Date.now() - t0; // real time: the page's own clock is held still
  const log = await p.evaluate(async () => { const b = [...document.querySelectorAll<HTMLButtonElement>('.logbox')].find(x => x.textContent?.startsWith('Water'))!, t = document.timeline.currentTime as number; b.click(); while (!document.querySelector('.snack')?.textContent?.includes('Water added')) await new Promise(requestAnimationFrame); return (document.timeline.currentTime as number) - t; });
  console.log(`start ${Math.round(start)} ms, water ${Math.round(log)} ms`); expect(start).toBeLessThan(2000); expect(log).toBeLessThan(200);
});
