// All areas: every section one press away, in the order and with the names of the sidebar and the tabs. Each says how it stands.
import { Headline } from '../../design/ui';
import { Icon, type IconName } from '../../design/icon';
import type { RecType } from '../../data/schema.gen';
import { MODULES, type Module } from '../../app/map';
import { href } from '../../app/router';
import { HeadActions } from '../../app/shell';
import { sync } from '../../app/boot';
import { store, today, useTypes } from '../shared/data';
import { dayOf } from '../shared/day';
import { addDays, diffDays, monthOf } from '../../rules/dates';
import { dateMid, dateShort, plural, rupees } from '../../rules/format';
import { itemsOn } from '../../rules/plan';
import { goalState, spentIn, unpaidBills, worthOn } from '../../rules/book';
import { sayTotal } from '../../rules/body';
import { sayDue } from '../../rules/upkeep';
import { habitCount, habits } from '../habits/service';
import { planData, PLAN_TYPES } from '../day/service';
import { accounts, balanceNow, book, categories, history, MONEY_TYPES, view } from '../money/service';
import { kcalOn, sessions } from '../body/service';

const TYPES: RecType[] = [...new Set<RecType>([...PLAN_TYPES, ...MONEY_TYPES, 'list', 'note', 'achievement', 'skill', 'trip', 'card', 'item', 'stock', 'contact', 'document', 'moment', 'finding', 'project', 'session', 'medicine'])];
const n = (count: number, word: string, none: string, many?: string): string => (count ? plural(count, word, many) : none);
/** One short fact for each section, from what was logged. Nothing is guessed: with no records it says what the section is for. */
const SAY: Record<string, [icon: IconName, say: () => string]> = {
  focus: ['star', () => 'Top three'], calendar: ['calendar', () => n(itemsOn(today.value, planData()).length, 'thing', 'Free today') + (itemsOn(today.value, planData()).length ? ' today' : '')], habits: ['repeat', () => { const c = habitCount(today.value); return habits().length ? (c.all ? `${c.done} of ${c.all} today` : 'None due today') : 'Small daily things'; }], lists: ['list-checks', () => n(store.all('list').length, 'list', 'Groceries, packing')],
  'money/list': ['receipt-indian-rupee', () => { const t = today.value, s = spentIn(history(), new Set(categories(true).map(c => c.id)), `${monthOf(t)}-01`, t); return s ? `${rupees(s)} spent` : 'Nothing spent'; }], 'money/bills': ['calendar-days', () => n(unpaidBills(book(), addDays(today.value, 30)).length, 'due soon', 'All paid', 'due soon')], 'money/goals': ['piggy-bank', () => { const g = store.all('savingsGoal'), s = g.reduce((x, y) => x + Math.max(0, goalState(y, store.all('allocation'), view().period).saved), 0); return g.length ? `${rupees(s)} saved` : 'Save for something'; }], 'money/accounts': ['landmark', () => { const b = balanceNow(), a = accounts().filter(x => x.data.type !== 'card'); return a.length ? rupees(a.reduce((s, x) => s + (b[x.id] ?? 0), 0)) : 'Bank, cash, cards'; }], 'money/forecast': ['chart-line', () => 'Forecast, what if'], 'money/worth': ['scale', () => (accounts().length ? rupees(worthOn(book(), today.value).total) : 'Funds, FDs')],
  'body/food': ['utensils', () => { const k = kcalOn(today.value); return k ? `${sayTotal(k, 'kcal')} today` : 'Nothing today yet'; }], 'body/workout': ['dumbbell', () => { const l = sessions().map(s => s.day).sort().pop(); return l ? `Last on ${dateShort(l)}` : 'Routines, records'; }], 'body/checkin': ['heart-pulse', () => { const d = dayOf(today.value); return d.sleep || d.mood || d.energy ? 'Done today' : 'Not yet today'; }], 'body/medical/medicines': ['stethoscope', () => n(store.all('medicine').filter(m => !m.data.end || m.data.end >= today.value).length, 'medicine', 'Visits, results')],
  'mind/goals': ['target', () => { const g = store.all('goal').filter(x => x.data.status === 'active').length; return g ? `${g} active` : 'Where to go'; }], 'mind/notes': ['file-text', () => n(store.all('note').length, 'note', 'Things to keep')], 'mind/journal': ['book-open', () => { const l = store.all('day').filter(d => Object.values(d.data.journal ?? {}).some(j => j.text)).map(d => d.day!).sort().pop(); return l ? (l === today.value ? 'Written today' : `Last on ${dateShort(l)}`) : 'Two questions'; }], 'mind/reviews': ['flag', () => 'Look back'], 'views/board': ['image', () => 'Vision board'], 'views/letter': ['mail', () => 'Once a week'],
  'work/projects': ['square-kanban', () => { const p = store.all('project').filter(x => x.data.status === 'active' && !x.data.archived).length; return p ? `${p} active` : 'None active'; }], 'work/targets': ['star', () => n(store.all('achievement').length, 'achievement', 'And targets')], 'work/skills': ['sprout', () => n(store.all('skill').length, 'skill', 'And career')], 'work/feedback': ['message-square', () => 'And feedback'],
  'life/timeline': ['flag', () => n(store.all('moment').length, 'moment', 'Your story so far')], household: ['house', () => { const low = store.all('stock').filter(s => s.data.min !== undefined && s.data.qty <= s.data.min).length; return low ? `${low} running low` : n(store.all('item').length, 'thing', 'Things, chores'); }], travel: ['map', () => { const t = store.all('trip').filter(x => x.data.end >= today.value && x.data.status !== 'cancelled').sort((a, b) => a.data.start.localeCompare(b.data.start))[0]; return t ? (t.data.start <= today.value ? `${t.data.name}, now` : `${t.data.name}, ${sayDue(t.data.start, today.value)}`) : 'Trips and plans'; }], learn: ['graduation-cap', () => n(store.all('card').length, 'card', 'Cards, books')], 'life/people': ['users', () => n(store.all('contact').length, 'person', 'Who matters', 'people')], 'profile/documents': ['id-card', () => { const l = store.all('document').filter(d => !d.data.archived), soon = l.filter(d => d.data.expiry && diffDays(today.value, d.data.expiry) >= 0 && diffDays(today.value, d.data.expiry) <= 60)[0]; return soon ? `One ends ${dateMid(soon.data.expiry!)}` : n(l.length, 'paper', 'IDs, warranties'); }],
  insights: ['lightbulb', () => { const f = store.all('finding').filter(x => (x.data.state ?? 'new') === 'new').length; return f ? `${f} new` : 'Nothing new'; }], 'insights/rules': ['sliders-horizontal', () => 'What to notice'], 'insights/quality': ['circle-check', () => 'Gaps, doubles'], 'insights/changes': ['history', () => 'What was edited'], 'insights/status': ['activity', () => (sync?.phase.value === 'idle' ? 'All synced' : 'Sync, storage')],
};
type Way = [path: string, name: string];
/** Each area shows an even number of sections, so no card ends with a hole. */
const EXTRA: Record<string, Way[]> = { today: [['focus', 'Focus']], mind: [['views/letter', 'Weekly letter']], life: [['life/timeline', 'Timeline']] }, LEAVE: Record<string, string[]> = { insights: ['insights/changes'] };
const waysOf = (m: Module): Way[] => [...m.groups.filter(g => g.name !== 'Overview' && g.pages[0]![0] !== '').map((g): Way => [g.pages[0]![0], g.name]), ...(EXTRA[m.id] ?? [])].filter(([p]) => !LEAVE[m.id]?.includes(p));
const TOOLS: [string, string, IconName, string][] = [['settings', 'Settings', 'settings', 'Look, device'], ['backup', 'Backup', 'download', 'A file you keep'], ['bin', 'Bin', 'trash-2', 'Kept for 30 days'], ['insights/changes', 'Changes', 'history', 'What was edited'], ['capabilities', 'Capabilities', 'shield-check', 'What it can do'], ['handoff', 'Handoff', 'message-square', 'For Claude']];
const Cell = ({ to, name, icon, say }: { to: string; name: string; icon: IconName; say: string }) => <a href={href(to)}><i><Icon name={icon} /></i><span>{name}<small>{say}</small></span></a>;
export function More() {
  const ready = useTypes(TYPES); // The page stands at once; the facts join when the records are read.
  return <><Headline date="All areas" main="" actions={<HeadActions />} /><nav aria-label="All areas" class="areas">{[...MODULES.slice(3), ...MODULES.slice(0, 3)].map(m => <section key={m.id} aria-label={m.name}><a class="mod-h" href={href(m.path)}>{m.name}<Icon name="chevron-right" small /></a><div class="cells">{waysOf(m).map(([p, name]) => <Cell key={p} to={p} name={name} icon={SAY[p]?.[0] ?? m.icon} say={ready ? SAY[p]?.[1]() ?? '' : '\u00a0'} />)}</div></section>)}
    <section aria-label="Jarvis"><h2 class="mod-h">Jarvis</h2><div class="cells">{TOOLS.map(([p, name, icon, say]) => <Cell key={p} to={p} name={name} icon={icon} say={say} />)}</div></section></nav></>;
}
