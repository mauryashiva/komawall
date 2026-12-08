import { NextResponse } from 'next/server';
import { FRONTEND_CONFIG } from '@lib/config';

const SLUG_RE = /^[a-z0-9-]+$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!SLUG_RE.test(slug)) {
    return new NextResponse("Write-Error 'Invalid KomaWall scene slug.'", {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  try {
    const upstream = await fetch(
      `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/${encodeURIComponent(slug)}/win.ps1`,
      {
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      },
    );

    if (!upstream.ok) {
      return new NextResponse(
        `Write-Error 'KomaWall scene "${slug}" was not found (HTTP ${upstream.status}).'`,
        {
          status: upstream.status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        },
      );
    }

    const script = await upstream.text();
    return new NextResponse(script, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new NextResponse(
      "Write-Error 'Could not reach KomaWall API server.'",
      {
        status: 502,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }
}
