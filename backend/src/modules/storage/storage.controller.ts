import { existsSync } from 'node:fs';
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { getEnvConfig } from '@config/env.config.js';
import {
  STORAGE_PROVIDER_TOKEN,
  type StorageFolder,
  type StorageProvider,
} from '@modules/storage/storage.types.js';

const SAFE_FILENAME_RE = /^[a-z0-9._-]+$/i;

@Controller('media')
export class StorageController {
  constructor(
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storage: StorageProvider,
  ) {}

  @Get('provider')
  getProviderInfo() {
    const env = getEnvConfig();
    return {
      provider: this.storage.providerName,
      maxVideoSizeMb: env.MAX_VIDEO_SIZE_MB,
    };
  }

  @Get('local/:folder/:filename')
  serveLocalMedia(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ): void {
    if (folder !== 'videos' && folder !== 'thumbnails') {
      throw new BadRequestException('Invalid media folder.');
    }
    if (!SAFE_FILENAME_RE.test(filename) || filename.includes('..')) {
      throw new BadRequestException('Invalid media filename.');
    }
    if (!this.storage.getLocalFilePath) {
      throw new NotFoundException('Local media serving is inactive.');
    }

    const filePath = this.storage.getLocalFilePath(
      folder as StorageFolder,
      filename,
    );
    if (!existsSync(filePath)) {
      throw new NotFoundException('Media file not found.');
    }

    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  }
}
