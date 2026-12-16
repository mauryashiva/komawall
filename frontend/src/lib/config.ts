export const FRONTEND_CONFIG = {
  appName: 'KomaWall',
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
} as const;

export function buildWallpaperCommands(slug: string, _shareUrl?: string) {
  const winScriptUrl = `${FRONTEND_CONFIG.appUrl}/api/win/${slug}`;
  return {
    winNoNode: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm '${winScriptUrl}' | iex"`,
  };
}
