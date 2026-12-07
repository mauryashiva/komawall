import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z.string().default('http://localhost:3000'),
    PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
    PUBLIC_API_URL: z.string().url().default('http://localhost:4000'),
    CLI_PACKAGE_NAME: z.string().min(1).default('komawall'),

    // Storage adapter selection: switch purely via .env
    STORAGE_PROVIDER: z
      .enum(['local', 'cloudinary', 'supabase'])
      .default('local'),
    LOCAL_UPLOAD_DIR: z.string().min(1).default('uploads'),
    MAX_VIDEO_SIZE_MB: z.coerce.number().int().min(1).max(500).default(100),

    // Cloudinary settings (either CLOUDINARY_URL or the 3 individual keys)
    CLOUDINARY_URL: z.string().optional(),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    CLOUDINARY_FOLDER: z.string().min(1).default('komawall'),

    // Supabase Storage settings (required only when STORAGE_PROVIDER=supabase)
    SUPABASE_URL: z.string().url().optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
    SUPABASE_BUCKET: z.string().min(1).default('animations'),
  })
  .transform((data) => {
    if (data.CLOUDINARY_URL) {
      const match = data.CLOUDINARY_URL.trim().match(
        /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/,
      );
      if (match) {
        return {
          ...data,
          CLOUDINARY_API_KEY: data.CLOUDINARY_API_KEY || match[1],
          CLOUDINARY_API_SECRET: data.CLOUDINARY_API_SECRET || match[2],
          CLOUDINARY_CLOUD_NAME: data.CLOUDINARY_CLOUD_NAME || match[3],
        };
      }
    }
    return data;
  })
  .superRefine((data, ctx) => {
    if (data.STORAGE_PROVIDER === 'cloudinary') {
      if (!data.CLOUDINARY_CLOUD_NAME) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_CLOUD_NAME'],
          message: 'Required when STORAGE_PROVIDER=cloudinary',
        });
      }
      if (!data.CLOUDINARY_API_KEY) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_API_KEY'],
          message: 'Required when STORAGE_PROVIDER=cloudinary',
        });
      }
      if (!data.CLOUDINARY_API_SECRET) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_API_SECRET'],
          message: 'Required when STORAGE_PROVIDER=cloudinary',
        });
      }
    }

    if (data.STORAGE_PROVIDER === 'supabase') {
      if (!data.SUPABASE_URL) {
        ctx.addIssue({
          code: 'custom',
          path: ['SUPABASE_URL'],
          message: 'Required when STORAGE_PROVIDER=supabase',
        });
      }
      if (!data.SUPABASE_SERVICE_ROLE_KEY) {
        ctx.addIssue({
          code: 'custom',
          path: ['SUPABASE_SERVICE_ROLE_KEY'],
          message: 'Required when STORAGE_PROVIDER=supabase',
        });
      }
    }
  });

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;
let envFileLoaded = false;

function loadDotEnvIfPresent(): void {
  if (envFileLoaded || process.env.NODE_ENV === 'test') {
    return;
  }
  envFileLoaded = true;
  const envPath = resolve(process.cwd(), '.env');
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

/**
 * Loads `.env` if present, validates environment variables once, and returns typed config.
 */
export function getEnvConfig(forceReload = false): AppEnv {
  if (cachedEnv && !forceReload) {
    return cachedEnv;
  }

  loadDotEnvIfPresent();

  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
