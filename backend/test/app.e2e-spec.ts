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

    await request(app.getHttpServer())
      .get('/api/v1/animations?category=invalid-cat')
      .expect(400);
  });

  it('POST /api/v1/animations/upload creates scene, serves CLI manifest, and deletes cleanly', async () => {
    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/animations/upload')
      .field('title', 'E2E Video Wall')
      .field('seriesMood', 'Studio Loop')
      .field('description', 'End to end test wallpaper upload')
      .field('category', 'anime-movies')
      .field('tags', 'e2e,video')
      .attach('video', Buffer.from('fake-mp4-stream'), {
        filename: 'e2e-wall.mp4',
        contentType: 'video/mp4',
      })
      .expect(201);

    const slug = uploadRes.body.data.slug as string;
    expect(slug).toContain('e2e-video-wall');

    const cliRes = await request(app.getHttpServer())
      .get(`/api/v1/animations/${slug}/cli`)
      .expect(200);

    expect(cliRes.body.success).toBe(true);
    expect(cliRes.body.data.slug).toBe(slug);

    await request(app.getHttpServer())
      .delete(`/api/v1/animations/${slug}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/animations/sakura-twilight-express/cli')
      .expect(404);
  });
});
