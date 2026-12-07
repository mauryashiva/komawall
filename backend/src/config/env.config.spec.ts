import { getEnvConfig } from '@config/env.config.js';

describe('getEnvConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    getEnvConfig(true);
  });

  it('parses CLOUDINARY_URL automatically when STORAGE_PROVIDER=cloudinary', () => {
    process.env.NODE_ENV = 'test';
    process.env.STORAGE_PROVIDER = 'cloudinary';
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    process.env.CLOUDINARY_URL = 'cloudinary://123456:mysecret@mycloud';

    const env = getEnvConfig(true);
    expect(env.STORAGE_PROVIDER).toBe('cloudinary');
    expect(env.CLOUDINARY_API_KEY).toBe('123456');
    expect(env.CLOUDINARY_API_SECRET).toBe('mysecret');
    expect(env.CLOUDINARY_CLOUD_NAME).toBe('mycloud');
  });
});
