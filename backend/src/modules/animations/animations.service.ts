import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { getEnvConfig } from '@config/env.config.js';
import {
  generateLiveWallpaperHtml,
  generateWallpaperPng,
} from '@modules/animations/generators/wallpaper-asset.generator.js';
import { generateWindowsApplyScript } from '@modules/animations/generators/windows-script.generator.js';
import {
  ANIMATION_REPOSITORY,
  type AnimationRepository,
} from '@modules/animations/repositories/animation.repository.js';
import {
  AnimationCategoryValues,
  type ListAnimationsQuery,
  type RegisterDirectUploadBody,
  type UploadAnimationBody,
  type UploadSignatureBody,
} from '@modules/animations/schemas/animation.schemas.js';
import type {
  AnimationCategory,
  AnimationItem,
  AnimationPublicItem,
  CliWallpaperManifest,
} from '@modules/animations/types/animation.types.js';
import {
  STORAGE_PROVIDER_TOKEN,
  type DirectUploadSession,
  type StorageProvider,
  type UploadedMediaFile,
} from '@modules/storage/storage.types.js';

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

@Injectable()
export class AnimationsService implements OnModuleInit {
  private readonly logger = new Logger(AnimationsService.name);

  constructor(
    @Inject(ANIMATION_REPOSITORY)
    private readonly repository: AnimationRepository,
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storage: StorageProvider,
  ) {}

  async onModuleInit(): Promise<void> {
    const env = getEnvConfig();
    if (env.NODE_ENV === 'test' || !this.storage.listVideos) {
      return;
    }
    await this.syncFromRemoteStorage().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Remote storage sync skipped: ${msg}`);
    });
  }

  async syncFromRemoteStorage(): Promise<{ synced: number }> {
    if (!this.storage.listVideos) {
      return { synced: 0 };
    }

    const remoteVideos = await this.storage.listVideos();
    let synced = 0;

    for (const remote of remoteVideos) {
      const existing = await this.repository.findByStorageVideoKey(remote.key);
      if (existing) {
        continue;
      }

      const rawBaseName = remote.key.split('/').pop() ?? 'anime-scene';
      const cleanedBase = rawBaseName.replace(/-[0-9a-f]{8}$/i, '');
      const titleFromKey = cleanedBase
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      const meta = remote.metadata ?? {};
      const title = meta.title?.trim() || titleFromKey || 'Anime Scene';
      const rawCat = meta.category as AnimationCategory | undefined;
      const category: AnimationCategory =
        rawCat && AnimationCategoryValues.includes(rawCat)
          ? rawCat
          : 'anime-movies';

      const tags = meta.tags
        ? meta.tags
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
        : ['anime', 'video', 'live'];

      const slug = await this.buildUniqueSlug(cleanedBase || title);

      await this.repository.create({
        id: `kw-${randomBytes(3).toString('hex')}`,
        slug,
        title,
        seriesMood: meta.seriesMood?.trim() || 'Anime Scene',
        description:
          meta.description?.trim() ||
          'Uploaded anime character animation stored on cloud media storage.',
        category,
        mediaKind: 'video',
        engine: 'crimson-moon',
        palette: {
          skyTop: '#0d0614',
          skyBottom: '#3e1233',
          accent: '#fb7185',
          glow: '#fda4af',
          surface: '#09040e',
        },
        resolution: {
          width: remote.width ?? 1920,
          height: remote.height ?? 1080,
          fps: 60,
        },
        tags,
        aspectRatios:
          (remote.height ?? 1080) > (remote.width ?? 1920)
            ? ['9:16', '16:9']
            : ['16:9', '21:9'],
        videoUrl: remote.url,
        thumbnailUrl: remote.thumbnailUrl,
        storageProvider: this.storage.providerName,
        storageVideoKey: remote.key,
        views: 0,
        applies: 0,
        featured: true,
        createdAt: remote.createdAt || new Date().toISOString(),
      });

      synced += 1;
    }

    if (synced > 0) {
      this.logger.log(
        `Synced ${synced} remote video scene(s) from ${this.storage.providerName}.`,
      );
    }
    return { synced };
  }

  async list(query: ListAnimationsQuery): Promise<AnimationPublicItem[]> {
    const items = await this.repository.findAll();
    const search = query.q?.toLowerCase();

    const filtered = items.filter((item) => {
      if (query.category && item.category !== query.category) {
        return false;
      }
      if (query.featured !== undefined && item.featured !== query.featured) {
        return false;
      }
      if (search) {
        const haystack = [
          item.title,
          item.seriesMood,
          item.description,
          item.category,
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (query.sort === 'newest') {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      if (query.sort === 'applies') {
        return b.applies - a.applies;
      }
      return b.views - a.views;
    });

    return filtered
      .slice(0, query.limit)
      .map((item) => this.toPublicItem(item));
  }

  async getBySlug(slug: string): Promise<AnimationPublicItem> {
    const item = await this.repository.incrementViews(slug);
    if (!item) {
      throw new NotFoundException(`Animation "${slug}" was not found.`);
    }
    return this.toPublicItem(item);
  }

  async createUploadSignature(body: UploadSignatureBody): Promise<{
    directUploadSupported: boolean;
    provider: string;
    slug: string;
    video: DirectUploadSession | null;
    thumbnail: DirectUploadSession | null;
  }> {
    const slug = await this.buildUniqueSlug(body.title);

    if (!this.storage.createDirectUploadSession) {
      return {
        directUploadSupported: false,
        provider: this.storage.providerName,
        slug,
        video: null,
        thumbnail: null,
      };
    }

    const video = this.storage.createDirectUploadSession({
      folder: 'videos',
      slug,
      resourceType: 'video',
      metadata: {
        title: body.title,
        seriesMood: body.seriesMood,
        category: body.category,
        description: body.description,
        tags: body.tags.join(','),
      },
    });

    const thumbnail = body.hasThumbnail
      ? this.storage.createDirectUploadSession({
          folder: 'thumbnails',
          slug,
          resourceType: 'image',
        })
      : null;

    return {
      directUploadSupported: true,
      provider: this.storage.providerName,
      slug,
      video,
      thumbnail,
    };
  }

  async registerDirectUpload(
    body: RegisterDirectUploadBody,
  ): Promise<AnimationPublicItem> {
    if (this.storage.providerName !== 'cloudinary') {
      throw new BadRequestException(
        'Direct registration is only enabled for Cloudinary storage.',
      );
    }

    const env = getEnvConfig();
    const expectedPrefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`;
    if (!body.videoUrl.startsWith(expectedPrefix)) {
      throw new BadRequestException(
        'videoUrl must belong to the configured Cloudinary cloud.',
      );
    }
    if (body.thumbnailUrl && !body.thumbnailUrl.startsWith(expectedPrefix)) {
      throw new BadRequestException(
        'thumbnailUrl must belong to the configured Cloudinary cloud.',
      );
    }

    const slug = body.slug
      ? (await this.repository.findBySlug(body.slug))
        ? await this.buildUniqueSlug(body.title)
        : body.slug
      : await this.buildUniqueSlug(body.title);

    const derivedThumb = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/video/upload/so_0,f_jpg,q_auto/${body.videoKey}.jpg`;

    const created = await this.repository.create(
      this.buildVideoSceneRecord({
        slug,
        title: body.title,
        seriesMood: body.seriesMood,
        description: body.description,
        category: body.category,
        tags: body.tags,
        width: body.width,
        height: body.height,
        fps: body.fps,
        videoUrl: body.videoUrl,
        thumbnailUrl: body.thumbnailUrl ?? derivedThumb,
        storageVideoKey: body.videoKey,
        storageThumbnailKey: body.thumbnailKey,
      }),
    );

    return this.toPublicItem(created);
  }

  async uploadVideoScene(
    body: UploadAnimationBody,
    files: {
      video?: UploadedMediaFile[];
      thumbnail?: UploadedMediaFile[];
    },
  ): Promise<AnimationPublicItem> {
    const videoFile = files.video?.[0];
    if (!videoFile) {
      throw new BadRequestException(
        'A video file (.mp4 or .webm) is required in the "video" field.',
      );
    }

    if (!ALLOWED_VIDEO_MIMES.has(videoFile.mimetype)) {
      throw new BadRequestException(
        `Unsupported video MIME type "${videoFile.mimetype}". Allowed: video/mp4, video/webm.`,
      );
    }

    const env = getEnvConfig();
    const maxBytes = env.MAX_VIDEO_SIZE_MB * 1024 * 1024;
    if (videoFile.size > maxBytes) {
      throw new BadRequestException(
        `Video exceeds maximum size of ${env.MAX_VIDEO_SIZE_MB} MB.`,
      );
    }

    const thumbnailFile = files.thumbnail?.[0];
    if (thumbnailFile && !ALLOWED_IMAGE_MIMES.has(thumbnailFile.mimetype)) {
      throw new BadRequestException(
        `Unsupported thumbnail MIME type "${thumbnailFile.mimetype}". Allowed: image/png, image/jpeg, image/webp.`,
      );
    }

    const slug = await this.buildUniqueSlug(body.title);

    const videoStored = await this.storage.upload({
      buffer: videoFile.buffer,
      mimeType: videoFile.mimetype,
      originalName: videoFile.originalname,
      folder: 'videos',
      slug,
      resourceType: 'video',
      metadata: {
        title: body.title,
        seriesMood: body.seriesMood,
        category: body.category,
        description: body.description,
        tags: body.tags.join(','),
      },
    });

    const thumbnailStored = thumbnailFile
      ? await this.storage.upload({
          buffer: thumbnailFile.buffer,
          mimeType: thumbnailFile.mimetype,
          originalName: thumbnailFile.originalname,
          folder: 'thumbnails',
          slug,
          resourceType: 'image',
        })
      : null;

    const item = this.buildVideoSceneRecord({
      slug,
      title: body.title,
      seriesMood: body.seriesMood,
      description: body.description,
      category: body.category,
      tags: body.tags,
      width: body.width,
      height: body.height,
      fps: body.fps,
      videoUrl: videoStored.url,
      thumbnailUrl:
        thumbnailStored?.url ?? videoStored.derivedThumbnailUrl ?? null,
      storageVideoKey: videoStored.key,
      storageThumbnailKey: thumbnailStored?.key,
    });

    const created = await this.repository.create(item);
    return this.toPublicItem(created);
  }

  private buildVideoSceneRecord(input: {
    slug: string;
    title: string;
    seriesMood: string;
    description: string;
    category: AnimationCategory;
    tags: string[];
    width: number;
    height: number;
    fps: number;
    videoUrl: string;
    thumbnailUrl: string | null;
    storageVideoKey: string;
    storageThumbnailKey?: string;
  }): AnimationItem {
    return {
      id: `kw-${randomBytes(3).toString('hex')}`,
      slug: input.slug,
      title: input.title,
      seriesMood: input.seriesMood,
      description: input.description,
      category: input.category,
      mediaKind: 'video',
      engine: 'crimson-moon',
      palette: {
        skyTop: '#0d0614',
        skyBottom: '#3e1233',
        accent: '#fb7185',
        glow: '#fda4af',
        surface: '#09040e',
      },
      resolution: {
        width: input.width,
        height: input.height,
        fps: input.fps,
      },
      tags: input.tags,
      aspectRatios:
        input.height > input.width ? ['9:16', '16:9'] : ['16:9', '21:9'],
      videoUrl: input.videoUrl,
      thumbnailUrl: input.thumbnailUrl,
      storageProvider: this.storage.providerName,
      storageVideoKey: input.storageVideoKey,
      storageThumbnailKey: input.storageThumbnailKey,
      views: 0,
      applies: 0,
      featured: true,
      createdAt: new Date().toISOString(),
    };
  }

  async deleteUploadedScene(slug: string): Promise<{ deleted: true; slug: string }> {
    const existing = await this.requireBySlug(slug);
    if (existing.storageProvider === 'builtin') {
      throw new BadRequestException(
        'Built-in showcase scenes cannot be deleted.',
      );
    }

    if (existing.storageVideoKey) {
      await this.storage.delete(existing.storageVideoKey, 'video');
    }
    if (existing.storageThumbnailKey) {
      await this.storage.delete(existing.storageThumbnailKey, 'image');
    }

    await this.repository.deleteBySlug(slug);
    return { deleted: true, slug };
  }

  async getCliManifest(slug: string): Promise<CliWallpaperManifest> {
    const item = await this.requireBySlug(slug);
    const publicItem = this.toPublicItem(item);
    const env = getEnvConfig();

    return {
      slug: publicItem.slug,
      title: publicItem.title,
      category: publicItem.category,
      mediaKind: publicItem.mediaKind,
      engine: publicItem.engine,
      palette: publicItem.palette,
      resolution: publicItem.resolution,
      shareUrl: publicItem.shareUrl,
      videoUrl: publicItem.videoUrl,
      thumbnailUrl: publicItem.thumbnailUrl,
      staticWallpaperUrl: publicItem.staticWallpaperUrl,
      liveSceneUrl: publicItem.liveSceneUrl,
      applyTrackUrl: `${env.PUBLIC_API_URL}/api/v1/animations/${publicItem.slug}/apply`,
      command: publicItem.cmdCommand,
    };
  }

  async recordApply(slug: string): Promise<AnimationPublicItem> {
    const updated = await this.repository.incrementApplies(slug);
    if (!updated) {
      throw new NotFoundException(`Animation "${slug}" was not found.`);
    }
    return this.toPublicItem(updated);
  }

  async getWallpaperPng(slug: string): Promise<Buffer> {
    const item = await this.requireBySlug(slug);
    return generateWallpaperPng(item);
  }

  async getLiveHtml(slug: string): Promise<string> {
    const item = await this.requireBySlug(slug);
    return generateLiveWallpaperHtml(item);
  }

  async getWindowsApplyScript(slug: string): Promise<string> {
    const item = await this.requireBySlug(slug);
    const publicItem = this.toPublicItem(item);
    const env = getEnvConfig();
    const applyTrackUrl = `${env.PUBLIC_API_URL}/api/v1/animations/${publicItem.slug}/apply`;
    return generateWindowsApplyScript(publicItem, applyTrackUrl);
  }

  private async buildUniqueSlug(title: string): Promise<string> {
    const base =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'anime-scene';

    const existing = await this.repository.findBySlug(base);
    if (!existing) {
      return base;
    }
    return `${base}-${randomBytes(2).toString('hex')}`;
  }

  private async requireBySlug(slug: string): Promise<AnimationItem> {
    const item = await this.repository.findBySlug(slug);
    if (!item) {
      throw new NotFoundException(`Animation "${slug}" was not found.`);
    }
    return item;
  }

  private toPublicItem(item: AnimationItem): AnimationPublicItem {
    const env = getEnvConfig();
    const shareUrl = `${env.PUBLIC_APP_URL}/w/${item.slug}`;
    const apiBase = `${env.PUBLIC_API_URL}/api/v1/animations/${item.slug}`;
    const isLocal =
      env.PUBLIC_APP_URL.includes('localhost') ||
      env.PUBLIC_APP_URL.includes('127.0.0.1');

    const fallbackPngUrl = `${apiBase}/wallpaper.png`;
    const resolvedThumbnail = item.thumbnailUrl ?? fallbackPngUrl;
    const isNativeDesktopImage = /\.(png|jpe?g)(\?.*)?$/i.test(resolvedThumbnail);

    const baseCmd = isLocal
      ? `${env.CLI_PACKAGE_NAME} set ${shareUrl}`
      : `npx ${env.CLI_PACKAGE_NAME} set ${shareUrl}`;

    const winScriptUrl = `${env.PUBLIC_APP_URL}/api/win/${item.slug}`;

    return {
      ...item,
      thumbnailUrl: resolvedThumbnail,
      shareUrl,
      staticWallpaperUrl: isNativeDesktopImage
        ? resolvedThumbnail
        : fallbackPngUrl,
      liveSceneUrl: item.videoUrl ?? `${apiBase}/live.html`,
      cliManifestUrl: `${apiBase}/cli`,
      winScriptUrl,
      cmdCommand: item.mediaKind === 'video' ? `${baseCmd} --live` : baseCmd,
      winCommand: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm '${winScriptUrl}' | iex"`,
    };
  }
}
