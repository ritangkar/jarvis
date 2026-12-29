// Draws the scenes of the app from the four supplied drawings in tools/art/scenes: node tools/scenes.mjs
// Each has a day and an evening. The river also has a morning and a sunset, and its boat stands in a file of its own, so it can cross.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const OUT = 'public/art/scenes/', hex = c => { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }, str = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('').toUpperCase(), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
/** Night takes most of the light and leans to blue; flowers and lamps keep more of their own colour. */
const LOOK = {
  day: { sky: null, t: c => c },
  morning: { sky: { river: ['#D3DFE6', '#EBDDD2', '#F5DCC4'] }, t: c => mix(c, hex('#F1D9C9'), 0.2), sun: '#F4C58A' },
  sunset: { sky: { river: ['#2F4057', '#C98768', '#EE9F6C'] }, t: c => mix(c.map(x => x * 0.7), hex('#A8664E'), 0.26), sun: '#F0A35E' },
  evening: { sky: { river: ['#1B2442', '#352F5C', '#5B4A78'], gulmohar: ['#1F2140', '#3D2F52', '#6A4560'], lotus: ['#1F2146', '#41345F', '#6B4C74'], monsoon: ['#16202F', '#22313F', '#2F4450'] }, t: c => { const [r, g, b] = c, s = (Math.max(r, g, b) - Math.min(r, g, b)) / 255; return mix(c.map(x => x * (0.44 + 0.46 * s)), hex('#232A5C'), Math.max(0.06, 0.36 - 0.4 * s)); }, sun: '#FBF3DC' },
};
const STARS = Array.from({ length: 34 }, (_, i) => { const r = n => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }; return `<circle cx="${Math.round(20 + r(1) * 1200)}" cy="${Math.round(6 + r(2) * 74)}" r="${(0.8 + r(3) * 0.7).toFixed(1)}"/>`; }).join('');
function draw(name, look) {
  let s = readFileSync(`tools/art/scenes/${name}.svg`, 'utf8').replace(/ style="[^"]*"/, '').replace(/\n+/g, ''), boat = ''; const L = LOOK[look];
  if (name === 'river') { const i = s.indexOf('<g transform="translate(150 38)">'), j = s.indexOf('</svg>') - '</g>'.length; boat = s.slice(i, j); s = s.slice(0, i) + s.slice(j); }
  const paint = x => x.replace(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g, c => str(L.t(hex(c))));
  if (look !== 'day') {
    const sky = L.sky[name], stops = [...s.matchAll(new RegExp(`(<linearGradient id="${name}a".*?</linearGradient>)`, 'g'))][0][1]; let n = 0;
    // The first circles of each drawing are the sun and its glow.
    let suns = 0; const sunny = s.match(/<circle [^>]*>/g)?.slice(0, 2) ?? []; let t = paint(s.replace(stops, '@SKY@').replace(/<circle [^>]*>/g, m => (suns++ < 2 && sunny.includes(m) ? `@SUN${suns - 1}@` : m)));
    t = t.replace('@SKY@', stops.replace(/stop-color="[^"]+"/g, () => `stop-color="${sky[n++]}"`)); sunny.forEach((m, i) => { t = t.replace(`@SUN${i}@`, m.replace(/fill="[^"]+"/, `fill="${L.sun}"`).replace(/opacity="[^"]+"/, 'opacity=".12"')); });
    if (look === 'evening' && name !== 'monsoon') t = t.replace(/(<rect width="1240" [^>]*>)/, `$1<g fill="#FFF" opacity=".6">${STARS}</g>`); s = t; boat = paint(boat);
  }
  // At night the moon would stand behind the name of the page on a phone, so it moves to the right.
  if (look === 'evening' && name === 'lotus') s = s.replaceAll('cx="960" cy="56"', 'cx="1052" cy="56"');
  mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}${name}-${look}.svg`, s + '\n');
  if (boat) writeFileSync(`${OUT}${name}-${look}-boat.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 420" preserveAspectRatio="xMaxYMin slice"><g transform="translate(0 -128)">${boat}</g></svg>\n`);
}
for (const n of ['river', 'gulmohar', 'lotus', 'monsoon']) for (const l of n === 'river' ? ['morning', 'day', 'sunset', 'evening'] : ['day', 'evening']) draw(n, l);
