'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Film,
  Monitor,
  Plus,
  Search,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { AnimationCard } from '@components/animations/AnimationCard';
import { CommandModal } from '@components/modals/CommandModal';
import { CopyButton } from '@components/ui/CopyButton';
import { buildWallpaperCommands, FRONTEND_CONFIG } from '@lib/config';
import {
  CATEGORY_LABELS,
  type AnimationCategory,
  type AnimationItem,
} from '@/types/animation';

interface AnimationGalleryClientProps {
  initialItems: AnimationItem[];
  source: 'api' | 'fallback';
}

const CATEGORIES: (AnimationCategory | 'all')[] = [
  'all',
  'anime-movies',
  'shonen-action',
  'cyberpunk-anime',
  'fantasy-spirit',
  'sci-fi-cosmos',
];

export function AnimationGalleryClient({
  initialItems,
  source,
}: AnimationGalleryClientProps) {
  const [syncedItems, setSyncedItems] = useState<AnimationItem[] | null>(null);
  const [liveSource, setLiveSource] = useState<'api' | 'fallback'>(source);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<AnimationCategory | 'all'>('all');
  const [sort, setSort] = useState<'popular' | 'newest' | 'applies'>('newest');
  const [activeModalItem, setActiveModalItem] = useState<AnimationItem | null>(
    null,
  );

  const items = syncedItems ?? initialItems;

  useEffect(() => {
    let cancelled = false;
    const syncCatalog = async () => {
      try {
        const res = await fetch(
          `${FRONTEND_CONFIG.apiUrl}/api/v1/animations?sort=newest`,
          { cache: 'no-store' },
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          success?: boolean;
          data?: AnimationItem[];
        };
        if (!cancelled && json.success && Array.isArray(json.data)) {
          setSyncedItems(json.data);
          setLiveSource('api');
        }
      } catch {
        // Keep initial SSR/fallback items if backend is offline.
      }
    };

    void syncCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (category !== 'all' && item.category !== category) {
          return false;
        }
        if (q) {
          const hay = [
            item.title,
            item.seriesMood,
            item.description,
            ...item.tags,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'newest') {
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
        }
        if (sort === 'applies') {
          return b.applies - a.applies;
        }
        return b.views - a.views;
      });
  }, [category, items, query, sort]);

  const featuredSample = items[0] ?? null;
  const featuredWinCmd = featuredSample
    ? featuredSample.winCommand ??
      buildWallpaperCommands(featuredSample.slug, featuredSample.shareUrl)
        .winNoNode
    : '';

  return (
    <div className="relative min-h-screen bg-[#050508] text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-studio-dots opacity-45 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 h-[360px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#efff4f]/[0.07] blur-[120px]"
      />

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#050508]/75 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#10121a] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition group-hover:border-[#efff4f]/40">
              <Film className="h-4 w-4 text-[#efff4f]" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base font-semibold tracking-tight text-white">
                KomaWall
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                60 FPS STUDIO
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scenes, cyber, video..."
                aria-label="Search animations"
                className="w-60 rounded-xl border border-white/[0.09] bg-white/[0.035] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 transition focus:border-white/25 focus:bg-white/[0.06] focus:outline-none md:w-72"
              />
            </div>

            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-sm transition hover:bg-[#efff4f] active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Upload</span>
            </Link>

            {featuredSample && (
              <button
                type="button"
                onClick={() => setActiveModalItem(featuredSample)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#efff4f]/40 hover:bg-[#efff4f]/10 hover:text-[#efff4f]"
              >
                <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                <span className="hidden xs:inline sm:inline">CMD Setup</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <section className="animate-fade-up studio-panel relative overflow-hidden rounded-3xl border border-white/[0.09] p-6 sm:p-9 lg:p-10">
          <div className="animate-float-slow pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-cyan-400/[0.09] blur-[90px]" />
          <div className="animate-float-slow pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-[#efff4f]/[0.06] blur-[100px]" style={{ animationDelay: '-4.5s' }} />

          <div className="relative grid gap-8 lg:grid-cols-[1.22fr_0.98fr] lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-300 backdrop-blur-md">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#efff4f]" />
                <span>Hover to preview motion · One command on any Windows PC</span>
              </div>

              <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl sm:leading-[1.05]">
                Living scenes &amp; videos for your Windows desktop.
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
                Hover any card to trigger live 60 FPS motion and cursor parallax, or upload your own MP4 / WebM clips. Copy one command and paste into Windows CMD — no Node.js install needed.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 shadow-lg shadow-white/10 transition hover:bg-[#efff4f] active:scale-[0.98]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Upload Your Video</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                {featuredSample && (
                  <button
                    type="button"
                    onClick={() => setActiveModalItem(featuredSample)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  >
                    <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                    <span>Open Featured CMD</span>
                  </button>
                )}

                <div className="flex items-center gap-3 pl-1 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    <Zap className="h-3 w-3 text-[#efff4f]" />
                    Instant Win + R
                  </span>
                  <span>·</span>
                  <span>MP4 / WebM / Interactive</span>
                </div>
              </div>
            </div>

            {featuredSample ? (
              <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#06070b]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_-24px_rgba(0,0,0,0.9)] transition duration-300 hover:border-white/20">
                <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.025] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="ml-2 flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                      <Monitor className="h-3.5 w-3.5 text-cyan-400" />
                      Quick CMD · {featuredSample.title}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        liveSource === 'api' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {liveSource === 'api' ? 'API LIVE' : 'PREVIEW'}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-black/80 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500">
                        &gt;
                      </span>
                      <code className="truncate font-mono text-xs text-[#efff4f]">
                        {featuredWinCmd}
                      </code>
                    </div>
                    <CopyButton text={featuredWinCmd} label="Copy" />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3 text-[#efff4f]" />
                      Works on any Windows 10/11 PC without Node.js
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveModalItem(featuredSample)}
                      className="font-medium text-zinc-300 transition hover:text-[#efff4f]"
                    >
                      All options →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#06070b]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <div className="mb-3 flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                    <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                    3-Step Desktop Workflow
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    NO NODE.JS
                  </span>
                </div>
                <div className="space-y-2 text-xs text-zinc-300">
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                    <span>1. Upload any MP4 / WebM loop</span>
                    <span className="font-mono text-[10px] text-cyan-300">Cloud CDN</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                    <span>2. Copy generated Windows CMD</span>
                    <span className="font-mono text-[10px] text-[#efff4f]">1-Click</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                    <span>3. Paste into Win + R &amp; press Enter</span>
                    <span className="font-mono text-[10px] text-emerald-300">Live PC</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
                    active
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:hidden">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scenes..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />
            </div>

            <span className="hidden font-mono text-[11px] text-zinc-500 md:inline">
              {filtered.length} {filtered.length === 1 ? 'scene' : 'scenes'}
            </span>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'popular' | 'newest' | 'applies')
              }
              aria-label="Sort scenes"
              className="rounded-xl border border-white/10 bg-[#0b0c12] px-3 py-1.5 text-xs font-medium text-zinc-200 transition focus:border-white/30 focus:outline-none"
            >
              <option value="popular">Most Viewed</option>
              <option value="applies">Most Applied</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </section>

        {filtered.length === 0 ? (
          items.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-20 text-center">
              <p className="text-sm font-medium text-zinc-100">
                No uploaded video wallpapers yet.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Upload an .mp4 or .webm clip to publish your first live desktop scene.
              </p>
              <Link
                href="/upload"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-[#efff4f]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Upload Your First Video</span>
              </Link>
            </div>
          ) : (
            <div className="mt-10 rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-20 text-center">
              <p className="text-sm font-medium text-zinc-200">
                No uploaded scenes match {query ? `"${query}"` : 'this filter'}.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Try another keyword or reset category filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="mt-4 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2 text-xs font-medium text-white transition hover:bg-white/[0.15]"
              >
                Reset filters
              </button>
            </div>
          )
        ) : (
          <section
            aria-label="Animated scenes and live wallpaper gallery"
            className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((item, idx) => (
              <AnimationCard
                key={item.id}
                item={item}
                index={idx}
                onSelectCommand={setActiveModalItem}
              />
            ))}
          </section>
        )}

        <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-300">KomaWall</span>
            <span>·</span>
            <span>60 FPS desktop wallpaper studio for any video loop</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/upload" className="text-zinc-400 transition hover:text-white">
              Upload Video
            </Link>
            {featuredSample && (
              <button
                type="button"
                onClick={() => setActiveModalItem(featuredSample)}
                className="text-zinc-400 transition hover:text-[#efff4f]"
              >
                CMD Guide
              </button>
            )}
          </div>
        </footer>
      </main>

      <CommandModal
        item={activeModalItem}
        onClose={() => setActiveModalItem(null)}
      />
    </div>
  );
}
