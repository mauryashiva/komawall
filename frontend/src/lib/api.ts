import { FALLBACK_ANIMATIONS } from '@lib/animations-fallback';
import { FRONTEND_CONFIG } from '@lib/config';
import type { AnimationCategory, AnimationItem } from '@/types/animation';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export interface FetchAnimationsParams {
  q?: string;
  category?: AnimationCategory | 'all';
  sort?: 'popular' | 'newest' | 'applies';
}

function filterFallback(params: FetchAnimationsParams): AnimationItem[] {
  const search = params.q?.trim().toLowerCase();
  const list = FALLBACK_ANIMATIONS.filter((item) => {
    if (params.category && params.category !== 'all' && item.category !== params.category) {
      return false;
    }
    if (search) {
      const hay = [item.title, item.seriesMood, item.description, ...item.tags]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(search)) {
        return false;
      }
    }
    return true;
  });

  return list.sort((a, b) => {
    if (params.sort === 'newest') return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    if (params.sort === 'applies') return b.applies - a.applies;
    return b.views - a.views;
  });
}

/**
 * Fetches animations from NestJS API with fast timeout and graceful fallback
 * so builds and offline/cold-start renders remain resilient.
 */
export async function fetchAnimations(
  params: FetchAnimationsParams = {},
): Promise<{ items: AnimationItem[]; source: 'api' | 'fallback' }> {
  try {
    const query = new URLSearchParams();
    if (params.q?.trim()) query.set('q', params.q.trim());
    if (params.category && params.category !== 'all') {
      query.set('category', params.category);
    }
    if (params.sort) query.set('sort', params.sort);

    const qs = query.toString();
    const url = `${FRONTEND_CONFIG.apiUrl}/api/v1/animations${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`API returned ${res.status}`);
    }
    const json = (await res.json()) as ApiEnvelope<AnimationItem[]>;
    if (json.success && Array.isArray(json.data)) {
      return { items: json.data, source: 'api' };
    }
  } catch {
    // Fallback keeps SSR and local previews working even before NestJS starts.
  }

  return { items: filterFallback(params), source: 'fallback' };
}

export async function fetchAnimationBySlug(
  slug: string,
): Promise<AnimationItem | null> {
  try {
    const res = await fetch(
      `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/${encodeURIComponent(slug)}`,
      {
        signal: AbortSignal.timeout(2500),
        cache: 'no-store',
      },
    );
    if (res.ok) {
      const json = (await res.json()) as ApiEnvelope<AnimationItem>;
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch {
    // Fallback to static seed catalog when API is offline.
  }

  return FALLBACK_ANIMATIONS.find((item) => item.slug === slug) ?? null;
}
