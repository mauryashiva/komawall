'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Film, Sparkles, Terminal } from 'lucide-react';
import { ScenePreviewMedia } from '@components/animations/ScenePreviewMedia';
import type { AnimationItem } from '@/types/animation';

interface AnimationCardProps {
  item: AnimationItem;
  index?: number;
  onSelectCommand: (item: AnimationItem) => void;
}

export function AnimationCard({ item, index = 0, onSelectCommand }: AnimationCardProps) {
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

  const rotateY = hovered ? (pointer.x - 0.5) * 7 : 0;
  const rotateX = hovered ? (0.5 - pointer.y) * 5.5 : 0;

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPointer({ x: 0.5, y: 0.5 });
      }}
      onMouseMove={handleMouseMove}
      style={{
        animationDelay: `${Math.min(index * 45, 320)}ms`,
        transform: `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${hovered ? 1.016 : 1})`,
      }}
      className="animate-card-reveal group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0b10] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_40px_-24px_rgba(0,0,0,0.85)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_28px_60px_-22px_rgba(0,0,0,0.95)]"
    >
      <Link
        href={`/w/${item.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#0e1017]"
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
              ? `radial-gradient(300px circle at ${pointer.x * 100}% ${pointer.y * 100}%, rgba(239,255,79,0.13), transparent 60%)`
              : 'none',
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a0b10] via-[#0a0b10]/55 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-wide backdrop-blur-md transition-colors ${
              hovered
                ? 'border-[#efff4f]/35 bg-black/75 text-[#efff4f]'
                : 'border-white/12 bg-black/60 text-zinc-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                hovered ? 'animate-pulse bg-[#efff4f]' : 'bg-zinc-400'
              }`}
            />
            {hovered
              ? 'LIVE MOTION'
              : item.mediaKind === 'video'
                ? 'VIDEO LOOP'
                : `${item.resolution.fps} FPS`}
          </span>

          {item.mediaKind === 'video' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/55 px-2 py-1 text-[10px] font-medium text-zinc-300 backdrop-blur-md">
              <Film className="h-2.5 w-2.5 text-cyan-300" />
              MP4
            </span>
          )}
        </div>

        <span className="absolute right-3 top-3 inline-flex h-8 w-8 translate-y-1 items-center justify-center rounded-full border border-white/15 bg-black/65 text-zinc-100 opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-hover:border-white/30">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] bg-[#0a0b10] px-4 py-3.5">
        <div className="min-w-0">
          <Link
            href={`/w/${item.slug}`}
            className="block truncate text-sm font-semibold tracking-tight text-zinc-100 transition hover:text-white"
          >
            {item.title}
          </Link>
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-zinc-400">
            <Sparkles className="h-3 w-3 shrink-0 text-zinc-500 transition-colors group-hover:text-[#efff4f]" />
            <span className="truncate">{item.seriesMood}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCommand(item)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#efff4f]/45 hover:bg-[#efff4f]/12 hover:text-[#efff4f] active:translate-y-0 active:scale-[0.97]"
        >
          <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
          <span>CMD</span>
        </button>
      </div>
    </article>
  );
}
