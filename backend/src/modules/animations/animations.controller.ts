import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AnimationsService } from '@modules/animations/animations.service.js';
import {
  type ListAnimationsQuery,
  ListAnimationsQuerySchema,
  type RegisterDirectUploadBody,
  RegisterDirectUploadBodySchema,
  SlugParamSchema,
  type UploadAnimationBody,
  UploadAnimationBodySchema,
  type UploadSignatureBody,
  UploadSignatureBodySchema,
} from '@modules/animations/schemas/animation.schemas.js';
import type { UploadedMediaFile } from '@modules/storage/storage.types.js';

@Controller('animations')
export class AnimationsController {
  constructor(private readonly animationsService: AnimationsService) {}

  @Get()
  list(@Query({ schema: ListAnimationsQuerySchema }) query: ListAnimationsQuery) {
    return this.animationsService.list(query);
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  syncRemote() {
    return this.animationsService.syncFromRemoteStorage();
  }

  @Post('upload-signature')
  @HttpCode(HttpStatus.OK)
  createUploadSignature(
    @Body({ schema: UploadSignatureBodySchema }) body: UploadSignatureBody,
  ) {
    return this.animationsService.createUploadSignature(body);
  }

  @Post('register')
  registerDirectUpload(
    @Body({ schema: RegisterDirectUploadBodySchema })
    body: RegisterDirectUploadBody,
  ) {
    return this.animationsService.registerDirectUpload(body);
  }

  @Post('upload')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'video', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 100 * 1024 * 1024,
        },
      },
    ),
  )
  upload(
    @Body({ schema: UploadAnimationBodySchema }) body: UploadAnimationBody,
    @UploadedFiles()
    files: {
      video?: UploadedMediaFile[];
      thumbnail?: UploadedMediaFile[];
    },
  ) {
    return this.animationsService.uploadVideoScene(body, files ?? {});
  }

  @Get(':slug')
  getOne(@Param('slug', { schema: SlugParamSchema }) slug: string) {
    return this.animationsService.getBySlug(slug);
  }

  @Delete(':slug')
  deleteUploaded(@Param('slug', { schema: SlugParamSchema }) slug: string) {
    return this.animationsService.deleteUploadedScene(slug);
  }

  @Get(':slug/cli')
  getCliManifest(@Param('slug', { schema: SlugParamSchema }) slug: string) {
    return this.animationsService.getCliManifest(slug);
  }

  @Post(':slug/apply')
  @HttpCode(HttpStatus.OK)
  recordApply(@Param('slug', { schema: SlugParamSchema }) slug: string) {
    return this.animationsService.recordApply(slug);
  }

  @Get(':slug/wallpaper.png')
  async getWallpaperPng(
    @Param('slug', { schema: SlugParamSchema }) slug: string,
  ): Promise<StreamableFile> {
    const png = await this.animationsService.getWallpaperPng(slug);
    return new StreamableFile(png, {
      type: 'image/png',
      disposition: `inline; filename="${slug}-1920x1080.png"`,
    });
  }

  @Get(':slug/live.html')
  async getLiveSceneHtml(
    @Param('slug', { schema: SlugParamSchema }) slug: string,
  ): Promise<StreamableFile> {
    const html = await this.animationsService.getLiveHtml(slug);
    return new StreamableFile(Buffer.from(html, 'utf8'), {
      type: 'text/html; charset=utf-8',
      disposition: `inline; filename="${slug}-live.html"`,
    });
  }

  @Get(':slug/win.ps1')
  async getWindowsScript(
    @Param('slug', { schema: SlugParamSchema }) slug: string,
  ): Promise<StreamableFile> {
    const script = await this.animationsService.getWindowsApplyScript(slug);
    return new StreamableFile(Buffer.from(script, 'utf8'), {
      type: 'text/plain; charset=utf-8',
      disposition: `inline; filename="${slug}-komawall.ps1"`,
    });
  }
}
