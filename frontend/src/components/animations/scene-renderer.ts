import type { AnimationEngineType, AnimationPalette } from '@/types/animation';

export interface SceneParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  layer: number;
}

export interface SceneRenderOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSeconds: number;
  pointerX: number;
  pointerY: number;
  engine: AnimationEngineType;
  palette: AnimationPalette;
  particles: SceneParticle[];
  active: boolean;
}

export function createSceneParticles(count = 72): SceneParticle[] {
  return Array.from({ length: count }, (_, idx) => ({
    x: ((idx * 0.6180339887) % 1),
    y: ((idx * 0.3819660113) % 1),
    size: 1.5 + ((idx * 17) % 10) * 0.35,
    speed: 0.08 + ((idx * 29) % 10) * 0.022,
    drift: (((idx * 13) % 10) - 4.5) * 0.015,
    phase: idx * 0.85,
    layer: 0.4 + ((idx * 7) % 5) * 0.25,
  }));
}

function drawSkyAndOrb(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  px: number,
  py: number,
  t: number,
  engine: AnimationEngineType,
  palette: AnimationPalette,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const orbX = width * 0.52 + px * 0.7;
  const orbY = height * 0.36 + py * 0.6;
  const orbR = Math.min(width, height) * 0.14;
  const pulse = 1 + Math.sin(t * 1.8) * 0.05;

  const halo = ctx.createRadialGradient(
    orbX,
    orbY,
    orbR * 0.15,
    orbX,
    orbY,
    orbR * 2.9 * pulse,
  );
  halo.addColorStop(0, palette.glow);
  halo.addColorStop(0.45, `${palette.accent}66`);
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 2.9 * pulse, 0, Math.PI * 2);
  ctx.fill();

  if (engine === 'orbital-starfall') {
    // Aurora ribbon wave
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(8, height * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 0; x <= width; x += 18) {
      const nx = x / width;
      const y =
        height * 0.28 +
        Math.sin(nx * 5 + t * 0.9) * height * 0.07 +
        py * 0.3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = engine === 'crimson-moon' ? '#140308' : palette.glow;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 0.85, 0, Math.PI * 2);
  ctx.fill();

  if (engine === 'crimson-moon') {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(2, orbR * 0.07);
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.87, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLandscape(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  px: number,
  py: number,
  t: number,
  engine: AnimationEngineType,
  palette: AnimationPalette,
): void {
  if (engine === 'cyber-rain') {
    const buildingCount = 16;
    const colW = width / buildingCount;
    for (let i = 0; i < buildingCount; i += 1) {
      const hFactor = 0.22 + ((Math.sin(i * 19.3) + 1) * 0.5) * 0.3;
      const bx = i * colW + px * 0.35;
      const by = height * (1 - hFactor) + py * 0.25;
      ctx.fillStyle = i % 2 === 0 ? palette.surface : `${palette.skyTop}dd`;
      ctx.fillRect(bx - 4, by, colW + 8, height - by + 20);

      if (i % 3 === 0) {
        ctx.fillStyle = i % 2 === 0 ? palette.accent : palette.glow;
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 2 + i);
        ctx.fillRect(bx + colW * 0.25, by + 16, colW * 0.45, 3);
        ctx.globalAlpha = 1;
      }
    }
    return;
  }

  if (engine === 'ocean-horizon') {
    const horizonY = height * 0.68 + py * 0.2;
    const sea = ctx.createLinearGradient(0, horizonY, 0, height);
    sea.addColorStop(0, palette.skyTop);
    sea.addColorStop(1, palette.surface);
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 14; r += 1) {
      const ratio = r / 14;
      const y = horizonY + 8 + ratio * (height - horizonY - 12);
      const waveOffset = Math.sin(t * 1.6 + r) * 16 + px * ratio * 0.5;
      const span = width * (0.08 + ratio * 0.22);
      ctx.globalAlpha = 0.15 + (1 - ratio) * 0.35;
      ctx.beginPath();
      ctx.moveTo(width * 0.52 - span + waveOffset, y);
      ctx.lineTo(width * 0.52 + span + waveOffset, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }

  // Far mountain ridge
  ctx.fillStyle = `${palette.skyTop}cc`;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 20) {
    const nx = x / width;
    const ridgeY =
      height * 0.67 +
      Math.sin(nx * 6.5 + 0.5) * height * 0.06 +
      Math.cos(nx * 14) * height * 0.02 +
      py * 0.25;
    ctx.lineTo(x + px * 0.2, ridgeY);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Near foreground ridge
  ctx.fillStyle = palette.surface;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 18) {
    const nx = x / width;
    const ridgeY =
      height * 0.77 +
      Math.sin(nx * 5 + 2.1) * height * 0.05 +
      Math.sin(nx * 13) * height * 0.018 +
      py * 0.45;
    ctx.lineTo(x + px * 0.45, ridgeY);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (engine === 'thunder-shrine') {
    // Minimal Torii gate silhouette on hill crest
    const tx = width * 0.52 + px * 0.5;
    const ty = height * 0.74 + py * 0.45;
    const gateW = Math.min(width, height) * 0.16;
    const gateH = gateW * 0.85;
    ctx.fillStyle = palette.surface;
    ctx.fillRect(tx - gateW * 0.32, ty - gateH, gateW * 0.08, gateH);
    ctx.fillRect(tx + gateW * 0.24, ty - gateH, gateW * 0.08, gateH);
    ctx.fillRect(tx - gateW * 0.48, ty - gateH, gateW * 0.96, gateH * 0.11);
    ctx.fillRect(tx - gateW * 0.38, ty - gateH * 0.74, gateW * 0.76, gateH * 0.07);
  }
}

function drawParticles(options: SceneRenderOptions): void {
  const { ctx, width, height, timeSeconds: t, pointerX, pointerY, engine, palette, particles, active } = options;
  const px = (pointerX - 0.5) * 28;
  const py = (pointerY - 0.5) * 18;

  for (const p of particles) {
    const upward =
      engine === 'crimson-moon' ||
      engine === 'spirit-lanterns' ||
      engine === 'emerald-wind';
    const progressY = upward
      ? 1 - ((p.y + t * p.speed * 0.32) % 1)
      : (p.y + t * p.speed * 0.32) % 1;
    const progressX = (p.x + Math.sin(t * 0.9 + p.phase) * 0.025 + t * p.drift + 10) % 1;

    const sx = progressX * width + px * p.layer * 0.65;
    const sy = progressY * height + py * p.layer * 0.45;

    ctx.save();
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.5 + p.phase));
    ctx.fillStyle = p.phase % 2 > 1 ? palette.accent : palette.glow;

    if (engine === 'cyber-rain') {
      ctx.strokeStyle = p.phase % 2 > 1 ? palette.accent : palette.glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 4, sy + p.size * 5.2);
      ctx.stroke();
    } else if (engine === 'sakura-twilight') {
      ctx.translate(sx, sy);
      ctx.rotate(t * 1.4 + p.phase);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (engine === 'spirit-lanterns' && p.size > 3.2) {
      ctx.fillStyle = palette.glow;
      ctx.fillRect(sx - p.size * 0.9, sy - p.size * 1.2, p.size * 1.8, p.size * 2.4);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (active && engine === 'thunder-shrine' && Math.sin(t * 4.3) > 0.92) {
    ctx.save();
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    const startX = width * 0.3 + ((Math.sin(t * 12) + 1) * 0.25) * width;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + 18, height * 0.22);
    ctx.lineTo(startX - 14, height * 0.42);
    ctx.lineTo(startX + 12, height * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  if (active && engine === 'orbital-starfall') {
    const cycle = (t * 0.35) % 1;
    const cx = width * (0.15 + cycle * 0.7);
    const cy = height * (0.12 + cycle * 0.28);
    ctx.save();
    const trail = ctx.createLinearGradient(cx - 75, cy - 30, cx, cy);
    trail.addColorStop(0, 'transparent');
    trail.addColorStop(1, palette.glow);
    ctx.strokeStyle = trail;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 75, cy - 30);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderAnimeScene(options: SceneRenderOptions): void {
  const { ctx, width, height, timeSeconds, pointerX, pointerY, engine, palette } = options;
  const px = (pointerX - 0.5) * 28;
  const py = (pointerY - 0.5) * 18;

  drawSkyAndOrb(ctx, width, height, px, py, timeSeconds, engine, palette);
  drawLandscape(ctx, width, height, px, py, timeSeconds, engine, palette);
  drawParticles(options);
}
