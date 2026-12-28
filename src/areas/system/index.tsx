import { OldVersions } from './safety';
export { Bin, Attention } from './safety';
export { More } from './areas';
export { Settings } from './settings';
export const History = ({ parts }: { parts: string[] }) => <OldVersions id={parts[0] ?? ''} />;
