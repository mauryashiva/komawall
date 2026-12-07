import type { ParsedTarget } from '@/types/cli.types';

const DEFAULT_API_BASE = process.env.KOMAWALL_API_URL ?? 'http://localhost:4000';
const SLUG_PATTERN = /^[a-z0-9-]+$/;

/**
 * Resolves any user-pasted KomaWall share URL, direct API URL, or raw slug
 * into candidate CLI manifest endpoints.
 */
export function resolveTargetUrl(
  rawInput: string,
  explicitApiBase?: string,
): ParsedTarget {
  const input = rawInput.trim();
  if (!input) {
    throw new Error('Please provide a KomaWall animation URL or slug.');
  }

  const fallbackApi = (explicitApiBase ?? DEFAULT_API_BASE).replace(/\/+$/, '');

  if (SLUG_PATTERN.test(input)) {
    return {
      slug: input,
      manifestCandidates: [
        `${fallbackApi}/api/v1/animations/${input}/cli`,
      ],
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error(
      `Invalid animation URL or slug: "${rawInput}". Example: http://localhost:3000/w/sakura-twilight-express`,
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const pathname = parsed.pathname.replace(/\/+$/, '');
  const cliPathMatch = pathname.match(/^\/api\/v1\/animations\/([a-z0-9-]+)\/cli$/);
  if (cliPathMatch) {
    return {
      slug: cliPathMatch[1],
      manifestCandidates: [`${parsed.origin}${pathname}`],
    };
  }

  const webPathMatch = pathname.match(/^\/w\/([a-z0-9-]+)$/);
  const slug = webPathMatch?.[1] ?? pathname.split('/').filter(Boolean).pop() ?? '';

  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Could not extract a valid scene slug from URL: ${input}`);
  }

  const candidates = new Set<string>();
  candidates.add(`${parsed.origin}/api/cli/${slug}`);
  if (parsed.port === '3000') {
    candidates.add(`${parsed.protocol}//${parsed.hostname}:4000/api/v1/animations/${slug}/cli`);
  }
  candidates.add(`${fallbackApi}/api/v1/animations/${slug}/cli`);

  return {
    slug,
    manifestCandidates: [...candidates],
  };
}
