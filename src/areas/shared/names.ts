// One name, icon and address for any record: used by the bin, old versions, links, search and handoffs.
import type { AnyRec } from '../../data/db';
import type { DataOf, RecType } from '../../data/schema.gen';
import { cm, dateMid, dateYear, rupees } from '../../rules/format';
import type { IconName } from '../../design/icon';

type D<T extends RecType> = DataOf[T];
interface Kind { name: string; icon: IconName; title: (d: never, day: string | null) => string; href?: (id: string, d: never, day: string | null) => string }
const k = <T extends RecType>(name: string, icon: IconName, title: (d: D<T>, day: string | null) => string, href?: (id: string, d: D<T>, day: string | null) => string): Kind => ({ name, icon, title: title as Kind['title'], href: href as Kind['href'] });
const TXN: Record<string, string> = { expense: 'Expense', income: 'Income', transfer: 'Transfer', refund: 'Refund', adjustment: 'Balance correction', invest: 'Money invested', divest: 'Money taken out', loanIn: 'Loan received', loanPayment: 'Loan payment', emiBill: 'EMI billed' };
export const txnName = (d: D<'txn'>): string => d.note?.trim() || TXN[d.kind] || 'Money entry';
const PERIOD: Record<string, string> = { week: 'Weekly review', month: 'Monthly review', year: 'Yearly review' };

export const KINDS: { [T in RecType]: Kind } = {
  task: k<'task'>('Task', 'circle-check', d => d.title, id => `task/${id}`), taskSeries: k<'taskSeries'>('Repeating task', 'repeat', d => d.title, id => `task/${id}`),
  appointment: k<'appointment'>('Appointment', 'calendar', d => d.title, id => `appointment/${id}`), list: k<'list'>('List', 'list-checks', d => d.name, id => `lists/${id}`),
  habit: k<'habit'>('Habit', 'repeat', d => d.name, id => `habits/${id}`), day: k<'day'>('Day', 'sun', (_d, day) => (day ? dateYear(day) : 'Day'), (_i, _d, day) => `day/${day}`),
  mealDay: k<'mealDay'>('Meals', 'utensils', (_d, day) => (day ? `Meals on ${dateYear(day)}` : 'Meals'), (_i, _d, day) => `body/food/${day}`),
  account: k<'account'>('Account', 'landmark', d => d.name, id => `money/accounts/${id}`), txn: k<'txn'>('Money entry', 'receipt-indian-rupee', d => `${txnName(d)}, ${rupees(d.amount)}`, id => `money/entry/${id}`),
  category: k<'category'>('Category', 'tag', d => d.name, () => 'money/categories'), budget: k<'budget'>('Budget', 'chart-line', d => `Budget of ${rupees(d.limit)}`, () => 'money/budgets'),
  bill: k<'bill'>('Bill', 'receipt-indian-rupee', d => d.name, id => `money/bills/${id}`), incomePlan: k<'incomePlan'>('Income date', 'banknote', d => d.name, () => 'money/accounts'),
  savingsGoal: k<'savingsGoal'>('Savings goal', 'piggy-bank', d => d.name, id => `money/goals/${id}`), allocation: k<'allocation'>('Money set aside', 'piggy-bank', d => rupees(d.amount), (_i, d) => `money/goals/${d.goalId}`),
  debt: k<'debt'>('Loan or EMI', 'credit-card', d => (d.kind === 'borrowed' ? `Borrowed from ${d.name}` : d.name), (id, d) => `money/${d.kind === 'borrowed' ? 'people' : 'debts'}/${id}`), asset: k<'asset'>('Investment', 'trending-up', d => (d.kind === 'lent' ? `Lent to ${d.name}` : d.name), (id, d) => `money/${d.kind === 'lent' ? 'people' : 'worth'}/${id}`),
  valuation: k<'valuation'>('Value', 'trending-up', d => rupees(d.value), (_i, d) => `money/worth/${d.assetId}`), balanceCheck: k<'balanceCheck'>('Balance check', 'scale', (_d, day) => (day ? `Balance check on ${dateYear(day)}` : 'Balance check'), () => 'money/check'),
  food: k<'food'>('Food', 'utensils', d => d.name, id => `body/foods/${id}`), recipe: k<'recipe'>('Recipe', 'utensils', d => d.name, id => `body/recipes/${id}`), foodTarget: k<'foodTarget'>('Food targets', 'target', d => `Targets from ${dateYear(d.from)}`, () => 'body/targets'),
  exercise: k<'exercise'>('Exercise', 'dumbbell', d => d.name, () => 'body/workout'), routine: k<'routine'>('Routine', 'dumbbell', d => d.name, id => `body/routines/${id}`), session: k<'session'>('Workout', 'dumbbell', d => d.name, id => `body/sessions/${id}`),
  measurement: k<'measurement'>('Measurement', 'ruler', d => `${d.kind}, ${cm(d.value)}`, () => 'body/trends'), reading: k<'reading'>('Reading', 'activity', d => d.kind, () => 'body/medical/readings'),
  medicine: k<'medicine'>('Medicine', 'pill', d => d.name, () => 'body/medical/medicines'), allergy: k<'allergy'>('Allergy', 'triangle-alert', d => d.name, () => 'body/medical/allergies'),
  visit: k<'visit'>('Doctor visit', 'stethoscope', d => d.reason, () => 'body/medical/visits'), testResult: k<'testResult'>('Test result', 'flask-conical', d => d.name, () => 'body/medical/results'),
  goal: k<'goal'>('Goal', 'target', d => d.title, id => `mind/goals/${id}`), note: k<'note'>('Note', 'file-text', d => d.title?.trim() || d.text.split('\n')[0]!.slice(0, 80) || 'Note', (id, d) => (d.kind === 'note' ? `mind/notes/${id}` : `work/feedback/${id}`)),
  review: k<'review'>('Review', 'book-open', d => `${PERIOD[d.period] ?? 'Review'}, ${dateYear(d.start)}`, (_i, d) => `mind/reviews/${d.period}/${d.start}`), reviewPeriod: k<'reviewPeriod'>('Appraisal period', 'calendar-days', d => d.name, () => 'work/targets'),
  workTarget: k<'workTarget'>('Work target', 'target', d => d.title, () => 'work/targets'), achievement: k<'achievement'>('Achievement', 'star', d => d.title, id => `work/achievements/${id}`), project: k<'project'>('Project', 'briefcase', d => d.title, id => `work/projects/${id}`),
  careerEntry: k<'careerEntry'>('Career entry', 'briefcase', d => `${d.role}, ${d.organisation}`, () => 'work/cv'), skill: k<'skill'>('Skill', 'graduation-cap', d => d.name, () => 'work/skills'), learning: k<'learning'>('Course or certificate', 'graduation-cap', d => d.name, () => 'work/skills'),
  careerPlan: k<'careerPlan'>('Career plan', 'flag', d => d.role, () => 'work/plan'), contact: k<'contact'>('Contact', 'user', d => d.name, id => `profile/contacts/${id}`), importantDate: k<'importantDate'>('Important date', 'gift', d => d.name, () => 'profile/dates'),
  document: k<'document'>('Document', 'id-card', d => d.name, id => `profile/documents/${id}`), emergency: k<'emergency'>('Emergency details', 'heart-pulse', () => 'Emergency details', () => 'profile/emergency'),
  board: k<'board'>('Vision board', 'layout-grid', d => d.title || `Board ${d.year}`, () => 'views/board'), image: k<'image'>('Picture', 'image', () => 'Picture', () => 'views/board'), capability: k<'capability'>('Capability', 'shield-check', d => d.name, () => 'capabilities'),
  handoff: k<'handoff'>('Handoff to Claude', 'message-square', d => d.title, id => `handoff/${id}`), importReport: k<'importReport'>('Report from Claude', 'download', d => `Report ${d.reportId}`, () => 'handoff'),
  item: k<'item'>('Thing', 'package', d => d.name, id => `household/things/${id}`), upkeep: k<'upkeep'>('Upkeep', 'wrench', d => d.name, (_i, d) => (d.kind === 'care' ? 'body/medical/care' : 'household/upkeep')), stock: k<'stock'>('Pantry', 'shopping-bag', d => d.name, () => 'household/pantry'),
  trip: k<'trip'>('Trip', 'map', d => d.name, id => `travel/${id}`), tripItem: k<'tripItem'>('Trip plan or booking', 'ticket', d => d.title, (_i, d) => `travel/${d.tripId}/plan`), book: k<'book'>('Reading', 'book-open', d => d.title, id => `learn/reading/${id}`), path: k<'path'>('Learning path', 'graduation-cap', d => d.name, id => `learn/paths/${id}`),
  card: k<'card'>('Card', 'languages', d => d.front.split('\n')[0]!.slice(0, 80), () => 'learn/cards'), moment: k<'moment'>('Moment', 'flag', d => d.title, () => 'life/timeline'), rule: k<'rule'>('Rule', 'filter', d => d.name || 'Rule', () => 'insights/rules'), finding: k<'finding'>('Insight', 'lightbulb', d => d.title, () => 'insights'),
  scenario: k<'scenario'>('What-if', 'chart-line', d => d.name, id => `money/whatif/${id}`), purchase: k<'purchase'>('Planned purchase', 'shopping-cart', d => `${d.name}, ${rupees(d.amount)}`, () => 'money/commitments'), symptom: k<'symptom'>('Symptom', 'bandage', d => d.name, () => 'body/medical/symptoms'),
  settings: k<'settings'>('Settings', 'settings', () => 'Settings', () => 'settings'), backupLog: k<'backupLog'>('Backup', 'download', () => 'Backup', () => 'backup'),
};
export const titleOf = (r: AnyRec): string => { try { return KINDS[r.type].title(r.data as never, r.day) || KINDS[r.type].name; } catch { return KINDS[r.type].name; } };
export const hrefOf = (r: AnyRec): string | null => { const h = KINDS[r.type].href; return h ? `#/${h(r.id, r.data as never, r.day)}` : null; };
/** The second line: kind and date. */
export const detailOf = (r: AnyRec): string => [KINDS[r.type].name, r.day && r.type !== 'day' ? dateMid(r.day) : ''].filter(Boolean).join(' · ');

const FIELD: Record<string, string> = { weightG: 'Weight', everyday: 'Everyday account', opening: 'Opening balance', openingDate: 'Opening date', dayOfMonth: 'Day of the month', labRange: 'Lab range', doseText: 'Dose as written', b64: 'Picture', kcal: 'kcal', from: 'From', rateBp: 'Interest rate', fx: 'Paid in another currency', refNo: 'Reference', fy: 'Financial year', qty: 'How much', min: 'Keep at least', who: 'Who', extra: 'Own fields', with: 'Numbers' };
export const fieldName = (f: string): string => FIELD[f] ?? f.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).toLowerCase().replace(/^./, c => c.toUpperCase());
const MONEY_FIELDS = new Set(['amount', 'limit', 'opening', 'original', 'monthly', 'principal', 'interest', 'value', 'invested', 'planned', 'target', 'price', 'estimate', 'budget']);
const MONEY_TYPES = new Set<RecType>(['account', 'txn', 'budget', 'bill', 'incomePlan', 'savingsGoal', 'allocation', 'debt', 'valuation', 'item', 'trip', 'tripItem', 'purchase', 'project']);
export const moneyField = (type: RecType, f: string): boolean => MONEY_TYPES.has(type) && MONEY_FIELDS.has(f);
/** One field in words, for comparing versions and for reports. */
export function showValue(type: RecType, f: string, v: unknown): string {
  if (v === undefined || v === null || v === '') return 'Empty';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return MONEY_TYPES.has(type) && MONEY_FIELDS.has(f) ? rupees(v) : f === 'weightG' ? `${v / 1000} kg` : String(v);
  if (typeof v === 'string') return /^\d{4}-\d\d-\d\d$/.test(v) ? dateYear(v) : v.length > 400 ? v.slice(0, 400) + '…' : v;
  if (Array.isArray(v)) return v.length ? v.map(x => (typeof x === 'object' && x ? String((x as Record<string, unknown>).text ?? (x as Record<string, unknown>).name ?? (x as Record<string, unknown>).label ?? (x as Record<string, unknown>).id ?? '…') : String(x))).join(', ') : 'Empty';
  const n = Object.keys(v as object).length; return n ? `${n} ${n === 1 ? 'entry' : 'entries'}` : 'Empty';
}
