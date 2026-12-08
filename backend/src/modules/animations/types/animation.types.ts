import type { StorageProviderName } from '@modules/storage/storage.types.js';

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
  thumbnailUrl: string | null;
  storageProvider: StorageProviderName | 'builtin';
  storageVideoKey?: string;
  storageThumbnailKey?: string;
  views: number;
  applies: number;
  featured: boolean;
  createdAt: string;
}

export interface AnimationPublicItem extends Omit<AnimationItem, 'thumbnailUrl'> {
  thumbnailUrl: string;
  shareUrl: string;
  staticWallpaperUrl: string;
  liveSceneUrl: string;
  cliManifestUrl: string;
  winScriptUrl: string;
  cmdCommand: string;
  winCommand: string;
}

export interface CliWallpaperManifest {
  slug: string;
  title: string;
  category: AnimationCategory;
  mediaKind: AnimationMediaKind;
  engine: AnimationEngineType;
  palette: AnimationPalette;
  resolution: AnimationResolution;
  shareUrl: string;
  videoUrl: string | null;
  thumbnailUrl: string;
  staticWallpaperUrl: string;
  liveSceneUrl: string;
  applyTrackUrl: string;
  command: string;
}
