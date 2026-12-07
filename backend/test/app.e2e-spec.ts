import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '@/app.module.js';
import { configureApp } from '@/app.setup.js';

describe('KomaWall API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns ok envelope', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/v1/media/provider reports active storage adapter', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/media/provider')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.provider).toBe('local');
  });

  it('GET /api/v1/animations returns catalog and rejects invalid query', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/animations?category=anime-movies')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get('/api/v1/animations?category=invalid-cat')
      .expect(400);
  });

  it('GET /api/v1/animations/:slug/cli returns CLI manifest', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/animations/sakura-twilight-express/cli')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.slug).toBe('sakura-twilight-express');
  });
});
