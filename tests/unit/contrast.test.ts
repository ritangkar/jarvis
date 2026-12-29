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
