// Laptop lock after 2 hours without use (FR-SYS-03, D-100). Pure timing, plus the order in which things are cleared.
export const IDLE = 2 * 60 * 60_000, WARN = 60_000, SAVE_EVERY = 60_000;
export type IdleState = 'fine' | 'warn' | 'lock';
/** Works from saved times, so it also covers sleep and a closed tab. */
export function idleState(kind: string | undefined, lastActive: number | null, now: number): IdleState {
  if (kind !== 'laptop' || lastActive === null) return 'fine';
  const idle = now - lastActive;
  return idle >= IDLE ? 'lock' : idle >= IDLE - WARN ? 'warn' : 'fine';
}

export type ClearResult = 'cleared' | 'waiting' | 'attention';
export interface ClearSteps { counts(): Promise<{ waiting: number; attention: number }>; send(): Promise<void>; wipe(): Promise<void>; signOut(): Promise<void> }
/** Nothing is removed from the device while an entry has not reached the cloud. */
export async function clearDevice(s: ClearSteps): Promise<ClearResult> {
  let c = await s.counts();
  if (c.waiting) { await s.send().catch(() => {}); c = await s.counts(); }
  if (c.attention) return 'attention';
  if (c.waiting) return 'waiting';
  await s.wipe(); await s.signOut().catch(() => {}); // offline sign-out still clears the local sign-in
  return 'cleared';
}
