// One tap for what is bought again and again (ADD-02).
import { today } from '../../app/boot';
import { rupees } from '../../rules/format';
import { quickExpenses } from '../../rules/often';
import { OTHER } from '../../rules/keywords';
import { save } from '../shared/data';
import { accountName, accounts, categories, commit, history, txnOp } from './service';
export function QuickExpenses({ onDone }: { onDone?: () => void }) {
  const live = new Set(accounts().map(a => a.id)), cats = new Set(categories().map(c => c.id)), l = quickExpenses(history(), today.value, a => live.has(a)); if (!l.length) return null;
  return <div class="gap" role="group" aria-label="Add again with one press"><p class="tiny muted">Add again with one press:</p><div class="chips">{l.map(q => <button type="button" class="chip" key={q.note + q.amount} title={`From ${accountName(q.from)}`} onClick={() => void save(commit([txnOp({ kind: 'expense', amount: q.amount, note: q.note, from: q.from, category: q.category && cats.has(q.category) ? q.category : OTHER }, today.value)]), `${rupees(q.amount)} for ${q.note} added, from ${accountName(q.from)}.`).then(d => { if (d) onDone?.(); })}>{q.note} {rupees(q.amount)}</button>)}</div></div>;
}
