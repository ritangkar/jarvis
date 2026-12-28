// Upgrades old records one format step at a time (NFR-09). Records are upgraded when read and saved in the new form at their next edit.
import { SCHEMA_VERSION, type RecType } from './schema.gen';
import type { AnyRec } from './db';

/** steps[type][n] turns format n into n + 1. Add one tested function per change; never edit an old one. */
export type Steps = Partial<Record<RecType, Record<number, (data: Record<string, unknown>) => Record<string, unknown>>>>;
export const STEPS: Steps = {};

export function upgrade(rec: AnyRec, steps: Steps = STEPS, target = SCHEMA_VERSION): AnyRec {
  if (rec.v >= target) return rec;
  let data = rec.data as unknown as Record<string, unknown>;
  for (let v = rec.v; v < target; v++) data = steps[rec.type]?.[v]?.(data) ?? data;
  return { ...rec, v: target, data } as unknown as AnyRec;
}
