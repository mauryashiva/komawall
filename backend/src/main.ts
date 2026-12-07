import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { configureApp } from '@/app.setup';
import { getEnvConfig } from '@config/env.config';

async function bootstrap(): Promise<void> {
  const env = getEnvConfig();
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  configureApp(app);
  app.enableShutdownHooks();

  await app.listen(env.PORT);
  logger.log(`KomaWall API running on http://localhost:${env.PORT}/api/v1`);
}

void bootstrap();
