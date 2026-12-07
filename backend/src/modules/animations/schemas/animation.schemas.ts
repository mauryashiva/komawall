import { z } from 'zod';

export const AnimationCategoryValues = [
  'anime-movies',
  'shonen-action',
  'cyberpunk-anime',
  'fantasy-spirit',
  'sci-fi-cosmos',
] as const;

export const ListAnimationsQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(AnimationCategoryValues).optional(),
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  sort: z.enum(['popular', 'newest', 'applies']).default('newest'),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

export type ListAnimationsQuery = z.infer<typeof ListAnimationsQuerySchema>;

export const SlugParamSchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(
    /^[a-z0-9-]+$/,
    'Slug may contain lowercase letters, numbers, and hyphens only',
  );

export const UploadAnimationBodySchema = z.object({
  title: z.string().trim().min(2).max(80),
  seriesMood: z.string().trim().min(2).max(60).default('Anime Character Scene'),
  description: z
    .string()
    .trim()
    .min(4)
    .max(400)
    .default('Custom anime character animation uploaded to KomaWall.'),
  category: z.enum(AnimationCategoryValues).default('anime-movies'),
  tags: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((raw) =>
      raw
        ? raw
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
            .slice(0, 8)
        : ['anime', 'character', 'live'],
    ),
  width: z.coerce.number().int().min(320).max(7680).default(1920),
  height: z.coerce.number().int().min(320).max(4320).default(1080),
  fps: z.coerce.number().int().min(15).max(144).default(60),
});

export type UploadAnimationBody = z.infer<typeof UploadAnimationBodySchema>;

export const UploadSignatureBodySchema = z.object({
  title: z.string().trim().min(2).max(80),
  seriesMood: z.string().trim().min(2).max(60).default('Anime Character Scene'),
  description: z
    .string()
    .trim()
    .min(4)
    .max(400)
    .default('Custom anime character animation uploaded to KomaWall.'),
  category: z.enum(AnimationCategoryValues).default('anime-movies'),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((raw) => {
      const list = Array.isArray(raw)
        ? raw
        : raw
          ? raw.split(',')
          : ['anime', 'character', 'live'];
      return list
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 8);
    }),
  hasThumbnail: z.boolean().default(false),
});

export type UploadSignatureBody = z.infer<typeof UploadSignatureBodySchema>;

export const RegisterDirectUploadBodySchema = z.object({
  slug: SlugParamSchema.optional(),
  title: z.string().trim().min(2).max(80),
  seriesMood: z.string().trim().min(2).max(60).default('Anime Character Scene'),
  description: z
    .string()
    .trim()
    .min(4)
    .max(400)
    .default('Custom anime character animation uploaded to KomaWall.'),
  category: z.enum(AnimationCategoryValues).default('anime-movies'),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default(['anime', 'character', 'live']),
  width: z.coerce.number().int().min(320).max(7680).default(1920),
  height: z.coerce.number().int().min(320).max(4320).default(1080),
  fps: z.coerce.number().int().min(15).max(144).default(60),
  videoUrl: z.string().url(),
  videoKey: z.string().trim().min(2).max(240),
  thumbnailUrl: z.string().url().optional(),
  thumbnailKey: z.string().trim().min(2).max(240).optional(),
});

export type RegisterDirectUploadBody = z.infer<
  typeof RegisterDirectUploadBodySchema
>;
