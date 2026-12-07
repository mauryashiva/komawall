import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import helmet from 'helmet';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter.js';
import { ResponseEnvelopeInterceptor } from '@common/interceptors/response-envelope.interceptor.js';
import { getEnvConfig } from '@config/env.config.js';

/**
 * Shared NestJS HTTP pipeline configuration used by both standalone
 * server bootstrap (`main.ts`), Vercel serverless (`api/index.ts`), and e2e tests.
 */
export function configureApp(app: INestApplication): void {
  const env = getEnvConfig();

  app.setGlobalPrefix('api/v1');

  app.use(
    helmet({
      // Allow frontend origin to load wallpaper PNGs, videos, and live HTML previews.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    credentials: false,
  });

  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
}
