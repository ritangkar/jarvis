import { CalmPage } from './calm';
import { Loading } from '../../design/ui';
import { useTypes } from '../shared/data';
import { Goals } from './goals';
import { Journal } from './journal';
import { Notes } from './notes';
import { Reviews } from './reviews';
import { MIND_TYPES } from './service';
export function Mind({ parts }: { parts: string[] }) {
  const ready = useTypes(MIND_TYPES), [p, id] = parts; if (!ready) return <Loading />;
  switch (p) { case 'breathe': return <CalmPage />; case 'notes': return <Notes id={id} />; case 'journal': return <Journal />; case 'reviews': return <Reviews parts={parts.slice(1)} />; default: return <Goals id={id} />; }
}
