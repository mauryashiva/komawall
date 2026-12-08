import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SceneDetailClient } from '@components/animations/SceneDetailClient';
import { FALLBACK_ANIMATIONS } from '@lib/animations-fallback';
import { fetchAnimationBySlug } from '@lib/api';

export function generateStaticParams() {
  return FALLBACK_ANIMATIONS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/w/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const item = await fetchAnimationBySlug(slug);
  if (!item) {
    return { title: 'Scene Not Found — KomaWall' };
  }
  return {
    title: `${item.title} — KomaWall`,
    description: item.description,
    openGraph: {
      title: `${item.title} — KomaWall`,
      description: item.description,
      images: [item.staticWallpaperUrl],
    },
  };
}

async function SceneDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const item = await fetchAnimationBySlug(slug);
  if (!item) {
    notFound();
  }
  return <SceneDetailClient item={item} />;
}

export default function SceneDetailPage({ params }: PageProps<'/w/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050508] bg-studio-dots">
          <div className="h-16 border-b border-white/[0.07] bg-[#050508]/80" />
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.35fr_0.95fr]">
              <div className="skeleton-shimmer aspect-video rounded-3xl border border-white/[0.07] bg-white/[0.025]" />
              <div className="skeleton-shimmer h-[420px] rounded-3xl border border-white/[0.07] bg-white/[0.025]" />
            </div>
          </div>
        </div>
      }
    >
      <SceneDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
