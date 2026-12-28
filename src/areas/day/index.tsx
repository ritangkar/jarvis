import { useEffect } from 'preact/hooks';
import { Empty, Headline, Loading } from '../../design/ui';
import { useTypes } from '../shared/data';
import { openRecord } from './editor';
import { PLAN_TYPES } from './service';
import { useState } from 'preact/hooks';
export { Home } from './today';
export { DayPage } from './home';
export { Calendar, Backlog } from './calendar';
export { Lists } from './lists';
export { Dump } from './dump';
export { FocusPage } from './focus';
export { Habits } from '../habits/index';
export { setUpQuick } from './quick';
const Open = (kind: 'task' | 'appointment') => ({ parts }: { parts: string[] }) => {
  const ready = useTypes(PLAN_TYPES), [none, setNone] = useState(false); useEffect(() => { if (ready && !openRecord(kind, parts[0] ?? '')) setNone(true); }, [ready]);
  return none ? <><Headline main="Not found." /><Empty action={<a class="btn main" href="#/bin">Look in the bin</a>}>This is not here any more.</Empty></> : <Loading />;
};
export const OpenTask = Open('task'), OpenAppointment = Open('appointment');
