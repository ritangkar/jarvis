// Fills the owner's user ID into the security rules, on the device only. The ID is never committed (D-097, TD-06).
export function fillRules(template: string, uid: string): string {
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) throw new Error('That is not a valid user ID.');
  const out = template.replaceAll('OWNER_UID', uid);
  if (out.includes('OWNER_UID') || !out.includes(`uid == '${uid}'`)) throw new Error('The rules could not be filled in.');
  return out;
}
