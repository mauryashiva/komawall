import { Global, Module } from '@nestjs/common';
import { getEnvConfig } from '@config/env.config.js';
import { CloudinaryStorageProvider } from '@modules/storage/providers/cloudinary-storage.provider.js';
import { LocalStorageProvider } from '@modules/storage/providers/local-storage.provider.js';
import { SupabaseStorageProvider } from '@modules/storage/providers/supabase-storage.provider.js';
import { StorageController } from '@modules/storage/storage.controller.js';
import {
  STORAGE_PROVIDER_TOKEN,
  type StorageProvider,
} from '@modules/storage/storage.types.js';

export function createStorageProvider(): StorageProvider {
  const env = getEnvConfig();
  switch (env.STORAGE_PROVIDER) {
    case 'cloudinary':
      return new CloudinaryStorageProvider();
    case 'supabase':
      return new SupabaseStorageProvider();
    case 'local':
    default:
      return new LocalStorageProvider();
  }
}

@Global()
@Module({
  controllers: [StorageController],
  providers: [
    {
      provide: STORAGE_PROVIDER_TOKEN,
      useFactory: createStorageProvider,
    },
  ],
  exports: [STORAGE_PROVIDER_TOKEN],
})
export class StorageModule {}
