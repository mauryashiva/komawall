'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sparkles, Terminal } from 'lucide-react';
import { ScenePreviewMedia } from '@components/animations/ScenePreviewMedia';
import type { AnimationItem } from '@/types/animation';

interface AnimationCardProps {
  item: AnimationItem;
  onSelectCommand: (item: AnimationItem) => void;
}

export function AnimationCard({ item, onSelectCommand }: AnimationCardProps) {
  const [hovered, setHovered] = useState(false);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
    setPointer({
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
    });
  };

  const rotateY = hovered ? (pointer.x - 0.5) * 8 : 0;
  const rotateX = hovered ? (0.5 - pointer.y) * 6 : 0;

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPointer({ x: 0.5, y: 0.5 });
      }}
      onMouseMove={handleMouseMove}
      style={{
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${hovered ? 1.015 : 1})`,
      }}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 shadow-lg shadow-black/40 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:border-white/25 hover:shadow-2xl"
    >
      <Link
        href={`/w/${item.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-zinc-900"
      >
        <ScenePreviewMedia
          item={item}
          active={hovered}
          pointerX={pointer.x}
          pointerY={pointer.y}
        />

        <div
          aria-hidden="true"
          style={{
            background: hovered
              ? `radial-gradient(280px circle at ${pointer.x * 100}% ${pointer.y * 100}%, rgba(255,255,255,0.16), transparent 60%)`
              : 'none',
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-zinc-950 via-zinc-950/45 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                hovered ? 'animate-pulse bg-emerald-400' : 'bg-zinc-400'
              }`}
            />
            {hovered ? 'LIVE HOVER' : `${item.resolution.fps} FPS`}
          </span>
        </div>

        <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 opacity-0 backdrop-blur-md transition duration-200 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0">
          <Link
            href={`/w/${item.slug}`}
            className="block truncate text-sm font-semibold text-zinc-100 transition hover:text-white"
          >
            {item.title}
          </Link>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-400">
            <Sparkles className="h-3 w-3 shrink-0 text-zinc-500" />
            <span className="truncate">{item.seriesMood}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCommand(item)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:border-white/30 hover:bg-white/15 active:scale-[0.98]"
        >
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          <span>CMD</span>
        </button>
      </div>
    </article>
  );
}
