// The picture at the top of a page: every page has one, every file is there, and it is safe to show.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MODULES, TOOLS } from '../../src/app/map';
import { pictureOf, PICTURES } from '../../src/app/pictures';
const dir = 'public/art/banners', file = (n: string): string => `${dir}/${n}.svg`;
describe('5.1 pictures of the pages', () => {
  it('gives every page of the map and every tool a picture that exists; home has its own scene', () => {
    const all = [...MODULES.flatMap(m => m.groups.flatMap(g => [...g.pages, ...(g.tools ?? [])].map(p => p[0]))), ...TOOLS.map(t => t[0])].filter(p => p !== '');
    for (const p of all) { const x = pictureOf(p); expect(x, p).not.toBeNull(); expect(existsSync(file(x!.name)), p).toBe(true); } expect(pictureOf('')).toBeNull();
  });
  it('gives a record the picture of its list, and a trip the ones of a trip', () => {
    expect(pictureOf('money/bills/bill_1')).toEqual({ name: 'bills', tall: false }); expect(pictureOf('mind/goals')).toEqual({ name: 'mind', tall: true }); expect(pictureOf('mind/goals/goal_1')).toEqual({ name: 'mind', tall: false }); expect(pictureOf('travel/trip_1')?.name).toBe('trip'); expect(pictureOf('travel/trip_1/packing')?.name).toBe('packing'); expect(pictureOf('travel')?.name).toBe('travel');
  });
  it('leaves out the workout that is running and the page that erases', () => { expect(pictureOf('body/workout/now')).toBeNull(); expect(pictureOf('erase')).toBeNull(); });
  it('has no file without a page, and no script, text or outside address in a file', () => {
    expect(readdirSync(dir).map(f => f.slice(0, -4)).sort()).toEqual([...PICTURES].sort()); for (const n of PICTURES) { const t = readFileSync(file(n), 'utf8'); expect(t, n).not.toMatch(/<(script|text|image|use|foreignObject|style)|href|\son\w+=|NaN|undefined/); expect(t.replace('http://www.w3.org/2000/svg', ''), n).not.toContain('http'); expect(t.length, n).toBeLessThan(9000); }
  });
});
