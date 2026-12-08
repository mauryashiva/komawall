export const FRONTEND_CONFIG = {
  appName: 'KomaWall',
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  cliPackage: process.env.NEXT_PUBLIC_CLI_PACKAGE ?? 'komawall',
} as const;

export function buildWallpaperCommands(slug: string, shareUrl: string) {
  const pkg = FRONTEND_CONFIG.cliPackage;
  const winScriptUrl = `${FRONTEND_CONFIG.appUrl}/api/win/${slug}`;
  return {
    winNoNode: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm '${winScriptUrl}' | iex"`,
    globalCmd: `${pkg} set ${shareUrl}`,
    live: `${pkg} set ${shareUrl} --live`,
    npx: `npx ${pkg} set ${shareUrl}`,
    localCli: `node cli/dist/index.js set ${shareUrl}`,
    apiDirect: `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/${slug}/cli`,
  };
}
