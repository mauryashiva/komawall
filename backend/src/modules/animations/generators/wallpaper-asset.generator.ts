import { deflateSync } from 'node:zlib';
import type { AnimationItem } from '@modules/animations/types/animation.types.js';

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createPngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, 'ascii');
  const lengthBytes = Buffer.allocUnsafe(4);
  lengthBytes.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBytes = Buffer.allocUnsafe(4);
  crcBytes.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lengthBytes, typeBytes, data, crcBytes]);
}

function parseHexColor(hex: string): RgbColor {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  return {
    r: (value >> 16) & 0xff,
    g: (value >> 8) & 0xff,
    b: value & 0xff,
  };
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextRandom(seedRef: { state: number }): number {
  seedRef.state = (Math.imul(1664525, seedRef.state) + 1013904223) >>> 0;
  return seedRef.state / 0x100000000;
}

function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

const pngCache = new Map<string, Buffer>();

/**
 * Generates a deterministic 1920x1080 PNG wallpaper directly in memory
 * with zero native binary dependencies, suitable for Windows/macOS/Linux desktop wallpapers.
 */
export function generateWallpaperPng(item: AnimationItem): Buffer {
  const cached = pngCache.get(item.slug);
  if (cached) {
    return cached;
  }

  const width = item.resolution.width;
  const height = item.resolution.height;
  const stride = 1 + width * 3;
  const raw = Buffer.allocUnsafe(stride * height);

  const skyTop = parseHexColor(item.palette.skyTop);
  const skyBottom = parseHexColor(item.palette.skyBottom);
  const accent = parseHexColor(item.palette.accent);
  const glow = parseHexColor(item.palette.glow);
  const surface = parseHexColor(item.palette.surface);

  const seedRef = { state: hashSeed(item.slug) };
  const orbX = width * (0.38 + nextRandom(seedRef) * 0.24);
  const orbY = height * (0.28 + nextRandom(seedRef) * 0.16);
  const orbRadius = height * 0.14;
  const glowRadius = orbRadius * 2.9;

  // Precompute skyline / mountain silhouette per x column
  const ridgeFar = new Float32Array(width);
  const ridgeNear = new Float32Array(width);
  const phaseA = nextRandom(seedRef) * Math.PI * 2;
  const phaseB = nextRandom(seedRef) * Math.PI * 2;

  for (let x = 0; x < width; x += 1) {
    const nx = x / width;
    if (item.engine === 'cyber-rain') {
      const blockFar = Math.floor(nx * 28);
      const blockNear = Math.floor(nx * 18);
      const farJitter = ((Math.sin(blockFar * 12.9898 + phaseA) * 43758.5453) % 1 + 1) % 1;
      const nearJitter = ((Math.sin(blockNear * 78.233 + phaseB) * 19341.21) % 1 + 1) % 1;
      ridgeFar[x] = height * (0.62 + farJitter * 0.16);
      ridgeNear[x] = height * (0.72 + nearJitter * 0.15);
    } else {
      ridgeFar[x] =
        height *
        (0.67 +
          0.06 * Math.sin(nx * 7 + phaseA) +
          0.03 * Math.cos(nx * 17 + phaseB));
      ridgeNear[x] =
        height *
        (0.77 +
          0.05 * Math.sin(nx * 5.2 + phaseB) +
          0.025 * Math.sin(nx * 14 + phaseA));
    }
  }

  // Generate glowing anime sky + sun/eclipse + silhouette layers
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // PNG filter type 0 (None)
    const ty = y / (height - 1);
    const skyCurve = Math.pow(ty, 0.85);
    const baseR = lerpChannel(skyTop.r, skyBottom.r, skyCurve);
    const baseG = lerpChannel(skyTop.g, skyBottom.g, skyCurve);
    const baseB = lerpChannel(skyTop.b, skyBottom.b, skyCurve);
    const dy = y - orbY;

    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 3;
      if (y >= ridgeNear[x]) {
        raw[px] = surface.r;
        raw[px + 1] = surface.g;
        raw[px + 2] = surface.b;
        continue;
      }

      if (y >= ridgeFar[x]) {
        raw[px] = lerpChannel(surface.r, skyTop.r, 0.35);
        raw[px + 1] = lerpChannel(surface.g, skyTop.g, 0.35);
        raw[px + 2] = lerpChannel(surface.b, skyTop.b, 0.35);
        continue;
      }

      let r = baseR;
      let g = baseG;
      let b = baseB;

      const dx = x - orbX;
      const distSq = dx * dx + dy * dy;
      if (distSq < glowRadius * glowRadius) {
        const dist = Math.sqrt(distSq);
        if (dist <= orbRadius) {
          const coreMix = item.engine === 'crimson-moon' && dist < orbRadius * 0.82 ? 0.15 : 0.92;
          r = lerpChannel(r, glow.r, coreMix);
          g = lerpChannel(g, glow.g, coreMix);
          b = lerpChannel(b, glow.b, coreMix);
        } else {
          const halo = Math.pow(1 - (dist - orbRadius) / (glowRadius - orbRadius), 2.2) * 0.55;
          r = clampByte(r + accent.r * halo);
          g = clampByte(g + accent.g * halo);
          b = clampByte(b + accent.b * halo);
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  // Stamp deterministic drifting particles / stars / sakura embers
  const particleCount = 140;
  for (let i = 0; i < particleCount; i += 1) {
    const cx = Math.floor(nextRandom(seedRef) * width);
    const cy = Math.floor(nextRandom(seedRef) * height * 0.8);
    const radius = 1 + Math.floor(nextRandom(seedRef) * 4);
    const useGlow = nextRandom(seedRef) > 0.45;
    const pColor = useGlow ? glow : accent;

    for (let oy = -radius; oy <= radius; oy += 1) {
      const py = cy + oy;
      if (py < 0 || py >= height) continue;
      for (let ox = -radius; ox <= radius; ox += 1) {
        const pxX = cx + ox;
        if (pxX < 0 || pxX >= width) continue;
        const d2 = ox * ox + oy * oy;
        if (d2 > radius * radius) continue;
        const alpha = (1 - Math.sqrt(d2) / (radius + 0.5)) * 0.85;
        const idx = py * stride + 1 + pxX * 3;
        raw[idx] = clampByte(lerpChannel(raw[idx], pColor.r, alpha));
        raw[idx + 1] = clampByte(lerpChannel(raw[idx + 1], pColor.g, alpha));
        raw[idx + 2] = clampByte(lerpChannel(raw[idx + 2], pColor.b, alpha));
      }
    }
  }

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0; // compression method
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace method

  const compressed = deflateSync(raw, { level: 3 });

  const png = Buffer.concat([
    PNG_SIGNATURE,
    createPngChunk('IHDR', ihdr),
    createPngChunk('IDAT', compressed),
    createPngChunk('IEND', Buffer.alloc(0)),
  ]);

  pngCache.set(item.slug, png);
  return png;
}

/**
 * Generates a standalone 60fps HTML5 Canvas live wallpaper page that can run
 * in Lively Wallpaper on Windows or fullscreen in any modern browser.
 */
export function generateLiveWallpaperHtml(item: AnimationItem): string {
  const safeTitle = item.title.replace(/[<>&"']/g, '');
  const configJson = JSON.stringify({
    engine: item.engine,
    palette: item.palette,
    fps: item.resolution.fps,
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} — KomaWall Live Scene</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: ${item.palette.surface}; }
    canvas { display: block; width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <canvas id="scene"></canvas>
  <script>
    const CONFIG = ${configJson};
    const canvas = document.getElementById('scene');
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let mouseX = 0.5;
    let mouseY = 0.5;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      mouseX = e.clientX / Math.max(width, 1);
      mouseY = e.clientY / Math.max(height, 1);
    });
    resize();

    const particles = Array.from({ length: 110 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      size: 1.5 + Math.random() * 4.5,
      speed: 0.08 + Math.random() * 0.25,
      drift: (Math.random() - 0.5) * 0.08,
      phase: idx * 0.7,
    }));

    function drawFrame(now) {
      const t = now * 0.001;
      const px = (mouseX - 0.5) * 32;
      const py = (mouseY - 0.5) * 20;

      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, CONFIG.palette.skyTop);
      sky.addColorStop(1, CONFIG.palette.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const orbX = width * 0.5 + px * 0.8;
      const orbY = height * 0.36 + py * 0.8;
      const orbR = Math.min(width, height) * 0.14;
      const halo = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 2.8);
      halo.addColorStop(0, CONFIG.palette.glow);
      halo.addColorStop(0.45, CONFIG.palette.accent + '66');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.engine === 'crimson-moon' ? '#16040a' : CONFIG.palette.glow;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.palette.surface;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 24) {
        const nx = x / width;
        const ridge = height * 0.76 + Math.sin(nx * 6 + 0.4) * 38 + Math.cos(nx * 14) * 14 + py * 0.4;
        ctx.lineTo(x, ridge);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      for (const p of particles) {
        const yFlow = CONFIG.engine === 'crimson-moon' || CONFIG.engine === 'spirit-lanterns'
          ? (1 - ((p.y + t * p.speed * 0.35) % 1))
          : ((p.y + t * p.speed * 0.35) % 1);
        const xFlow = (p.x + Math.sin(t + p.phase) * 0.02 + t * p.drift + 10) % 1;
        const sx = xFlow * width + px * (p.size * 0.22);
        const sy = yFlow * height + py * (p.size * 0.16);
        ctx.fillStyle = p.phase % 2 > 1 ? CONFIG.palette.accent : CONFIG.palette.glow;
        ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.4 + p.phase));
        if (CONFIG.engine === 'cyber-rain') {
          ctx.fillRect(sx, sy, 1.8, p.size * 5.2);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(drawFrame);
    }

    requestAnimationFrame(drawFrame);
  </script>
</body>
</html>`;
}
