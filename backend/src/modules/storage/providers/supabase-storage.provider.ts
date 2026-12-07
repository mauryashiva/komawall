import { randomBytes } from 'node:crypto';
import { BadGatewayException, GatewayTimeoutException } from '@nestjs/common';
import { getEnvConfig } from '@config/env.config.js';
import {
  resolveSafeExtension,
  type StorageProvider,
  type StoredAssetResult,
  type UploadAssetInput,
} from '@modules/storage/storage.types.js';

const UPLOAD_TIMEOUT_MS = 300_000;

/**
 * Supabase Storage REST adapter. Switch by setting STORAGE_PROVIDER=supabase
 * alongside SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_BUCKET in .env.
 */
export class SupabaseStorageProvider implements StorageProvider {
  readonly providerName = 'supabase' as const;

  async upload(input: UploadAssetInput): Promise<StoredAssetResult> {
    const env = getEnvConfig();
    const baseUrl = env.SUPABASE_URL!.replace(/\/+$/, '');
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY!;
    const bucket = env.SUPABASE_BUCKET;

    const ext = resolveSafeExtension(input.originalName, input.mimeType);
    const key = `${input.folder}/${input.slug}-${randomBytes(4).toString('hex')}${ext}`;

    const uploadUrl = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${key}`;
    let response: Response;
    try {
      response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          'Content-Type': input.mimeType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(input.buffer),
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException('Supabase storage upload timed out.');
      }
      const reason = err instanceof Error ? err.message : String(err);
      throw new BadGatewayException(
        `Could not reach Supabase Storage: ${reason}`,
      );
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadGatewayException(
        `Supabase storage upload failed (${response.status}): ${errorText}`,
      );
    }

    return {
      provider: this.providerName,
      key,
      url: `${baseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${key}`,
      bytes: input.buffer.length,
      mimeType: input.mimeType,
    };
  }

  async delete(key: string): Promise<void> {
    const env = getEnvConfig();
    const baseUrl = env.SUPABASE_URL!.replace(/\/+$/, '');
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY!;
    const bucket = env.SUPABASE_BUCKET;

    await fetch(
      `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${key}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
        signal: AbortSignal.timeout(15000),
      },
    ).catch(() => undefined);
  }
}
