import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { getEnvConfig } from '@config/env.config.js';
import { ANIMATIONS_SEED } from '@modules/animations/data/animations.seed.js';
import type { AnimationItem } from '@modules/animations/types/animation.types.js';

export interface AnimationRepository {
  findAll(): Promise<AnimationItem[]>;
  findBySlug(slug: string): Promise<AnimationItem | null>;
  findByStorageVideoKey(key: string): Promise<AnimationItem | null>;
  create(item: AnimationItem): Promise<AnimationItem>;
  deleteBySlug(slug: string): Promise<AnimationItem | null>;
  incrementViews(slug: string): Promise<AnimationItem | null>;
  incrementApplies(slug: string): Promise<AnimationItem | null>;
}

export const ANIMATION_REPOSITORY = Symbol('ANIMATION_REPOSITORY');

function resolveCatalogDirectory(localUploadDir: string): string {
  // Vercel serverless filesystem is read-only except /tmp.
  if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
    return '/tmp/komawall-uploads';
  }
  const cwd = process.cwd();
  const root = existsSync(join(cwd, 'nest-cli.json'))
    ? cwd
    : existsSync(join(cwd, 'backend', 'nest-cli.json'))
      ? join(cwd, 'backend')
      : cwd;
  return resolve(root, localUploadDir);
}

/**
 * Repository backing user-uploaded and cloud-synced wallpaper scenes.
 * Persists custom uploaded metadata to `<LOCAL_UPLOAD_DIR>/catalog.json` when not running under test.
 */
@Injectable()
export class InMemoryAnimationRepository implements AnimationRepository {
  private readonly items: AnimationItem[];
  private readonly persistPath: string | null;

  constructor() {
    const env = getEnvConfig();
    this.persistPath =
      env.NODE_ENV === 'test'
        ? null
        : join(resolveCatalogDirectory(env.LOCAL_UPLOAD_DIR), 'catalog.json');

    const seeded = ANIMATIONS_SEED.map((item) => ({
      ...item,
      palette: { ...item.palette },
      resolution: { ...item.resolution },
      tags: [...item.tags],
      aspectRatios: [...item.aspectRatios],
    }));

    const uploaded = this.loadPersistedUploads();
    const knownSlugs = new Set(seeded.map((item) => item.slug));
    const uniqueUploaded = uploaded.filter((item) => !knownSlugs.has(item.slug));

    this.items = [...uniqueUploaded, ...seeded];
  }

  private loadPersistedUploads(): AnimationItem[] {
    if (!this.persistPath || !existsSync(this.persistPath)) {
      return [];
    }
    try {
      const raw = readFileSync(this.persistPath, 'utf8');
      const parsed = JSON.parse(raw) as AnimationItem[];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && item.storageProvider !== 'builtin')
        : [];
    } catch {
      return [];
    }
  }

  private async savePersistedUploads(): Promise<void> {
    if (!this.persistPath) {
      return;
    }
    const customItems = this.items.filter(
      (item) => item.storageProvider !== 'builtin',
    );
    await mkdir(dirname(this.persistPath), { recursive: true });
    await writeFile(this.persistPath, JSON.stringify(customItems, null, 2), 'utf8');
  }

  async findAll(): Promise<AnimationItem[]> {
    return Promise.resolve(this.items.map((item) => ({ ...item })));
  }

  async findBySlug(slug: string): Promise<AnimationItem | null> {
    const found = this.items.find((item) => item.slug === slug);
    return Promise.resolve(found ? { ...found } : null);
  }

  async findByStorageVideoKey(key: string): Promise<AnimationItem | null> {
    const found = this.items.find((item) => item.storageVideoKey === key);
    return Promise.resolve(found ? { ...found } : null);
  }

  async create(item: AnimationItem): Promise<AnimationItem> {
    this.items.unshift({ ...item });
    await this.savePersistedUploads();
    return { ...item };
  }

  async deleteBySlug(slug: string): Promise<AnimationItem | null> {
    const idx = this.items.findIndex((item) => item.slug === slug);
    if (idx === -1) {
      return null;
    }
    const [removed] = this.items.splice(idx, 1);
    await this.savePersistedUploads();
    return removed;
  }

  async incrementViews(slug: string): Promise<AnimationItem | null> {
    const found = this.items.find((item) => item.slug === slug);
    if (!found) {
      return null;
    }
    found.views += 1;
    if (found.storageProvider !== 'builtin') {
      await this.savePersistedUploads();
    }
    return { ...found };
  }

  async incrementApplies(slug: string): Promise<AnimationItem | null> {
    const found = this.items.find((item) => item.slug === slug);
    if (!found) {
      return null;
    }
    found.applies += 1;
    if (found.storageProvider !== 'builtin') {
      await this.savePersistedUploads();
    }
    return { ...found };
  }
}
