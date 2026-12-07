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
        <div className="min-h-screen bg-[#06070c] px-6 py-16 text-center text-sm text-zinc-400">
          Loading anime scene...
        </div>
      }
    >
      <SceneDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
