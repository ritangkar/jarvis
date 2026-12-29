// The first day, and a device whose records were deleted elsewhere.
import { Button, Card } from '../../design/ui';
import { today, wipeDevice } from '../../app/boot';
import { href } from '../../app/router';
import { setSettings } from '../shared/settings';
import { openHabit } from '../habits/index';
import { openAccount } from '../money/forms';
import { openEditor } from './editor';

/** Everything was deleted from another device. What is still here goes only when the user says so. */
export const GoneCard = () => <Card title="Your records were deleted from another device"><p>What you see is the last copy on this device. It can't be synced any more.</p><div class="actions foot"><a class="btn" href={href('backup')}>Download it first</a><Button kind="danger" onClick={() => void wipeDevice('elsewhere')}>Clear this device</Button></div></Card>;
export const FirstSteps = () => <section class="hcard" aria-label="Start with one thing"><div class="hhead"><h2>Start with one thing</h2></div><div class="starters"><Button icon="circle-check" onClick={() => openEditor(null, { date: today.value })}>Add a task</Button><Button icon="repeat" onClick={() => openHabit()}>Add a habit</Button><Button icon="wallet" onClick={() => openAccount()}>Add an account</Button><a class="btn" href={href('money/bills')}>Add your bills</a><a class="btn" href={href('body/targets')}>Set food and water targets</a><a class="btn" href={href('work/start')}>Import from your portfolio</a><a class="btn" href={href('dump')}>Write a brain dump</a><Button small onClick={() => void setSettings(s => ({ ...s, setupDone: true }))}>I'll do it later</Button></div></section>;

