import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const css = readFileSync('src/design/tokens.css', 'utf8'), [light, dark] = css.split(':root[data-theme=dark]') as [string, string];
const read = (t: string) => Object.fromEntries([...t.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})\b/g)].map(m => [m[1]!, m[2]!]));
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const L = read(light), D: Record<string, string> = { ...L, ...read(dark) };
test.each([['light', L], ['dark', D]] as const)('T-NFR-07 T-FR-SYS-11 contrast in %s', (_n, t) => {
  const c = t as Record<string, string>, low: string[] = [], need = (a: string, b: string, min: number) => { const r = ratio(c[a]!, c[b]!); if (r < min) low.push(`${a} on ${b}: ${r.toFixed(2)}`); };
  for (const bg of ['bg-1', 'bg-2', 'bg-3', 'card', 'sunk']) for (const x of ['ink', 'muted', 'accent', 'over', 'warn', 'ok']) need(x, bg, 4.5);
  for (const h of ['hero-1', 'hero-2', 'hero-3']) { need('hero-ink', h, 4.5); need('hero-muted', h, 4.5); }
  need('pill-ink', 'pill', 4.5); need('btn-ink', 'btn', 4.5); need('on-accent', 'accent', 4.5); need('control', 'card', 3); need('control', 'sunk', 3);
  for (const k of ['orange', 'violet', 'blue', 'teal', 'rose', 'amber', 'green', 'slate']) need(`c-${k}`, 'card', 3);
  expect(low).toEqual([]);
});
