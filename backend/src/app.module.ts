import { Module } from '@nestjs/common';
import { AnimationsModule } from '@modules/animations/animations.module.js';
import { HealthModule } from '@modules/health/health.module.js';
import { StorageModule } from '@modules/storage/storage.module.js';

@Module({
  imports: [StorageModule, HealthModule, AnimationsModule],
})
export class AppModule {}
