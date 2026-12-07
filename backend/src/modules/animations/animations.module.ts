import { Module } from '@nestjs/common';
import { AnimationsController } from '@modules/animations/animations.controller';
import { AnimationsService } from '@modules/animations/animations.service';
import {
  ANIMATION_REPOSITORY,
  InMemoryAnimationRepository,
} from '@modules/animations/repositories/animation.repository';

@Module({
  controllers: [AnimationsController],
  providers: [
    AnimationsService,
    {
      provide: ANIMATION_REPOSITORY,
      useClass: InMemoryAnimationRepository,
    },
  ],
  exports: [AnimationsService],
})
export class AnimationsModule {}
