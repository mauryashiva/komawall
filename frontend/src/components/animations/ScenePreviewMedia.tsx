'use client';

import { useEffect, useRef } from 'react';
import { AnimeSceneCanvas } from '@components/animations/AnimeSceneCanvas';
import type { AnimationItem } from '@/types/animation';

interface ScenePreviewMediaProps {
  item: AnimationItem;
  active: boolean;
  pointerX?: number;
  pointerY?: number;
  className?: string;
}

/**
 * Uniformly renders either an uploaded anime character video (.mp4/.webm)
 * or a procedural 60 FPS canvas scene, activating smooth playback on hover/active.
 */
export function ScenePreviewMedia({
  item,
  active,
  pointerX = 0.5,
  pointerY = 0.5,
  className = '',
}: ScenePreviewMediaProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || item.mediaKind !== 'video') {
      return;
    }

    if (active) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [active, item.mediaKind]);

  if (item.mediaKind === 'video' && item.videoUrl) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-zinc-950 ${className}`}>
        <video
          ref={videoRef}
          src={item.videoUrl}
          poster={item.thumbnailUrl}
          muted
          loop
          playsInline
          preload="metadata"
          style={{
            transform: active
              ? `scale(1.06) translate(${(pointerX - 0.5) * -10}px, ${(pointerY - 0.5) * -8}px)`
              : 'scale(1.01)',
          }}
          className="h-full w-full object-cover transition-transform duration-300 ease-out"
        />
      </div>
    );
  }

  return (
    <AnimeSceneCanvas
      engine={item.engine}
      palette={item.palette}
      active={active}
      pointerX={pointerX}
      pointerY={pointerY}
      className={className}
    />
  );
}
