import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/app.setup.js';

type HttpRequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

let cachedHandler: Promise<HttpRequestHandler> | null = null;

async function getHandler(): Promise<HttpRequestHandler> {
  if (!cachedHandler) {
    cachedHandler = (async () => {
      const app = await NestFactory.create(AppModule, {
        logger: ['error', 'warn', 'log'],
      });
      configureApp(app);
      await app.init();
      return app.getHttpAdapter().getInstance() as HttpRequestHandler;
    })();
  }
  return cachedHandler;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const expressHandler = await getHandler();
  expressHandler(req, res);
}
