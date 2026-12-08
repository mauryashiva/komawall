import type { AnimationItem } from '@/types/animation';

/**
 * Fallback catalog when backend API is temporarily unreachable.
 * Built-in preset scenes have been removed so only real uploaded videos are listed.
 */
export const FALLBACK_ANIMATIONS: AnimationItem[] = [];
