import type { Metadata } from 'next';
import { UploadSceneClient } from '@components/upload/UploadSceneClient';

export const metadata: Metadata = {
  title: 'Upload Video Scene — KomaWall',
  description:
    'Upload any .mp4 or .webm video loop — anime, movies, gaming, or 3D renders — to stream as a Windows live wallpaper.',
};

export default function UploadPage() {
  return <UploadSceneClient />;
}
