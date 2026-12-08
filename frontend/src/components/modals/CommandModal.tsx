'use client';

import { Download, ExternalLink, Terminal, X } from 'lucide-react';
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
  if (!item) return null;

  const commands = buildWallpaperCommands(item.slug, item.shareUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cmd-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/10">
          <ScenePreviewMedia item={item} active />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-black/30" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 transition hover:bg-black/85"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-300">
                Ready for Laptop &amp; PC
              </span>
              <h2
                id="cmd-modal-title"
                className="text-lg font-semibold text-white"
              >
                {item.title}
              </h2>
            </div>
            <Link
              href={`/w/${item.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/60 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
            >
              <span>Full Stage</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                Windows CMD (Any PC · No Node.js Needed · Auto-installs Lively if missing)
              </span>
              <CopyButton text={commands.winNoNode} label="Copy CMD" />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-emerald-400/25 bg-black/80 px-3.5 py-2.5 font-mono text-xs text-emerald-300">
              {commands.winNoNode}
            </pre>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Developer CLI (if Node.js &amp; KomaWall CLI installed)
              </span>
              <CopyButton text={commands.live} label="Copy Live CLI" />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 font-mono text-xs text-cyan-300">
              {commands.live}
            </pre>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Shareable Scene URL (or Local CLI Dev Command)
              </span>
              <CopyButton text={item.shareUrl} label="Copy URL" />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 font-mono text-xs text-zinc-300">
              <span className="truncate">{item.shareUrl}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <p className="text-[11px] text-zinc-400">
              Local dev shortcut:{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-zinc-200">
                {commands.localCli}
              </code>
            </p>
            <div className="flex items-center gap-2">
              <a
                href={item.staticWallpaperUrl}
                download={`${item.slug}-1920x1080.png`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>PNG (1080p)</span>
              </a>
              <a
                href={item.liveSceneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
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
