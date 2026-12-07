import { Module } from '@nestjs/common';
import { AnimationsModule } from '@modules/animations/animations.module';
import { HealthModule } from '@modules/health/health.module';
import { StorageModule } from '@modules/storage/storage.module';

@Module({
  imports: [StorageModule, HealthModule, AnimationsModule],
})
export class AppModule {}
