import type { ComponentChildren } from 'preact';
import { Headline, Tabs } from '../../design/ui';
import { HeadActions } from '../../app/shell';
import { href } from '../../app/router';
const TABS: [string, string][] = [['mind/goals', 'Goals'], ['mind/notes', 'Notes'], ['mind/journal', 'Journal'], ['mind/reviews', 'Reviews']];
export function MindPage({ at, date = 'Mind', main, second, children }: { at: string; date?: ComponentChildren; main: string; second?: string; children: ComponentChildren }) { return <><Headline date={date} main={main} second={second} actions={<HeadActions />} /><Tabs label="Mind" current={href(at)} items={TABS.map(([p, t]) => [href(p), t])} />{children}</>; }
