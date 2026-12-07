export type StorageProviderName = 'local' | 'cloudinary' | 'supabase';

export type StorageFolder = 'videos' | 'thumbnails';

export interface UploadAssetInput {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  folder: StorageFolder;
  slug: string;
  resourceType: 'video' | 'image';
  metadata?: Record<string, string>;
}

export interface StoredAssetResult {
  provider: StorageProviderName;
  key: string;
  url: string;
  bytes: number;
  mimeType: string;
  derivedThumbnailUrl?: string;
}

export interface DirectUploadRequest {
  folder: StorageFolder;
  slug: string;
  resourceType: 'video' | 'image';
  metadata?: Record<string, string>;
}

export interface DirectUploadSession {
  provider: StorageProviderName;
  uploadUrl: string;
  fields: Record<string, string>;
  key: string;
}

export interface RemoteStoredVideo {
  key: string;
  url: string;
  thumbnailUrl: string;
  createdAt: string;
  width?: number;
  height?: number;
  metadata?: Record<string, string>;
}

export interface UploadedMediaFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface StorageProvider {
  readonly providerName: StorageProviderName;
  upload(input: UploadAssetInput): Promise<StoredAssetResult>;
  delete(key: string, resourceType?: 'video' | 'image'): Promise<void>;
  createDirectUploadSession?(input: DirectUploadRequest): DirectUploadSession;
  listVideos?(): Promise<RemoteStoredVideo[]>;
  getLocalFilePath?(folder: StorageFolder, filename: string): string;
}

export const STORAGE_PROVIDER_TOKEN = Symbol('STORAGE_PROVIDER_TOKEN');

export function resolveSafeExtension(
  originalName: string,
  mimeType: string,
): string {
  const mimeMap: Record<string, string> = {
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
  };

  if (mimeMap[mimeType]) {
    return mimeMap[mimeType];
  }

  const extMatch = originalName.toLowerCase().match(/\.(mp4|webm|png|jpe?g|webp)$/);
  return extMatch ? `.${extMatch[1] === 'jpeg' ? 'jpg' : extMatch[1]}` : '.bin';
}
