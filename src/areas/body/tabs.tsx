import type { ComponentChildren } from 'preact';
import { Headline, Tabs } from '../../design/ui';
import { HeadActions } from '../../app/shell';
import { href } from '../../app/router';
const TABS: [string, string][] = [['body', 'Overview'], ['body/food', 'Food'], ['body/workout', 'Workout'], ['body/checkin', 'Check-in'], ['body/trends', 'Trends'], ['body/progress', 'Progress'], ['body/recovery', 'Recovery'], ['body/medical/medicines', 'Medical']];
export function BodyPage({ at, date = 'Body', main, second, children }: { at: string; date?: ComponentChildren; main: string; second?: string; children: ComponentChildren }) { return <><Headline date={date} main={main} second={second} actions={<HeadActions />} /><Tabs label="Body" current={href(at)} items={TABS.map(([p, t]) => [href(p), t])} />{children}</>; }
