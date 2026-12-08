'use client';

import { useEffect } from 'react';
import { CheckCircle2, Download, ExternalLink, Monitor, Terminal, X } from 'lucide-react';
import Link from 'next/link';
import { ScenePreviewMedia } from '@components/animations/ScenePreviewMedia';
import { CopyButton } from '@components/ui/CopyButton';
import { buildWallpaperCommands } from '@lib/config';
import type { AnimationItem } from '@/types/animation';

interface CommandModalProps {
  item: AnimationItem | null;
  onClose: () => void;
}

export function CommandModal({ item, onClose }: CommandModalProps) {
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const commands = buildWallpaperCommands(item.slug, item.shareUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cmd-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter studio-panel w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/[0.08] bg-[#07080d]">
          <ScenePreviewMedia item={item} active />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c12] via-[#0b0c12]/35 to-black/35" />

          <div className="absolute left-4 top-3.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#efff4f]/30 bg-black/70 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#efff4f] backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#efff4f]" />
              {item.mediaKind === 'video' ? 'Video Loop' : `${item.resolution.fps} FPS Live Scene`}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/65 text-zinc-300 backdrop-blur-md transition hover:border-white/30 hover:bg-black/90 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                Instant Desktop Wallpaper
              </span>
              <h2
                id="cmd-modal-title"
                className="truncate text-xl font-semibold tracking-tight text-white"
              >
                {item.title}
              </h2>
            </div>
            <Link
              href={`/w/${item.slug}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-medium text-zinc-100 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15"
            >
              <span>Full Stage</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-2.5 text-[11px] text-zinc-300">
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#efff4f]/15 font-mono text-[10px] font-semibold text-[#efff4f]">
                1
              </span>
              <span className="truncate">Copy CMD below</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#efff4f]/15 font-mono text-[10px] font-semibold text-[#efff4f]">
                2
              </span>
              <span className="truncate">Paste in Win + R</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">Live in seconds</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#efff4f]/25 bg-[#06070a]/90 p-3.5 shadow-[inset_0_1px_0_rgba(239,255,79,0.12)]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                Windows CMD · Any PC (No Node.js · Auto-installs engine)
              </span>
              <CopyButton text={commands.winNoNode} label="Copy CMD" />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-black/75 px-3.5 py-2.5 font-mono text-xs text-[#efff4f]">
              {commands.winNoNode}
            </pre>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                  <Monitor className="h-3.5 w-3.5 text-cyan-400" />
                  Developer CLI
                </span>
                <CopyButton text={commands.live} label="Copy" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-black/70 px-3 py-2 font-mono text-[11px] text-cyan-300">
                {commands.live}
              </pre>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-zinc-300">
                  Shareable Scene URL
                </span>
                <CopyButton text={item.shareUrl} label="Copy URL" />
              </div>
              <div className="flex items-center rounded-xl border border-white/[0.06] bg-black/70 px-3 py-2 font-mono text-[11px] text-zinc-300">
                <span className="truncate">{item.shareUrl}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
            <p className="text-[11px] text-zinc-500">
              Dev CLI:{' '}
              <code className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-zinc-300">
                {commands.localCli}
              </code>
            </p>
            <div className="flex items-center gap-2">
              <a
                href={item.staticWallpaperUrl}
                download={`${item.slug}-1920x1080.png`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>PNG (1080p)</span>
              </a>
              <a
                href={item.liveSceneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-[#efff4f]"
              >
                <span>{item.mediaKind === 'video' ? 'Open Video' : 'Open Live Scene'}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
