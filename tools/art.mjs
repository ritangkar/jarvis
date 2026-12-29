// Makes the scenes of the home screen from the supplied template and its four palettes: node tools/art.mjs
// The boat is a file of its own, because it moves with the day. The wide scene repeats the land, every second piece mirrored, so the hills meet.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const DIR = 'public/art/', all = JSON.parse(readFileSync(`${DIR}river.palettes.json`, 'utf8')), t = readFileSync(`${DIR}river.template.svg`, 'utf8');
const fill = (s, p) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in p)) throw new Error(`no colour ${k}`); return p[k]; });
const boatAt = t.indexOf('<g transform="translate({{boatX}}'), boat = t.slice(boatAt, t.lastIndexOf('</svg>')), land = t.slice(0, boatAt), head = land.slice(0, land.indexOf('</defs>') + 7).replace(/^<svg[^>]*>/, ''), body = land.slice(land.indexOf('</defs>') + 7);
const parts = body.match(/<rect width="390" height="218"[^>]*\/>|<circle cx="\{\{sunX\}\}"[^>]*\/>/g), rest = parts.reduce((s, x) => s.replace(x, ''), body), water = rest.indexOf('<rect y="214"'), hills = rest.slice(0, water), wet = rest.slice(water), glow = wet.match(/<ellipse cx="\{\{sunX\}\}"[^>]*\/>/)[0], waves = wet.match(/<g stroke="\{\{ripple\}\}"[\s\S]*?<\/g>/)[0];
mkdirSync(`${DIR}river`, { recursive: true });
for (const [name, p] of Object.entries(all)) {
  writeFileSync(`${DIR}river/${name}.svg`, `${fill(land, p)}</svg>\n`);
  writeFileSync(`${DIR}river/${name}-boat.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 205 120 60">${fill(boat, { ...p, boatX: 0 })}</svg>\n`);
  const three = s => `${s}<g transform="translate(780 0) scale(-1 1)">${s}</g><g transform="translate(780 0)">${s}</g>`, sun = { ...p, sunX: Math.round(p.sunX * 3) };
  writeFileSync(`${DIR}river/${name}-wide.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1170 280">${fill(head, p).replace('width="390" height="114"', 'width="1170" height="114"')}<rect width="1170" height="218" fill="url(#sky)"/>${fill(parts.slice(1).join(''), sun)}${three(fill(hills, p))}<rect y="214" width="1170" height="116" fill="url(#water)"/><g clip-path="url(#wet)">${fill(glow, sun)}${three(fill(waves, p))}</g></svg>\n`);
}
