// Prompts from the areas. Each later part adds its own here.
import type { VNode } from 'preact';
import type { IconName } from '../../design/icon';
import type { Prompt } from '../../rules/prompts';
export interface HomePrompt extends Prompt { icon: IconName; text: string; action: VNode }
export const morePrompts = (_day: string): HomePrompt[] => [];
