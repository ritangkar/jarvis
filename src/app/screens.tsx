// Which screen shows for which address. Areas are fetched when first opened, so the first load stays small.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Shell } from './shell';
import { route } from './router';
import { today } from './boot';
import { Empty, ErrorBoundary, Headline, headPicture, Loading } from '../design/ui';
import { effect } from '@preact/signals';
import { pictureOf } from './pictures';
import { logScreen } from '../data/log';
import { markOpened } from '../areas/shared/day';
import { SheetHost } from '../areas/shared/sheets';

type Load = () => Promise<ComponentType<{ parts: string[] }>>;
const day = () => import('../areas/day/index');
const system = () => import('../areas/system/index');
const PAGES: Record<string, Load> = {
  backup: async () => (await import('../areas/system/backup')).BackupPage, erase: async () => (await import('../areas/system/backup')).Erase,
  views: async () => (await import('../areas/views/index')).Views, search: async () => (await import('../areas/search/index')).Search,
  work: async () => (await import('../areas/work/index')).Work, handoff: async () => (await import('../areas/handoff/index')).Handoff, capabilities: async () => (await import('../areas/handoff/capabilities')).Capabilities,
  mind: async () => (await import('../areas/mind/index')).Mind, profile: async () => (await import('../areas/profile/index')).Profile,
  body: async () => (await import('../areas/body/index')).Body,
  money: async () => (await import('../areas/money/index')).Money,
  life: async () => (await import('../areas/life/index')).Life, household: async () => (await import('../areas/household/index')).Household, travel: async () => (await import('../areas/travel/index')).Travel, learn: async () => (await import('../areas/learn/index')).Learn, insights: async () => (await import('../areas/insights/index')).Insights,
  '': async () => (await day()).Home, day: async () => (await day()).DayPage, calendar: async () => (await day()).Calendar, backlog: async () => (await day()).Backlog, lists: async () => (await day()).Lists, dump: async () => (await day()).Dump, plan: async () => (await day()).PlanPage, focus: async () => (await day()).FocusPage, task: async () => (await day()).OpenTask, appointment: async () => (await day()).OpenAppointment, habits: async () => (await day()).Habits,
  more: async () => (await system()).More, settings: async () => (await system()).Settings, bin: async () => (await system()).Bin, sync: async () => (await system()).Attention, history: async () => (await system()).History,
  ...(import.meta.env.MODE === 'test' || import.meta.env.DEV ? { gallery: async () => (await import('../dev/gallery')).Gallery, test: async () => (await import('../areas/system/test-page')).TestPage } : {}),
};
effect(() => { headPicture.value = pictureOf(route.value.path); });
const got = new Map<string, ComponentType<{ parts: string[] }>>();
function Page({ name, parts }: { name: string; parts: string[] }) {
  const [, again] = useState(0), [bad, setBad] = useState(false), C = got.get(name), load = PAGES[name];
  useEffect(() => { setBad(false); if (!C && load) load().then(c => { got.set(name, c); again(n => n + 1); }, () => setBad(true)); }, [name]);
  if (!load) return <><Headline main="Nothing here." /><Empty action={<a class="btn main" href="#/">Go home</a>}>This address doesn't lead anywhere.</Empty></>;
  if (bad) return <><Headline main="Couldn't open this." /><Empty action={<button type="button" class="btn main" onClick={() => location.reload()}>Try again</button>}>This part of Jarvis is not on this device yet. Connect to the internet and try again. Your entries are safe.</Empty></>;
  return C ? <ErrorBoundary resetKey={route.value.path}><C parts={parts} /></ErrorBoundary> : <><h1 class="vh">Loading</h1><Loading /></>;
}
export function Screens() {
  const { path, parts } = route.value, now = today.value;
  useEffect(() => { void markOpened(now); }, [now]); // Every area is fetched soon after the start, so all of them open without internet.
  useEffect(() => { const t = setTimeout(() => Object.values(PAGES).forEach(l => void l().catch(() => {})), 2500); return () => clearTimeout(t); }, []);
  useEffect(() => { void day().then(m => m.setUpQuick(), () => {}); }, []); useEffect(() => { logScreen(path); }, [path]);
  return <Shell><Page name={parts[0] ?? ''} parts={parts.slice(1)} /><SheetHost /></Shell>;
}
