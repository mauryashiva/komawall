export type AnimationCategory =
  | 'anime-movies'
  | 'shonen-action'
  | 'cyberpunk-anime'
  | 'fantasy-spirit'
  | 'sci-fi-cosmos';

export type AnimationEngineType =
  | 'sakura-twilight'
  | 'cyber-rain'
  | 'crimson-moon'
  | 'spirit-lanterns'
  | 'orbital-starfall'
  | 'thunder-shrine'
  | 'ocean-horizon'
  | 'emerald-wind';

export type AnimationMediaKind = 'video' | 'canvas';

export type StorageProviderKind = 'builtin' | 'local' | 'cloudinary' | 'supabase';

export interface AnimationPalette {
  skyTop: string;
  skyBottom: string;
  accent: string;
  glow: string;
  surface: string;
}

export interface AnimationResolution {
  width: number;
  height: number;
  fps: number;
}

export interface AnimationItem {
  id: string;
  slug: string;
  title: string;
  seriesMood: string;
  description: string;
  category: AnimationCategory;
  mediaKind: AnimationMediaKind;
  engine: AnimationEngineType;
  palette: AnimationPalette;
  resolution: AnimationResolution;
  tags: string[];
  aspectRatios: ('16:9' | '21:9' | '9:16')[];
  videoUrl: string | null;
  thumbnailUrl: string;
  storageProvider: StorageProviderKind;
  views: number;
  applies: number;
  featured: boolean;
  createdAt: string;
  shareUrl: string;
  staticWallpaperUrl: string;
  liveSceneUrl: string;
  cliManifestUrl: string;
  winScriptUrl?: string;
  cmdCommand: string;
  winCommand?: string;
}

export const CATEGORY_LABELS: Record<AnimationCategory | 'all', string> = {
  all: 'All Scenes',
  'anime-movies': 'Anime Movies',
  'shonen-action': 'Shonen Action',
  'cyberpunk-anime': 'Cyberpunk',
  'fantasy-spirit': 'Fantasy Spirit',
  'sci-fi-cosmos': 'Sci-Fi Cosmos',
};
