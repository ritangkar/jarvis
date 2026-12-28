import { describe, expect, test } from 'vitest';
import * as O from '../../src/rules/often';
import * as F from '../../src/rules/forecast';
import * as S from '../../src/rules/statement';
import type { Entry } from '../../src/rules/book';

const T = '2027-02-10', e = (o: Partial<Entry>): Entry => ({ id: Math.random().toString(36), at: 1, kind: 'expense', date: '2027-02-05', amount: 6000, from: 'bank', note: 'auto', ...o });
test('ADD-02 one-tap expenses: the same words and amount twice in 60 days, most often first', () => {
  const all = [e({}), e({ note: 'Auto ', at: 2, category: 'c', from: 'cash' }), e({ amount: 7000 }), e({ note: 'tea', amount: 2000 }), e({ note: 'tea', amount: 2000 }), e({ note: 'tea', amount: 2000 }), e({ note: 'old', date: '2026-11-01' }), e({ note: 'old' }), ...[1, 2].map(() => e({ note: 'rent', billId: 'b' })), ...[1, 2].map(() => e({ note: 'gone', from: 'closed' }))];
  expect(O.quickExpenses(all, T, a => a !== 'closed')).toEqual([{ note: 'tea', amount: 2000, category: undefined, from: 'bank', times: 3 }, { note: 'Auto', amount: 6000, category: 'c', from: 'cash', times: 2 }]); expect(O.quickExpenses(all, T, () => true, 1)).toHaveLength(1);
});
test('ADD-01 usual meals: yesterday first, then the most frequent; unknown energy stays unknown; other meals and older days are left out', () => {
  const i = (name: string, kcal?: number, meal = 'breakfast') => ({ meal, name, qty: 1, unit: 'bowl', kcal, at: 1 }), d = (day: string, ...l: ReturnType<typeof i>[]) => ({ day, items: Object.fromEntries(l.map((x, k) => [`m${k}`, x])) });
  const r = O.usualMeals([d('2027-02-09', i('Poha', 250), i('Tea')), d('2027-02-07', i('Idli', 200)), d('2027-02-06', i('idli', 200)), d('2027-02-05', i('Once', 1)), d('2026-12-01', i('Old', 1)), d(T, i('Today', 1)), d('2027-02-08', i('Rice', 300, 'lunch'))], 'breakfast', T); expect(r.map(x => [x.label, x.kcal, x.items.map(y => y.name)])).toEqual([['Same as yesterday', null, ['Poha', 'Tea']], ['2 times in 30 days', 200, ['Idli']]]);
});
describe('ADD-04 forecast', () => {
  test('payments on their day, overdue ones today, spending from tomorrow, the lowest day', () => {
    const f = F.forecast(100000, T, '2027-02-13', [{ day: '2027-02-01', amount: 10000, name: 'Late' }, { day: '2027-02-12', amount: 95000, name: 'Rent' }, { day: '2027-03-01', amount: 1, name: 'Later' }], 1000); expect(f.steps.map(s => s.balance)).toEqual([90000, 89000, -7000, -8000]); expect([f.low.day, f.steps[2]!.due[0]!.name]).toEqual(['2027-02-13', 'Rent']); expect(F.forecast(5, T, T, []).low.balance).toBe(5);
  });
  test('usual spending: ordinary money from everyday accounts, at least a week, whole rupees', () => {
    const on = new Set(['bank']); expect(F.usualPerDay([], T, on)).toBeNull(); expect(F.usualPerDay([e({ date: '2027-02-05' })], T, on)).toBeNull(); expect(F.usualPerDay([e({ date: '2027-01-31', amount: 100000 }), e({ date: '2027-02-05', amount: 30050 }), e({ kind: 'refund', from: undefined, to: 'bank', amount: 10000 }), e({ from: 'card', amount: 9e6 }), e({ billId: 'x', amount: 9e6 }), e({ date: T, amount: 9e6 })], T, on)).toEqual({ perDay: 12000, days: 10 }); expect(F.usualPerDay([e({ date: '2026-12-01', amount: 9e6 }), e({ date: '2027-02-01', amount: 280000 })], T, on)).toEqual({ perDay: 10000, days: 28 });
  });
});
describe('ADD-05 bank statement', () => {
  const HDFC = '\uFEFFAccount No : 12345678901234\r\n\r\nDate,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance\r\n01/02/27,UPI-SWIGGY-swiggy@icici-ICIC0000001-703212345678-UPI,703212345678,01/02/27,"1,250.50",,10000\r\n01/02/27,UPI-SWIGGY-swiggy@icici-ICIC0000001-703212345678-UPI,703212345678,01/02/27,"1,250.50",,8749.5\r\n02/02/27,"NEFT CR, SALARY ""FEB""",1,02/02/27,0.00,"50,000.00",58749\r\nnot a date,x,y,z,1,2,3\r\n';
  const read = (t: string, a = 'bank') => { const r = S.readCsv(t), f = S.findColumns(r)!; return S.readLines(r, f.head, f.cols, a); };
  test('separate columns, lines above the heading, quotes; numbers and addresses of accounts are cut out', () => {
    const r = read(HDFC); expect(r.lines.map(l => [l.day, l.amount, l.out, l.text])).toEqual([['2027-02-01', 125050, true, 'SWIGGY'], ['2027-02-01', 125050, true, 'SWIGGY'], ['2027-02-02', 5000000, false, 'SALARY "FEB"']]); expect(JSON.stringify(r.lines)).not.toMatch(/7032|icici|ICIC/); expect(new Set(r.lines.map(l => l.key)).size).toBe(3); expect(r.odd).toEqual([6]); expect(read(HDFC).lines).toEqual(r.lines); expect(read(HDFC, 'other').lines[0]!.key).not.toBe(r.lines[0]!.key);
  });
  test('one amount with Dr/Cr, a sign or brackets; semicolons and tabs; month first when the file shows it', () => {
    expect(read('Transaction Date;Description;Amount;Dr / Cr\n05-Feb-2027;Rent;8000;DR\n06-Feb-2027;Refund;200;CR').lines.map(l => [l.day, l.amount, l.out])).toEqual([['2027-02-05', 800000, true], ['2027-02-06', 20000, false]]); expect(read('Date\tDetails\tAmount\n2027-02-05\ta\t-12.5\n2027-02-05\tb\t(3)\n2027-02-05\tc\t4').lines.map(l => [l.amount, l.out])).toEqual([[1250, true], [300, true], [400, false]]); expect(read('Date,Description,Amount\n02/25/2027,a,-1\n02/03/2027,b,-1').lines.map(l => l.day)).toEqual(['2027-02-25', '2027-02-03']);
    expect([S.findColumns([['a', 'b']]), S.readDate('31/02/2027'), S.readDate('5 March 2027'), S.readDate('x'), S.readAmount(''), S.readAmount('₹1,00,000.00 Dr'), S.readAmount('Rs. 5')]).toEqual([null, null, '2027-03-05', null, null, -10000000, 500]); expect([S.cleanText('123456789'), S.cleanText('POS 416021XXXXXX1234 AMAZON')]).toEqual(['Bank entry', 'AMAZON']);
  });
  test('what is here already: the same line, or the same amount near that day, each entry once', () => {
    const l = read(HDFC).lines, mine = [e({ id: 't1', amount: 125050, date: '2027-01-30', note: 'dinner' }), e({ id: 't2', amount: 125050, date: '2027-01-20' }), e({ id: 't3', kind: 'income', from: undefined, to: 'other', amount: 5000000, date: '2027-02-02' })]; expect(S.compare(l, mine, new Set(), 'bank', T).map(x => [x.state, x.twin?.id])).toEqual([['likely', 't1'], ['new', undefined], ['new', undefined]]); expect(S.compare(l, [], new Set([S.importId(l[0]!)]), 'bank', '2027-02-01').map(x => x.state)).toEqual(['here', 'new', 'future']); expect(S.compare([{ ...l[0]!, day: '2026-12-31' }], [], new Set(), 'bank', T)[0]!.state).toBe('early');
    expect([S.maybeBill(l[0]!, [{ due: '2027-02-05', amount: 125000 }])?.due, S.maybeBill(l[0]!, [{ due: '2027-02-20', amount: 125050 }]), S.maybeBill(l[2]!, [{ due: '2027-02-02', amount: 5000000 }])]).toEqual(['2027-02-05', null, null]);
  });
});
