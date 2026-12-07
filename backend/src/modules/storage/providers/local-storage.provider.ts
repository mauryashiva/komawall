import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { getEnvConfig } from '@config/env.config.js';
import {
  resolveSafeExtension,
  type StorageFolder,
  type StorageProvider,
  type StoredAssetResult,
  type UploadAssetInput,
} from '@modules/storage/storage.types.js';

/**
 * Local disk storage adapter for $0 local development.
 * Serves files through GET /api/v1/media/local/:folder/:filename with Range support.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly providerName = 'local' as const;

  private getBaseUploadDir(): string {
    if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
      return '/tmp/komawall-uploads';
    }
    const env = getEnvConfig();
    return resolve(process.cwd(), env.LOCAL_UPLOAD_DIR);
  }

  async upload(input: UploadAssetInput): Promise<StoredAssetResult> {
    const env = getEnvConfig();
    const baseDir = this.getBaseUploadDir();
    const targetDir = join(baseDir, input.folder);
    await mkdir(targetDir, { recursive: true });

    const ext = resolveSafeExtension(input.originalName, input.mimeType);
    const suffix = randomBytes(4).toString('hex');
    const filename = `${input.slug}-${suffix}${ext}`;
    const fullPath = join(targetDir, filename);

    await writeFile(fullPath, input.buffer);

    const key = `${input.folder}/${filename}`;
    return {
      provider: this.providerName,
      key,
      url: `${env.PUBLIC_API_URL}/api/v1/media/local/${key}`,
      bytes: input.buffer.length,
      mimeType: input.mimeType,
    };
  }

  async delete(key: string): Promise<void> {
    const [folder, filename] = key.split('/');
    if (!folder || !filename) {
      return;
    }
    const target = this.getLocalFilePath(folder as StorageFolder, filename);
    await unlink(target).catch(() => undefined);
  }

  getLocalFilePath(folder: StorageFolder, filename: string): string {
    return join(this.getBaseUploadDir(), folder, filename);
  }
}
