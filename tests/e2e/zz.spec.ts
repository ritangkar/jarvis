import { test } from './help';
import { seed } from './seed';
const stale = () => { const ink = document.documentElement.dataset.theme === 'dark' ? 'rgb(20, 22, 43)' : 'rgb(241, 242, 248)'; const bad = [...document.querySelectorAll<HTMLElement>('main *')].filter(e => getComputedStyle(e).color === ink && !e.closest('.now,.btn.main,.hero,.is-today,.pill,.snack')); return `${document.documentElement.dataset.theme} ${bad.length} ${[...new Set(bad.map(e => e.tagName + '.' + (e.getAttribute('class') ?? '')))].slice(0, 6).join(' ')}`; };
test('diag', async ({ world }) => {
  seed(world, [['day', 'day_2027-02-10', { planned: true, opened: true }, '2027-02-10'], ['task', 'task_1', { title: 'Send', date: '2027-02-10', status: 'open' }], ['task', 'task_2', { title: 'Timed', time: '11:00', date: '2027-02-10', status: 'open' }]]);
  for (let k = 0; k < 6; k++) {
    const p = await world.device({ theme: 'dark', kind: 'laptop' }); const log: string[] = [];
    await p.addInitScript(() => { const w = window as unknown as { L: string[] }; w.L = [`start ${matchMedia('(prefers-color-scheme: dark)').matches}`]; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => w.L.push(`change ${e.matches} body=${document.body?.childElementCount}`)); });
    await p.goto(''); await p.getByText('Timed').first().waitFor(); await p.waitForTimeout(400); log.push(await p.evaluate(stale), (await p.evaluate(() => (window as unknown as { L: string[] }).L)).join(','));
    for (const c of ['light', 'dark', 'light', 'dark'] as const) { await p.emulateMedia({ colorScheme: c }); await p.waitForTimeout(150); log.push(await p.evaluate(stale)); }
    log.push('rule: ' + await p.evaluate(`(() => { const s = new CSSStyleSheet(); s.replaceSync(':root{--x:1}'); document.adoptedStyleSheets = [s]; return (${stale})(); })()`));
    log.push('attr: ' + await p.evaluate(`(() => { document.querySelector('#app').setAttribute('data-theme','z'); return (${stale})(); })()`));
    log.push('hide: ' + await p.evaluate(`(() => { const a = document.querySelector('#app'); a.style.display='none'; void a.offsetHeight; a.style.display=''; return (${stale})(); })()`));
    console.log('DIAG ' + k + ' ' + log.join(' | '));
  }
});
