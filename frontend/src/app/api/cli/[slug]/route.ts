import { NextResponse } from 'next/server';
import { fetchAnimationBySlug } from '@lib/api';
import { FRONTEND_CONFIG } from '@lib/config';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const item = await fetchAnimationBySlug(slug);

  if (!item) {
    return NextResponse.json(
      {
        success: false,
        statusCode: 404,
        error: 'Not Found',
        message: `Animation "${slug}" was not found.`,
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      slug: item.slug,
      title: item.title,
      category: item.category,
      mediaKind: item.mediaKind,
      engine: item.engine,
      palette: item.palette,
      resolution: item.resolution,
      shareUrl: item.shareUrl,
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl,
      staticWallpaperUrl: item.staticWallpaperUrl,
      liveSceneUrl: item.liveSceneUrl,
      applyTrackUrl: `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/${item.slug}/apply`,
      command: item.cmdCommand,
    },
    timestamp: new Date().toISOString(),
  });
}
