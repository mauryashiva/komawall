'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Laptop,
  Pause,
  Play,
  Smartphone,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { ScenePreviewMedia } from '@components/animations/ScenePreviewMedia';
import { CopyButton } from '@components/ui/CopyButton';
import { buildWallpaperCommands } from '@lib/config';
import { CATEGORY_LABELS, type AnimationItem } from '@/types/animation';

interface SceneDetailClientProps {
  item: AnimationItem;
}

export function SceneDetailClient({ item }: SceneDetailClientProps) {
  const [playing, setPlaying] = useState(true);
  const [frameMode, setFrameMode] = useState<'desktop' | 'portrait'>('desktop');
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });

  const commands = buildWallpaperCommands(item.slug, item.shareUrl);

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(rect.width, 1))),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(rect.height, 1))),
    });
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[460px] bg-studio-dots opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/3 top-0 h-80 w-[560px] -translate-y-1/2 rounded-full bg-cyan-400/[0.06] blur-[120px]"
      />

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#050508]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Gallery</span>
            </Link>
            <span className="hidden font-mono text-xs text-zinc-500 sm:inline">
              /w/{item.slug}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#efff4f]" />
              {CATEGORY_LABELS[item.category]}
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
        <div className="lg:col-span-7">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.09] bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => setFrameMode('desktop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  frameMode === 'desktop'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Laptop className="h-3.5 w-3.5" />
                <span>Desktop (16:9)</span>
              </button>
              <button
                type="button"
                onClick={() => setFrameMode('portrait')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  frameMode === 'portrait'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Portrait (9:16)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPlaying((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.1] hover:text-white"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#efff4f]" />
                  <span>Pause Motion</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Resume Motion</span>
                </>
              )}
            </button>
          </div>

          <div
            onMouseMove={handleMove}
            onMouseLeave={() => setPointer({ x: 0.5, y: 0.5 })}
            className="studio-panel relative flex items-center justify-center rounded-3xl border border-white/[0.09] p-3.5 sm:p-4"
          >
            <div
              className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[#07080d] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                frameMode === 'desktop'
                  ? 'aspect-video w-full'
                  : 'aspect-[9/16] w-full max-w-[300px]'
              }`}
            >
              <ScenePreviewMedia
                item={item}
                active={playing}
                pointerX={pointer.x}
                pointerY={pointer.y}
              />

              <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-medium text-zinc-200 backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    playing ? 'animate-pulse bg-[#efff4f]' : 'bg-zinc-500'
                  }`}
                />
                {playing ? 'LIVE STAGE' : 'PAUSED'}
              </div>

              {frameMode === 'desktop' ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 bottom-2.5 flex items-center justify-between rounded-xl border border-white/10 bg-black/35 px-3 py-1.5 backdrop-blur-md"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-cyan-300/80" />
                    <span className="h-2 w-2 rounded-sm bg-white/30" />
                    <span className="h-2 w-2 rounded-sm bg-white/30" />
                  </div>
                  <span className="font-mono text-[9px] text-zinc-300/80">
                    Windows Desktop Preview
                  </span>
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-10 text-center"
                >
                  <span className="font-mono text-2xl font-semibold tracking-tight text-white/85 drop-shadow">
                    09:41
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="studio-panel rounded-3xl border border-white/[0.08] p-5 sm:p-6">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#efff4f]">
              <Sparkles className="h-3 w-3" />
              <span>{item.seriesMood}</span>
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {item.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
              {item.description}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-2xl border border-white/[0.08] bg-black/40 p-3 text-center">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Resolution
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-zinc-100">
                  {item.resolution.width}×{item.resolution.height}
                </p>
              </div>
              <div className="border-x border-white/[0.07]">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Frame Rate
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-zinc-100">
                  {item.resolution.fps} FPS
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Applies
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-[#efff4f]">
                  {item.applies.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="studio-panel space-y-3.5 rounded-3xl border border-white/[0.09] p-5">
            <div className="rounded-2xl border border-[#efff4f]/25 bg-black/60 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                  <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                  Windows CMD · Any PC (No Node.js Needed)
                </span>
                <CopyButton text={commands.winNoNode} label="Copy CMD" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-black/80 px-3 py-2.5 font-mono text-xs text-[#efff4f]">
                {commands.winNoNode}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Developer CLI (Node.js + Lively)
                </span>
                <CopyButton text={commands.live} label="Copy CLI" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-black/70 px-3 py-2 font-mono text-xs text-cyan-300">
                {commands.live}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Local Repo CLI Dev Command
                </span>
                <CopyButton text={commands.localCli} label="Copy Dev" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-black/70 px-3 py-2 font-mono text-xs text-zinc-300">
                {commands.localCli}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Shareable Scene URL
                </span>
                <CopyButton text={item.shareUrl} label="Copy URL" />
              </div>
              <div className="truncate rounded-xl border border-white/[0.08] bg-black/60 px-3 py-2 font-mono text-xs text-zinc-400">
                {item.shareUrl}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={item.staticWallpaperUrl}
              download={`${item.slug}-1920x1080.png`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.12]"
            >
              <Download className="h-4 w-4" />
              <span>Download 1080p PNG</span>
            </a>
            <a
              href={item.liveSceneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-[#efff4f]"
            >
              <span>{item.mediaKind === 'video' ? 'Open Video Stream' : 'Open Live 60 FPS'}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
