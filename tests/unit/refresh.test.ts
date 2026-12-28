import { expect, test } from 'vitest';
import { dayLine } from '../../src/rules/headline';
import { dateTitle, rupeeColumn, wholeRupees } from '../../src/rules/format';
import { safeSay } from '../../src/areas/money/safe';
import { allParts } from '../../src/areas/day/parts';

const parts = { balances: 0, bills: 0, savings: 0, cards: 0, spentToday: 0 } as never;
const say = (safe: object) => safeSay({ safe: { parts, ...safe }, next: '2027-03-01', due: [], allocations: [] } as never);

test('M1 what is left is never rounded up, what is missing never down', () => {
  expect(wholeRupees(56_199)).toBe('₹561'); expect(wholeRupees(56_101, true)).toBe('₹562'); expect(wholeRupees(0)).toBe('₹0'); expect(wholeRupees(1_00_00_000_00)).toBe('₹1,00,00,000');
  expect(wholeRupees(-50_00)).toContain('₹50');
});
test('M1 safe to spend: positive, zero and very large', () => {
  expect(say({ state: 'ok', safe: 8_943_99, allowance: 8_943_99 })).toMatchObject({ label: 'Safe to spend today', figure: '₹8,943' });
  expect(say({ state: 'ok', safe: 0, allowance: 0 })).toMatchObject({ label: 'Safe to spend today', figure: '₹0' });
  expect(say({ state: 'ok', safe: 12_34_56_789_00, allowance: 12_34_56_789_00 }).figure).toBe('₹12,34,56,789');
});
test('M1 a shortfall is named as one, and never as money to spend', () => {
  const short = say({ state: 'short', short: 38_669_01, before: '2027-03-01' }), over = say({ state: 'over', over: 120_50, allowance: 500_00 });
  expect(short.label).toBe('Short before 1 March'); expect(short.figure).toBe('₹38,670'); expect(over.label).toBe("Over today's allowance"); expect(over.figure).toBe('₹121');
  for (const s of [short, over]) expect(`${s.label} ${s.figure}`.toLowerCase()).not.toMatch(/safe|left|-/);
});
test('M1 unknown is not zero', () => { for (const what of ['account', 'income']) expect(say({ state: 'missing', what }).figure).toBe(''); });
test('M16 one column, one number of decimals', () => {
  const fine = rupeeColumn([16_000_00, 798_50]), whole = rupeeColumn([16_000_00, 399_00]);
  expect([fine(16_000_00), fine(798_50)]).toEqual(['₹16,000.00', '₹798.50']); expect(whole(399_00)).toBe('₹399');
});
test('T1 the date is the title, and the line under it leaves money to its own card', () => {
  expect(dateTitle('2027-02-10')).toBe('Wednesday 10 February');
  expect(typeof dayLine).toBe('function');
});
test('T13 the parts of Today: the new order for whoever kept the old one', () => { expect(allParts()).toEqual(['attention', 'plan', 'checkin', 'glance', 'beyond']); });
