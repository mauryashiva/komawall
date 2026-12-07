import { createHash, randomBytes } from 'node:crypto';
import { BadGatewayException, GatewayTimeoutException } from '@nestjs/common';
import { getEnvConfig } from '@config/env.config.js';
import type {
  DirectUploadRequest,
  DirectUploadSession,
  RemoteStoredVideo,
  StorageProvider,
  StoredAssetResult,
  UploadAssetInput,
} from '@modules/storage/storage.types.js';

interface CloudinaryUploadResponse {
  public_id: string;
  secure_url: string;
  bytes: number;
}

interface CloudinaryResourceItem {
  public_id: string;
  secure_url: string;
  created_at: string;
  width?: number;
  height?: number;
  context?: {
    custom?: Record<string, string>;
  };
}

interface CloudinaryResourcesListResponse {
  resources?: CloudinaryResourceItem[];
}

const UPLOAD_TIMEOUT_MS = 300_000;

/**
 * Cloudinary REST storage adapter with SHA-1 signed uploads,
 * automatic poster frame derivation, and startup resource sync.
 */
export class CloudinaryStorageProvider implements StorageProvider {
  readonly providerName = 'cloudinary' as const;

  private signParams(params: Record<string, string>, apiSecret: string): string {
    const serialized = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
  }

  private encodeContext(metadata?: Record<string, string>): string | undefined {
    if (!metadata) {
      return undefined;
    }
    const entries = Object.entries(metadata)
      .filter(([, value]) => Boolean(value))
      .map(([key, value]) => {
        const sanitized = value.replace(/[|=]/g, ' ').trim();
        return `${key}=${sanitized}`;
      });
    return entries.length > 0 ? entries.join('|') : undefined;
  }

  private buildSignedUploadParams(
    folderKind: 'videos' | 'thumbnails',
    slug: string,
    metadata?: Record<string, string>,
  ) {
    const env = getEnvConfig();
    const cloudName = env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = env.CLOUDINARY_API_KEY!;
    const apiSecret = env.CLOUDINARY_API_SECRET!;

    const timestamp = String(Math.floor(Date.now() / 1000));
    const folder = `${env.CLOUDINARY_FOLDER}/${folderKind}`;
    const publicId = `${slug}-${randomBytes(4).toString('hex')}`;
    const context = this.encodeContext(metadata);

    const paramsToSign: Record<string, string> = {
      folder,
      public_id: publicId,
      timestamp,
    };
    if (context) {
      paramsToSign.context = context;
    }

    const signature = this.signParams(paramsToSign, apiSecret);
    return {
      cloudName,
      apiKey,
      timestamp,
      folder,
      publicId,
      context,
      signature,
    };
  }

  createDirectUploadSession(input: DirectUploadRequest): DirectUploadSession {
    const signed = this.buildSignedUploadParams(
      input.folder,
      input.slug,
      input.metadata,
    );

    const fields: Record<string, string> = {
      api_key: signed.apiKey,
      timestamp: signed.timestamp,
      folder: signed.folder,
      public_id: signed.publicId,
      signature: signed.signature,
    };
    if (signed.context) {
      fields.context = signed.context;
    }

    return {
      provider: this.providerName,
      uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/${input.resourceType}/upload`,
      fields,
      key: `${signed.folder}/${signed.publicId}`,
    };
  }

  async upload(input: UploadAssetInput): Promise<StoredAssetResult> {
    const signed = this.buildSignedUploadParams(
      input.folder,
      input.slug,
      input.metadata,
    );

    const form = new FormData();
    const fileBlob = new Blob([new Uint8Array(input.buffer)], {
      type: input.mimeType,
    });
    form.append('file', fileBlob, input.originalName);
    form.append('api_key', signed.apiKey);
    form.append('timestamp', signed.timestamp);
    form.append('folder', signed.folder);
    form.append('public_id', signed.publicId);
    if (signed.context) {
      form.append('context', signed.context);
    }
    form.append('signature', signed.signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/${input.resourceType}/upload`;
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException(
          'Cloudinary upload timed out. Try compressing the video or using a shorter loop.',
        );
      }
      const reason = err instanceof Error ? err.message : String(err);
      throw new BadGatewayException(`Could not reach Cloudinary: ${reason}`);
    }

    if (!response.ok) {
      const errorText = await response.text();
      let friendly = errorText;
      try {
        const parsed = JSON.parse(errorText) as {
          error?: { message?: string };
        };
        if (parsed.error?.message) {
          friendly = parsed.error.message;
        }
      } catch {
        // Keep raw error text when non-JSON.
      }
      throw new BadGatewayException(
        `Cloudinary upload failed (${response.status}): ${friendly}`,
      );
    }

    const result = (await response.json()) as CloudinaryUploadResponse;
    const derivedThumbnailUrl =
      input.resourceType === 'video'
        ? `https://res.cloudinary.com/${signed.cloudName}/video/upload/so_0,f_jpg,q_auto/${result.public_id}.jpg`
        : undefined;

    return {
      provider: this.providerName,
      key: result.public_id,
      url: result.secure_url,
      bytes: result.bytes ?? input.buffer.length,
      mimeType: input.mimeType,
      derivedThumbnailUrl,
    };
  }

  async listVideos(): Promise<RemoteStoredVideo[]> {
    const env = getEnvConfig();
    const cloudName = env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = env.CLOUDINARY_API_KEY!;
    const apiSecret = env.CLOUDINARY_API_SECRET!;
    const prefix = `${env.CLOUDINARY_FOLDER}/videos`;
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/video?type=upload&prefix=${encodeURIComponent(prefix)}&context=true&max_results=50`,
      {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(15000),
      },
    );

    if (!response.ok) {
      return [];
    }

    const json = (await response.json()) as CloudinaryResourcesListResponse;
    return (json.resources ?? []).map((resource) => ({
      key: resource.public_id,
      url: resource.secure_url,
      thumbnailUrl: `https://res.cloudinary.com/${cloudName}/video/upload/so_0,f_jpg,q_auto/${resource.public_id}.jpg`,
      createdAt: resource.created_at,
      width: resource.width,
      height: resource.height,
      metadata: resource.context?.custom,
    }));
  }

  async delete(key: string, resourceType: 'video' | 'image' = 'video'): Promise<void> {
    const env = getEnvConfig();
    const cloudName = env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = env.CLOUDINARY_API_KEY!;
    const apiSecret = env.CLOUDINARY_API_SECRET!;
    const timestamp = String(Math.floor(Date.now() / 1000));

    const signature = this.signParams({ public_id: key, timestamp }, apiSecret);
    const form = new FormData();
    form.append('public_id', key);
    form.append('api_key', apiKey);
    form.append('timestamp', timestamp);
    form.append('signature', signature);

    await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/destroy`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(15000),
      },
    ).catch(() => undefined);
  }
}
