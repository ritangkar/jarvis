import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const css = readFileSync('src/design/tokens.css', 'utf8'), [light, dark] = css.split(':root[data-theme=dark]') as [string, string];
const read = (t: string) => Object.fromEntries([...t.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})\b/g)].map(m => [m[1]!, m[2]!]));
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const L = read(light), D: Record<string, string> = { ...L, ...read(dark) };
test.each([['light', L], ['dark', D]] as const)('T-NFR-07 T-FR-SYS-11 contrast in %s', (_n, t) => {
  const c = t as Record<string, string>, low: string[] = [], need = (a: string, b: string, min: number) => { const r = ratio(c[a]!, c[b]!); if (r < min) low.push(`${a} on ${b}: ${r.toFixed(2)}`); };
  for (const bg of ['bg', 'card', 'sunk']) for (const x of ['ink', 'sec', 'muted', 'accent', 'now', 'over', 'warn', 'ok']) need(x, bg, 4.5);
  need('ink', 'fill', 4.5); need('sec', 'fill', 4.5); need('btn-ink', 'btn', 4.5); need('on-accent', 'accent', 4.5); need('control', 'card', 3); need('control', 'sunk', 3); need('ink', 'water-fill', 4.5); need('water-ink', 'water-fill', 4.5); need('water-ink', 'card', 4.5);
  // 5.4: the habit cards that are done, the mic, the switch on home, and the sky behind the schedule.
  for (const n of [0, 1, 2, 3, 4, 5]) need('ink', `h-${n}`, 4.5); need('mic-ink', 'mic', 4.5); need('mic', 'card', _n === 'light' ? 3 : 2); need('lead', 'card', 3); if (ratio('#252827', c.lead!) < 4.5) low.push('look'); need('ink', 'sky-a', 4.5); need('ink', 'sky-b', 4.5); need('pick-ink', 'pick', 4.5); need('ink', 'bg', 7);
  for (const [dash, sky] of _n === 'light' ? [['#5F7378', 'sky-a'], ['#5F7378', 'sky-b']] : [['#A9AFC8', 'sky-a'], ['#A9AFC8', 'sky-b']]) if (ratio(dash!, c[sky!]!) < 3) low.push(`dash on ${sky}`);
  for (const k of ['food', 'water', 'sleep', 'spent', 'steps']) need(`w-${k}`, 'card', 3);
  for (const k of ['orange', 'violet', 'blue', 'teal', 'rose', 'amber', 'green', 'slate']) need(`c-${k}`, 'card', 3);
  expect(low).toEqual([]);
});

// The words of home stand on the sky, never lower than 148 px above the cards: between the first and the second colour of the gradient (stop .6 of 218 px is 131).
test('5.0 the words over every scene, and the scenes the dark theme may use', () => {
  const pal = JSON.parse(readFileSync('public/art/river.palettes.json', 'utf8')) as Record<string, Record<string, string>>, base = readFileSync('src/design/base.css', 'utf8'), low: string[] = [];
  const dark = { ink: '#FFFEFC', two: '#F1ECE4', date: '#F1ECE4' }, plain = { ink: '#252827', two: '#3D4C4E', date: '#2F3A3B' }; for (const c of [...Object.values(dark), ...Object.values(plain)]) expect(base).toContain(c);
  for (const [name, p] of Object.entries(pal)) { const use = name === 'evening' || name === 'night' ? dark : plain; for (const sky of ['skyA', 'skyB']) for (const [k, c] of Object.entries(use)) { const r = ratio(c, p[sky]!); if (r < 4.5) low.push(`${name} ${k} on ${sky}: ${r.toFixed(2)}`); } }
  expect(low).toEqual([]);
});

test('5.4 the words over the picture of home, and its rings', () => {
  const pic = readFileSync('src/areas/day/picture.tsx', 'utf8'), low: string[] = [], check = (a: string, b: string, min: number) => { const r = ratio(a, b); if (r < min) low.push(`${a} on ${b}: ${r.toFixed(2)}`); };
  // By day dark words on the sky, in the evening light ones on the night. The hills begin below the words.
  for (const c of ['#BFDCE0', '#F7E6C6', '#1B2442', '#5B4A78']) expect(pic).toContain(c);
  for (const sky of ['#BFDCE0', '#F7E6C6']) for (const w of ['#252827', '#2F3A3B']) check(w, sky, 4.5); for (const sky of ['#1B2442', '#5B4A78']) for (const w of ['#FFFEFC', '#F1ECE4']) check(w, sky, 4.5);
  for (const t of [L, D]) for (const c of ['#C27F22', '#3F9C86']) check(c, (t as Record<string, string>).card!, 3); expect(low).toEqual([]);
});
test('5.4.1 every scene: its page, its deep cards, the name of the page on its sky; the jug, the moon and the charts', () => {
  const file = readFileSync('src/design/scenes.css', 'utf8'), low: string[] = [], check = (name: string, a: string, b: string, min: number) => { const r = ratio(a, b); if (r < min) low.push(`${name}: ${a} on ${b}: ${r.toFixed(2)}`); };
  const light = L as Record<string, string>, night = D as Record<string, string>, stops = (n: string) => [...readFileSync(`public/art/scenes/${n}.svg`, 'utf8').split('</linearGradient>')[0]!.matchAll(/stop-color="(#\w{6})"/g)].map(m => m[1]!);
  for (const s of ['river', 'gulmohar', 'lotus', 'monsoon']) {
    const own = Object.assign({}, ...[...file.matchAll(new RegExp(`\\[data-scene=${s}\\]\\{([^}]*)\\}`, 'g'))].map(m => read(m[1]!))) as Record<string, string>, c = { ...light, ...own } as Record<string, string>;
    for (const t of ['ink', 'sec', 'muted', 'over', 'warn', 'ok', 'accent', 'now']) check(`${s} page ${t}`, c[t]!, c.bg!, 4.5); check(`${s} edge`, c.control!, c.bg!, 3);
    for (const back of ['deep', 'deep-2']) for (const t of ['deep-ink', 'deep-h']) check(`${s} ${back}`, c[t]!, c[back]!, 4.5); check(`${s} ring`, c.glow!, c['deep-2']!, 3); check(`${s} ring`, c.glow!, c.deep!, 3); check(`${s} week`, c.deep!, light.card!, 3); check(`${s} week at night`, c.glow!, night.card!, 3);
    // The name stands on the upper third of the sky.
    for (const l of s === 'river' ? ['day', 'morning'] : ['day']) for (const x of stops(`${s}-${l}`).slice(0, 2)) check(`${s}-${l}`, '#252827', x, 4.5); for (const l of s === 'river' ? ['evening', 'sunset'] : ['evening']) check(`${s}-${l}`, '#FFFEFC', stops(`${s}-${l}`)[0]!, 4.5);
  }
  for (const sky of ['#24305C', '#4A4585']) { check('moon', '#FFFEFC', sky, 4.5); check('moon', '#F0CF8E', sky, 4.5); check('moon arc', '#C9B8F2', sky, 3); check('moon', '#FBF3DC', sky, 3); }
  check('jug lines', '#2F4D52', '#EEF4F4', 4.5); check('jug lines in water', '#2F4D52', '#A5D2DD', 4.5); check('jug', '#7FA3A9', night.card!, 3); check('bars', '#7F9F9D', night.card!, 3);
  expect(low).toEqual([]);
});
