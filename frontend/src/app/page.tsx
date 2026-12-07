import { Suspense } from 'react';
import { AnimationGalleryClient } from '@components/animations/AnimationGalleryClient';
import { fetchAnimations } from '@lib/api';

async function GalleryLoader() {
  const { items, source } = await fetchAnimations({ sort: 'newest' });
  return <AnimationGalleryClient initialItems={items} source={source} />;
}

function GalleryFallback() {
  return (
    <div className="min-h-screen bg-[#06070c] px-6 py-16 text-center text-sm text-zinc-400">
      Loading KomaWall scenes...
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
