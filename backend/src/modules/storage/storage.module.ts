import { Global, Module } from '@nestjs/common';
import { getEnvConfig } from '@config/env.config';
import { CloudinaryStorageProvider } from '@modules/storage/providers/cloudinary-storage.provider';
import { LocalStorageProvider } from '@modules/storage/providers/local-storage.provider';
import { SupabaseStorageProvider } from '@modules/storage/providers/supabase-storage.provider';
import { StorageController } from '@modules/storage/storage.controller';
import {
  STORAGE_PROVIDER_TOKEN,
  type StorageProvider,
} from '@modules/storage/storage.types';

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
