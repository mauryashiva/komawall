'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Film, Monitor, Plus, Search, Sparkles, Terminal } from 'lucide-react';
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
    <div className="min-h-screen bg-[#06070c] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06070c]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-rose-500/30 via-fuchsia-500/20 to-cyan-500/30 text-white shadow-inner">
              <Film className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-white">
                KomaWall
              </span>
              <span className="ml-2 hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-400 sm:inline-block">
                Anime &amp; Movie Scenes
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sakura, cyber, eclipse..."
                aria-label="Search animations"
                className="w-60 rounded-xl border border-white/10 bg-white/[0.04] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/30 focus:outline-none md:w-72"
              />
            </div>

            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Upload Video</span>
            </Link>

            {featuredSample && (
              <button
                type="button"
                onClick={() => setActiveModalItem(featuredSample)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>CMD Setup</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-transparent p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-rose-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-zinc-300">
                <Sparkles className="h-3 w-3 text-rose-400" />
                <span>Hover any frame to play · Run one URL in CMD on your PC</span>
              </div>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                Living anime &amp; movie scenes for your laptop screen.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Move your cursor over any frame below to trigger real-time 60 FPS motion and parallax. Copy any scene&apos;s command and run it in Windows CMD or Terminal to apply it to your desktop.
              </p>
            </div>

            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Upload Video</span>
            </Link>

            {featuredSample && (
              <div className="w-full max-w-md rounded-2xl border border-white/10 bg-black/50 p-3.5 backdrop-blur-md">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1.5 font-medium text-zinc-300">
                    <Monitor className="h-3.5 w-3.5 text-cyan-400" />
                    Quick CMD Command
                  </span>
                  <span className="uppercase tracking-wider text-zinc-500">
                    {liveSource === 'api' ? 'API Connected' : 'Local Preview'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2">
                  <code className="truncate font-mono text-xs text-emerald-300">
                    {featuredWinCmd}
                  </code>
                  <CopyButton text={featuredWinCmd} label="Copy" />
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-zinc-100'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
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

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'popular' | 'newest' | 'applies')
              }
              aria-label="Sort scenes"
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 focus:border-white/30 focus:outline-none"
            >
              <option value="popular">Most Viewed</option>
              <option value="applies">Most Applied</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </section>

        {filtered.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
            <p className="text-sm font-medium text-zinc-200">
              No animated scenes match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
              className="mt-3 rounded-xl border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <section
            aria-label="Anime and movie animations gallery"
            className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((item) => (
              <AnimationCard
                key={item.id}
                item={item}
                onSelectCommand={setActiveModalItem}
              />
            ))}
          </section>
        )}
      </main>

      <CommandModal
        item={activeModalItem}
        onClose={() => setActiveModalItem(null)}
      />
    </div>
  );
}
