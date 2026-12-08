import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getEnvConfig } from '@config/env.config.js';
import { AnimationsService } from '@modules/animations/animations.service.js';
import {
  ANIMATION_REPOSITORY,
  InMemoryAnimationRepository,
} from '@modules/animations/repositories/animation.repository.js';
import {
  STORAGE_PROVIDER_TOKEN,
  type StorageProvider,
  type StoredAssetResult,
  type UploadAssetInput,
  type UploadedMediaFile,
} from '@modules/storage/storage.types.js';

class MockStorageProvider implements StorageProvider {
  readonly providerName = 'cloudinary' as const;
  readonly deletedKeys: string[] = [];

  async upload(input: UploadAssetInput): Promise<StoredAssetResult> {
    return Promise.resolve({
      provider: this.providerName,
      key: `komawall/${input.folder}/${input.slug}`,
      url: `https://res.cloudinary.com/demo/${input.resourceType}/upload/komawall/${input.folder}/${input.slug}`,
      bytes: input.buffer.length,
      mimeType: input.mimeType,
      derivedThumbnailUrl:
        input.resourceType === 'video'
          ? `https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto/komawall/${input.folder}/${input.slug}.jpg`
          : undefined,
    });
  }

  async delete(key: string): Promise<void> {
    this.deletedKeys.push(key);
    return Promise.resolve();
  }

  async listVideos() {
    return Promise.resolve([
      {
        key: 'komawall/videos/remote-flame-scene-abcd1234',
        url: 'https://res.cloudinary.com/demo/video/upload/komawall/videos/remote-flame-scene-abcd1234.mp4',
        thumbnailUrl:
          'https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto/komawall/videos/remote-flame-scene-abcd1234.jpg',
        createdAt: '2026-12-07T07:00:00.000Z',
        width: 1920,
        height: 1080,
      },
    ]);
  }

  createDirectUploadSession(input: {
    folder: 'videos' | 'thumbnails';
    slug: string;
    resourceType: 'video' | 'image';
  }) {
    return {
      provider: this.providerName,
      uploadUrl: `https://api.cloudinary.com/v1_1/demo/${input.resourceType}/upload`,
      fields: {
        api_key: '12345',
        timestamp: '1700000000',
        folder: `komawall/${input.folder}`,
        public_id: `${input.slug}-abcd`,
        signature: 'mock-sig',
      },
      key: `komawall/${input.folder}/${input.slug}-abcd`,
    };
  }
}

describe('AnimationsService', () => {
  let service: AnimationsService;
  let mockStorage: MockStorageProvider;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    mockStorage = new MockStorageProvider();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AnimationsService,
        {
          provide: ANIMATION_REPOSITORY,
          useClass: InMemoryAnimationRepository,
        },
        {
          provide: STORAGE_PROVIDER_TOKEN,
          useValue: mockStorage,
        },
      ],
    }).compile();

    service = moduleRef.get(AnimationsService);
  });

  it('starts with an empty catalog and supports search + category filters after uploads', async () => {
    const initial = await service.list({ sort: 'popular', limit: 24 });
    expect(initial).toEqual([]);

    const fakeVideo: UploadedMediaFile = {
      originalname: 'sakura-rain.mp4',
      mimetype: 'video/mp4',
      size: 1024,
      buffer: Buffer.from('fake-mp4-bytes'),
    };

    const uploaded = await service.uploadVideoScene(
      {
        title: 'Custom Rain Loop',
        seriesMood: 'Night City',
        description: 'Looping rain over dark rooftops.',
        category: 'cyberpunk-anime',
        tags: ['rain', 'night'],
        width: 1920,
        height: 1080,
        fps: 60,
      },
      { video: [fakeVideo] },
    );

    const filtered = await service.list({
      q: 'rain',
      category: 'cyberpunk-anime',
      sort: 'newest',
      limit: 24,
    });
    expect(filtered.length).toBe(1);
    expect(filtered[0].slug).toBe(uploaded.slug);
    expect(filtered[0].cmdCommand).toContain('komawall set ');
  });

  it('uploads a real video scene using the configured storage adapter', async () => {
    const fakeVideo: UploadedMediaFile = {
      originalname: 'tanjiro-hinokami.mp4',
      mimetype: 'video/mp4',
      size: 1024,
      buffer: Buffer.from('fake-mp4-bytes'),
    };

    const uploaded = await service.uploadVideoScene(
      {
        title: 'Hinokami Kagura Flame',
        seriesMood: 'Demon Slayer',
        description: 'Flame slash loop with drifting embers.',
        category: 'shonen-action',
        tags: ['tanjiro', 'fire'],
        width: 1920,
        height: 1080,
        fps: 60,
      },
      { video: [fakeVideo] },
    );

    expect(uploaded.mediaKind).toBe('video');
    expect(uploaded.storageProvider).toBe('cloudinary');
    expect(uploaded.videoUrl).toContain('res.cloudinary.com');
    expect(uploaded.thumbnailUrl).toContain('.jpg');

    const manifest = await service.getCliManifest(uploaded.slug);
    expect(manifest.mediaKind).toBe('video');
    expect(manifest.videoUrl).toBe(uploaded.videoUrl);

    await service.deleteUploadedScene(uploaded.slug);
    expect(mockStorage.deletedKeys.length).toBe(1);
  });

  it('rejects unsupported video mime types on upload', async () => {
    const badFile: UploadedMediaFile = {
      originalname: 'bad.txt',
      mimetype: 'text/plain',
      size: 64,
      buffer: Buffer.from('not-a-video'),
    };

    await expect(
      service.uploadVideoScene(
        {
          title: 'Invalid File',
          seriesMood: 'Test',
          description: 'Invalid test upload',
          category: 'anime-movies',
          tags: ['test'],
          width: 1920,
          height: 1080,
          fps: 60,
        },
        { video: [badFile] },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns CLI manifest and increments views/applies cleanly', async () => {
    const fakeVideo: UploadedMediaFile = {
      originalname: 'night-drive.mp4',
      mimetype: 'video/mp4',
      size: 1024,
      buffer: Buffer.from('fake-mp4-bytes'),
    };

    const created = await service.uploadVideoScene(
      {
        title: 'Night Drive Loop',
        seriesMood: 'Midnight',
        description: 'Seamless highway loop.',
        category: 'cyberpunk-anime',
        tags: ['drive', 'night'],
        width: 1920,
        height: 1080,
        fps: 60,
      },
      { video: [fakeVideo] },
    );

    const before = await service.getBySlug(created.slug);
    const afterApply = await service.recordApply(created.slug);
    expect(afterApply.applies).toBe(before.applies + 1);

    const manifest = await service.getCliManifest(created.slug);
    expect(manifest.videoUrl).toContain('res.cloudinary.com');
    expect(manifest.liveSceneUrl).toBe(created.videoUrl);
  });

  it('generates a valid PNG signature, live HTML, and PowerShell script for uploaded scenes', async () => {
    const fakeVideo: UploadedMediaFile = {
      originalname: 'sunset-sky.mp4',
      mimetype: 'video/mp4',
      size: 1024,
      buffer: Buffer.from('fake-mp4-bytes'),
    };

    const created = await service.uploadVideoScene(
      {
        title: 'Sunset Sky Loop',
        seriesMood: 'Horizon',
        description: 'Warm clouds at dusk.',
        category: 'anime-movies',
        tags: ['sunset', 'sky'],
        width: 1920,
        height: 1080,
        fps: 60,
      },
      { video: [fakeVideo] },
    );

    const png = await service.getWallpaperPng(created.slug);
    expect(png.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );

    const html = await service.getLiveHtml(created.slug);
    expect(html).toContain('<canvas id="scene"></canvas>');

    const ps1 = await service.getWindowsApplyScript(created.slug);
    expect(ps1).toContain('KomaWallWin32');
    expect(ps1).toContain('rocksdanister.LivelyWallpaper');
  });

  it('creates direct upload signature and registers validated Cloudinary video', async () => {
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    process.env.CLOUDINARY_CLOUD_NAME = 'demo';
    getEnvConfig(true);
    try {
      const sig = await service.createUploadSignature({
        title: 'Direct Gojo Domain',
        seriesMood: 'JJK',
        description: 'Direct signed browser upload.',
        category: 'shonen-action',
        tags: ['gojo', 'domain'],
        hasThumbnail: false,
      });

      expect(sig.directUploadSupported).toBe(true);
      expect(sig.video?.uploadUrl).toContain(
        'api.cloudinary.com/v1_1/demo/video/upload',
      );

      const registered = await service.registerDirectUpload({
        slug: sig.slug,
        title: 'Direct Gojo Domain',
        seriesMood: 'JJK',
        description: 'Direct signed browser upload.',
        category: 'shonen-action',
        tags: ['gojo', 'domain'],
        width: 1920,
        height: 1080,
        fps: 60,
        videoUrl:
          'https://res.cloudinary.com/demo/video/upload/komawall/videos/direct-gojo-domain-abcd.mp4',
        videoKey: 'komawall/videos/direct-gojo-domain-abcd',
      });

      expect(registered.mediaKind).toBe('video');
      expect(registered.thumbnailUrl).toContain(
        'res.cloudinary.com/demo/video/upload/so_0',
      );

      await expect(
        service.registerDirectUpload({
          title: 'Untrusted Host',
          seriesMood: 'Spam',
          description: 'Should reject untrusted host.',
          category: 'anime-movies',
          tags: ['bad'],
          width: 1920,
          height: 1080,
          fps: 60,
          videoUrl: 'https://evil.example.com/bad.mp4',
          videoKey: 'bad-key',
        }),
      ).rejects.toThrow(BadRequestException);
    } finally {
      if (prevCloud === undefined) {
        delete process.env.CLOUDINARY_CLOUD_NAME;
      } else {
        process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
      }
      getEnvConfig(true);
    }
  });

  it('syncs remote cloud videos into catalog without duplicating', async () => {
    const first = await service.syncFromRemoteStorage();
    expect(first.synced).toBe(1);

    const second = await service.syncFromRemoteStorage();
    expect(second.synced).toBe(0);

    const list = await service.list({ sort: 'newest', limit: 24 });
    expect(list[0].slug).toBe('remote-flame-scene');
    expect(list[0].mediaKind).toBe('video');
  });

  it('throws NotFoundException for unknown and removed showcase slugs', async () => {
    await expect(service.getBySlug('missing-slug')).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.getBySlug('sakura-twilight-express'),
    ).rejects.toThrow(NotFoundException);
    await expect(
      service.getBySlug('emerald-wind-sanctuary'),
    ).rejects.toThrow(NotFoundException);
  });
});
