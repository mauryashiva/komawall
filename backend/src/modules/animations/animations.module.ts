import { Module } from '@nestjs/common';
import { AnimationsController } from '@modules/animations/animations.controller.js';
import { AnimationsService } from '@modules/animations/animations.service.js';
import {
  ANIMATION_REPOSITORY,
  InMemoryAnimationRepository,
} from '@modules/animations/repositories/animation.repository.js';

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
