import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { resolveTargetUrl } from '@core/url-resolver';
import { applyDesktopWallpaper } from '@platform/wallpaper-applier';
import type {
  ApiEnvelope,
  CliManifest,
  SetWallpaperOptions,
} from '@/types/cli.types';

function getCacheDirectory(): string {
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return join(process.env.LOCALAPPDATA, 'KomaWall', 'wallpapers');
  }
  return join(homedir(), '.komawall', 'wallpapers');
}

async function fetchManifest(candidates: string[]): Promise<CliManifest> {
  let lastError: unknown;

  for (const url of candidates) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!response.ok) {
        lastError = new Error(`${url} returned HTTP ${response.status}`);
        continue;
      }
      const json = (await response.json()) as ApiEnvelope<CliManifest>;
      if (json.success && json.data) {
        return json.data;
      }
    } catch (error) {
      lastError = error;
    }
  }

  const reason = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(
    `Could not fetch animation manifest. Ensure the KomaWall server is running. (${reason})`,
  );
}

async function downloadBuffer(url: string): Promise<Buffer> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not reach ${url}. Ensure the KomaWall backend is running. (${reason})`,
    );
  }
  if (!response.ok) {
    throw new Error(`Failed downloading asset (${response.status}): ${url}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function inferAssetExtension(url: string, fallback: string): string {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const match = pathname.match(/\.(mp4|webm|png|jpe?g|html)$/);
    return match ? `.${match[1] === 'jpeg' ? 'jpg' : match[1]}` : fallback;
  } catch {
    return fallback;
  }
}

export async function runSetCommand(options: SetWallpaperOptions): Promise<void> {
  const parsed = resolveTargetUrl(options.target, options.apiBaseUrl);
  const manifest = await fetchManifest(parsed.manifestCandidates);

  const cacheDir = getCacheDirectory();
  await mkdir(cacheDir, { recursive: true });

  const staticExt = inferAssetExtension(manifest.staticWallpaperUrl, '.png');
  const staticPath = join(cacheDir, `${manifest.slug}${staticExt}`);

  const isVideo = manifest.mediaKind === 'video' && Boolean(manifest.videoUrl);
  const liveSourceUrl = isVideo ? manifest.videoUrl! : manifest.liveSceneUrl;
  const liveExt = isVideo
    ? inferAssetExtension(liveSourceUrl, '.mp4')
    : '.html';
  const liveAssetPath = join(
    cacheDir,
    isVideo ? `${manifest.slug}${liveExt}` : `${manifest.slug}-live.html`,
  );

  const [staticBuffer, liveBuffer] = await Promise.all([
    downloadBuffer(manifest.staticWallpaperUrl),
    downloadBuffer(liveSourceUrl),
  ]);

  await Promise.all([
    writeFile(staticPath, staticBuffer),
    writeFile(liveAssetPath, liveBuffer),
  ]);

  const outcome = await applyDesktopWallpaper({
    staticImagePath: staticPath,
    liveAssetPath,
    preferLive: options.live,
    dryRun: options.dryRun,
  });

  if (!options.dryRun) {
    void fetch(manifest.applyTrackUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined);
  }

  console.log(`\nKomaWall: ${manifest.title}`);
  console.log(`Saved Frame: ${staticPath}`);
  console.log(`Saved Live : ${liveAssetPath}`);
  console.log(`Status     : ${outcome.details}\n`);
}

export async function runListCommand(apiBaseUrl?: string): Promise<void> {
  const base = (apiBaseUrl ?? process.env.KOMAWALL_API_URL ?? 'http://localhost:4000').replace(
    /\/+$/,
    '',
  );
  const res = await fetch(`${base}/api/v1/animations`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as ApiEnvelope<
    Array<{ slug: string; title: string; category: string; cmdCommand: string }>
  >;
  console.log('\nAvailable KomaWall Scenes:\n');
  for (const item of json.data) {
    console.log(`- ${item.title} (${item.category})`);
    console.log(`  ${item.cmdCommand}`);
  }
  console.log('');
}
