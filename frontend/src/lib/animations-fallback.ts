import { FRONTEND_CONFIG } from '@lib/config';
import type {
  AnimationCategory,
  AnimationEngineType,
  AnimationItem,
  AnimationPalette,
} from '@/types/animation';

interface SeedBlueprint {
  id: string;
  slug: string;
  title: string;
  seriesMood: string;
  description: string;
  category: AnimationCategory;
  engine: AnimationEngineType;
  palette: AnimationPalette;
  tags: string[];
  aspectRatios: ('16:9' | '21:9' | '9:16')[];
  views: number;
  applies: number;
  featured: boolean;
  createdAt: string;
}

function hydrateSeed(item: SeedBlueprint): AnimationItem {
  const shareUrl = `${FRONTEND_CONFIG.appUrl}/w/${item.slug}`;
  const apiBase = `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/${item.slug}`;
  const isLocal =
    FRONTEND_CONFIG.appUrl.includes('localhost') ||
    FRONTEND_CONFIG.appUrl.includes('127.0.0.1');
  const winScriptUrl = `${FRONTEND_CONFIG.appUrl}/api/win/${item.slug}`;

  return {
    ...item,
    mediaKind: 'canvas',
    resolution: { width: 1920, height: 1080, fps: 60 },
    videoUrl: null,
    thumbnailUrl: `${apiBase}/wallpaper.png`,
    storageProvider: 'builtin',
    shareUrl,
    staticWallpaperUrl: `${apiBase}/wallpaper.png`,
    liveSceneUrl: `${apiBase}/live.html`,
    cliManifestUrl: `${apiBase}/cli`,
    winScriptUrl,
    cmdCommand: isLocal
      ? `${FRONTEND_CONFIG.cliPackage} set ${shareUrl}`
      : `npx ${FRONTEND_CONFIG.cliPackage} set ${shareUrl}`,
    winCommand: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm '${winScriptUrl}' | iex"`,
  };
}

const BLUEPRINTS: SeedBlueprint[] = [
  {
    id: 'kw-001',
    slug: 'sakura-twilight-express',
    title: 'Sakura Twilight Express',
    seriesMood: 'Shinkai Sky Cinema',
    description:
      'Golden-hour cumulus clouds drifting behind an elevated rail crossing while cherry blossom petals glide in warm wind.',
    category: 'anime-movies',
    engine: 'sakura-twilight',
    palette: {
      skyTop: '#1d1138',
      skyBottom: '#f26a8d',
      accent: '#ffb3c6',
      glow: '#ffd166',
      surface: '#120b24',
    },
    tags: ['sakura', 'twilight', 'train', 'cinema', 'clouds'],
    aspectRatios: ['16:9', '21:9', '9:16'],
    views: 18420,
    applies: 6290,
    featured: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'kw-002',
    slug: 'cyber-neo-tokyo-rain',
    title: 'Neo-Tokyo Midnight Rain',
    seriesMood: 'Cyberpunk OVA',
    description:
      'Neon magenta and cyan skyscrapers shimmering through diagonal rain streaks over wet rooftop reflections.',
    category: 'cyberpunk-anime',
    engine: 'cyber-rain',
    palette: {
      skyTop: '#060818',
      skyBottom: '#1c1147',
      accent: '#00f5d4',
      glow: '#ff2a85',
      surface: '#050712',
    },
    tags: ['cyberpunk', 'rain', 'neon', 'tokyo', 'night'],
    aspectRatios: ['16:9', '21:9', '9:16'],
    views: 21540,
    applies: 7810,
    featured: true,
    createdAt: '2026-12-02T09:30:00.000Z',
  },
  {
    id: 'kw-003',
    slug: 'crimson-eclipse-slash',
    title: 'Crimson Eclipse Slash',
    seriesMood: 'Dark Shonen Arc',
    description:
      'A towering crimson eclipse rises over jagged mountain peaks while glowing embers and blade sparks spiral upward.',
    category: 'shonen-action',
    engine: 'crimson-moon',
    palette: {
      skyTop: '#0e0409',
      skyBottom: '#5c0c24',
      accent: '#ff4d6d',
      glow: '#ff9e00',
      surface: '#090205',
    },
    tags: ['eclipse', 'embers', 'katana', 'crimson', 'dark'],
    aspectRatios: ['16:9', '9:16'],
    views: 26390,
    applies: 9420,
    featured: true,
    createdAt: '2026-12-03T11:15:00.000Z',
  },
  {
    id: 'kw-004',
    slug: 'spirit-lantern-valley',
    title: 'Spirit Lantern Valley',
    seriesMood: 'Ghibli Spirit Fantasy',
    description:
      'Warm paper lanterns floating above a misty twilight forest lake with dancing golden fireflies.',
    category: 'fantasy-spirit',
    engine: 'spirit-lanterns',
    palette: {
      skyTop: '#081b26',
      skyBottom: '#194d5c',
      accent: '#ffd166',
      glow: '#ff9f1c',
      surface: '#051118',
    },
    tags: ['lanterns', 'spirit', 'forest', 'fireflies', 'chill'],
    aspectRatios: ['16:9', '21:9', '9:16'],
    views: 15980,
    applies: 5410,
    featured: true,
    createdAt: '2026-12-04T07:45:00.000Z',
  },
  {
    id: 'kw-005',
    slug: 'orbital-starfall-comet',
    title: 'Orbital Starfall Comet',
    seriesMood: 'Anime Film Finale',
    description:
      'A luminous twin-tail comet slices across an indigo starfield while aurora ribbons ripple over distant peaks.',
    category: 'sci-fi-cosmos',
    engine: 'orbital-starfall',
    palette: {
      skyTop: '#070b24',
      skyBottom: '#1b2b6b',
      accent: '#7bf1a8',
      glow: '#72efdd',
      surface: '#040717',
    },
    tags: ['comet', 'stars', 'aurora', 'space', 'movie'],
    aspectRatios: ['16:9', '21:9', '9:16'],
    views: 19840,
    applies: 6820,
    featured: true,
    createdAt: '2026-12-05T14:20:00.000Z',
  },
  {
    id: 'kw-006',
    slug: 'thunder-shrine-storm',
    title: 'Thunder Shrine Storm',
    seriesMood: 'Samurai Tempest',
    description:
      'Electric violet lightning illuminates an ancient cliffside torii shrine amidst rushing storm winds.',
    category: 'shonen-action',
    engine: 'thunder-shrine',
    palette: {
      skyTop: '#0d091f',
      skyBottom: '#311b5c',
      accent: '#c77dff',
      glow: '#70e0ff',
      surface: '#080514',
    },
    tags: ['thunder', 'torii', 'storm', 'lightning', 'violet'],
    aspectRatios: ['16:9', '9:16'],
    views: 14110,
    applies: 4930,
    featured: false,
    createdAt: '2026-12-05T18:00:00.000Z',
  },
  {
    id: 'kw-007',
    slug: 'azure-tide-horizon',
    title: 'Azure Tide Horizon',
    seriesMood: 'Summer Anime Coast',
    description:
      'Sunlight sparkles across rolling turquoise ocean swells beneath towering summer anime cloud castles.',
    category: 'anime-movies',
    engine: 'ocean-horizon',
    palette: {
      skyTop: '#0c356a',
      skyBottom: '#279eff',
      accent: '#a5f3fc',
      glow: '#fef08a',
      surface: '#072247',
    },
    tags: ['ocean', 'summer', 'clouds', 'blue', 'calm'],
    aspectRatios: ['16:9', '21:9'],
    views: 12730,
    applies: 4120,
    featured: false,
    createdAt: '2026-12-06T06:10:00.000Z',
  },
  {
    id: 'kw-008',
    slug: 'emerald-wind-sanctuary',
    title: 'Emerald Wind Sanctuary',
    seriesMood: 'Sky Ruins Fantasy',
    description:
      'Floating jade stone monoliths drift above sunlit emerald meadows as wind-borne spores shimmer across the sky.',
    category: 'fantasy-spirit',
    engine: 'emerald-wind',
    palette: {
      skyTop: '#06261e',
      skyBottom: '#136f63',
      accent: '#80ffdb',
      glow: '#d8f3dc',
      surface: '#041a15',
    },
    tags: ['emerald', 'wind', 'ruins', 'fantasy', 'floating'],
    aspectRatios: ['16:9', '21:9', '9:16'],
    views: 11250,
    applies: 3890,
    featured: false,
    createdAt: '2026-12-06T12:40:00.000Z',
  },
];

export const FALLBACK_ANIMATIONS: AnimationItem[] = BLUEPRINTS.map(hydrateSeed);
