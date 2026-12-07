'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  createSceneParticles,
  renderAnimeScene,
} from '@components/animations/scene-renderer';
import type { AnimationEngineType, AnimationPalette } from '@/types/animation';

interface AnimeSceneCanvasProps {
  engine: AnimationEngineType;
  palette: AnimationPalette;
  active: boolean;
  pointerX?: number;
  pointerY?: number;
  className?: string;
}

/**
 * Renders a crisp anime scene frame when idle and transitions smoothly into a
 * 60fps parallax motion loop when hovered or activated.
 */
export function AnimeSceneCanvas({
  engine,
  palette,
  active,
  pointerX = 0.5,
  pointerY = 0.5,
  className = '',
}: AnimeSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particles = useMemo(() => createSceneParticles(68), []);
  const pointerRef = useRef({ x: pointerX, y: pointerY });
  const timeOffsetRef = useRef(1.4);

  useEffect(() => {
    pointerRef.current = { x: pointerX, y: pointerY };
  }, [pointerX, pointerY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTs = performance.now();

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      return {
        cssW: Math.max(1, rect.width),
        cssH: Math.max(1, rect.height),
        dpr,
      };
    };

    const drawOnce = (elapsedSeconds: number) => {
      const { cssW, cssH, dpr } = syncSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderAnimeScene({
        ctx,
        width: cssW,
        height: cssH,
        timeSeconds: elapsedSeconds,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
        engine,
        palette,
        particles,
        active,
      });
    };

    const observer = new ResizeObserver(() => {
      drawOnce(timeOffsetRef.current);
    });
    observer.observe(canvas);

    if (!active) {
      drawOnce(timeOffsetRef.current);
      return () => {
        observer.disconnect();
      };
    }

    const initialOffset = timeOffsetRef.current;
    startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = initialOffset + (now - startTs) * 0.001;
      timeOffsetRef.current = elapsed;
      drawOnce(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [active, engine, palette, particles]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
    />
  );
}
