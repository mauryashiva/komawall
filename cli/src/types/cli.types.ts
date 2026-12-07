export interface CliManifest {
  slug: string;
  title: string;
  category: string;
  mediaKind?: 'video' | 'canvas';
  engine: string;
  resolution: {
    width: number;
    height: number;
    fps: number;
  };
  shareUrl: string;
  videoUrl?: string | null;
  thumbnailUrl?: string;
  staticWallpaperUrl: string;
  liveSceneUrl: string;
  applyTrackUrl: string;
  command: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string | string[];
}

export interface ParsedTarget {
  slug: string;
  manifestCandidates: string[];
}

export interface SetWallpaperOptions {
  target: string;
  live: boolean;
  dryRun: boolean;
  apiBaseUrl?: string;
}
