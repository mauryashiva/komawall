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
    <div className="min-h-screen bg-[#06070c] text-zinc-100">
      <header className="border-b border-white/10 bg-[#06070c]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to KomaWall Gallery</span>
          </Link>

          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-300">
            {CATEGORY_LABELS[item.category]}
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFrameMode('desktop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  frameMode === 'desktop'
                    ? 'bg-white text-zinc-950'
                    : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                }`}
              >
                <Laptop className="h-3.5 w-3.5" />
                <span>Laptop / PC (16:9)</span>
              </button>
              <button
                type="button"
                onClick={() => setFrameMode('portrait')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  frameMode === 'portrait'
                    ? 'bg-white text-zinc-950'
                    : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Lock Frame (9:16)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPlaying((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>
          </div>

          <div
            onMouseMove={handleMove}
            onMouseLeave={() => setPointer({ x: 0.5, y: 0.5 })}
            className="flex items-center justify-center rounded-3xl border border-white/10 bg-zinc-950 p-3 shadow-2xl"
          >
            <div
              className={`relative overflow-hidden rounded-2xl border border-white/10 transition-all duration-300 ${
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
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-rose-300">
              {item.seriesMood}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">
              {item.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
              {item.description}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 text-center">
            <div>
              <p className="text-[11px] text-zinc-500">Resolution</p>
              <p className="mt-0.5 text-xs font-semibold text-zinc-100">
                {item.resolution.width}×{item.resolution.height}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Motion</p>
              <p className="mt-0.5 text-xs font-semibold text-zinc-100">
                {item.resolution.fps} FPS
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Applies</p>
              <p className="mt-0.5 text-xs font-semibold text-emerald-300">
                {item.applies.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-3.5 rounded-2xl border border-white/10 bg-zinc-950/90 p-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                  <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                  Moving Live Desktop Mode (Lively Wallpaper)
                </span>
                <CopyButton text={commands.live} label="Copy Live CMD" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black px-3 py-2.5 font-mono text-xs text-emerald-300">
                {commands.live}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Static Still Wallpaper Only (built-in Windows)
                </span>
                <CopyButton text={commands.globalCmd} label="Copy Static" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black px-3 py-2.5 font-mono text-xs text-cyan-300">
                {commands.globalCmd}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Local Repo CLI Dev Command
                </span>
                <CopyButton text={commands.localCli} label="Copy Dev" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black px-3 py-2.5 font-mono text-xs text-zinc-300">
                {commands.localCli}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Shareable Scene URL
                </span>
                <CopyButton text={item.shareUrl} label="Copy URL" />
              </div>
              <div className="truncate rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-zinc-400">
                {item.shareUrl}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={item.staticWallpaperUrl}
              download={`${item.slug}-1920x1080.png`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Download className="h-4 w-4" />
              <span>Download 1080p PNG</span>
            </a>
            <a
              href={item.liveSceneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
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
