import type { ComponentChildren } from 'preact';
import { Headline, Tabs } from '../../design/ui';
import { HeadActions } from '../../app/shell';
import { href } from '../../app/router';
const TABS: [string, string][] = [['views/board', 'Vision board'], ['views/dots', 'Year in dots'], ['views/map', 'Goal map'], ['views/wheel', 'Balance wheel'], ['views/letter', 'Weekly letter']];
export function ViewPage({ at, date = 'Views', main, second, children }: { at: string; date?: ComponentChildren; main: string; second?: string; children: ComponentChildren }) { return <><Headline date={date} main={main} second={second} actions={<HeadActions />} /><Tabs label="Views" current={href(at)} items={TABS.map(([p, t]) => [href(p), t])} />{children}</>; }
