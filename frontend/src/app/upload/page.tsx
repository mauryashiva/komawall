import type { Metadata } from 'next';
import { UploadSceneClient } from '@components/upload/UploadSceneClient';

export const metadata: Metadata = {
  title: 'Upload Anime Video — KomaWall',
  description: 'Upload .mp4 or .webm anime character animations to KomaWall.',
};

export default function UploadPage() {
  return <UploadSceneClient />;
}
