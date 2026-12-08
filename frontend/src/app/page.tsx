import { Suspense } from 'react';
import { AnimationGalleryClient } from '@components/animations/AnimationGalleryClient';
import { fetchAnimations } from '@lib/api';

async function GalleryLoader() {
  const { items, source } = await fetchAnimations({ sort: 'newest' });
  return <AnimationGalleryClient initialItems={items} source={source} />;
}

function GalleryFallback() {
  return (
    <div className="min-h-screen bg-[#050508] bg-studio-dots">
      <div className="h-16 border-b border-white/[0.07] bg-[#050508]/80" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-64 rounded-3xl border border-white/[0.07] bg-white/[0.025]" />
        <div className="mt-8 flex gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-shimmer h-9 w-24 rounded-full border border-white/[0.06] bg-white/[0.025]"
            />
          ))}
        </div>
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-shimmer aspect-[16/11] rounded-2xl border border-white/[0.07] bg-white/[0.025]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<GalleryFallback />}>
      <GalleryLoader />
    </Suspense>
  );
}
