// Puts invented records into the stand-in cloud.
import type { World } from './help';
import type { AnyRec } from '../../src/data/db';
export type Seed = [type: string, id: string, data: object, day?: string | null];
export function seed(w: World, rows: Seed[]): void { w.cloud.meta = { schema: 1, activeSet: 'main', deleting: false }; for (const [type, id, data, day = null] of rows) w.cloud.set('main').set(id, { id, type, day, v: 1, createdAt: 1, editedAt: 1, editedBy: 'dev_seed', syncedAt: (w.cloud.time += 60_000), opId: `op_${id}`, deletedAt: null, data } as unknown as AnyRec); }
