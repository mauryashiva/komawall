import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface ApplyOutcome {
  platform: NodeJS.Platform;
  mode: 'static' | 'live-lively';
  applied: boolean;
  details: string;
}

interface LivelyPaths {
  cliPath: string;
  appPath: string | null;
}

async function resolveOnPath(exeName: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('where.exe', [exeName], {
      windowsHide: true,
    });
    const first = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean);
    return first && existsSync(first) ? first : null;
  } catch {
    return null;
  }
}

async function findLivelyExecutable(): Promise<LivelyPaths | null> {
  const localAppData = process.env.LOCALAPPDATA ?? '';
  const installDirs = [
    join(localAppData, 'Programs', 'Lively Wallpaper'),
    'C:\\Program Files\\Lively Wallpaper',
    'C:\\Program Files (x86)\\Lively Wallpaper',
  ];

  const pathCu = await resolveOnPath('livelycu.exe');
  if (pathCu) {
    const siblingApp = join(dirname(pathCu), 'Lively.exe');
    return {
      cliPath: pathCu,
      appPath: existsSync(siblingApp) ? siblingApp : null,
    };
  }

  for (const dir of installDirs) {
    const cu = join(dir, 'livelycu.exe');
    const app = join(dir, 'Lively.exe');
    if (existsSync(cu)) {
      return { cliPath: cu, appPath: existsSync(app) ? app : null };
    }
    if (existsSync(app)) {
      return { cliPath: app, appPath: app };
    }
  }

  const storeAlias = join(localAppData, 'Microsoft', 'WindowsApps', 'Lively.exe');
  if (existsSync(storeAlias)) {
    return { cliPath: storeAlias, appPath: storeAlias };
  }

  return null;
}

async function ensureLivelyRunning(appPath: string | null): Promise<void> {
  try {
    const { stdout } = await execFileAsync(
      'tasklist',
      ['/FI', 'IMAGENAME eq Lively.exe', '/NH'],
      { windowsHide: true },
    );
    if (stdout.toLowerCase().includes('lively.exe')) {
      return;
    }
  } catch {
    // Proceed to attempt launch if appPath is known.
  }

  if (appPath) {
    const child = spawn(appPath, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
}

async function applyWindowsStaticWallpaper(imagePath: string): Promise<void> {
  const escaped = imagePath.replace(/'/g, "''");
  const script = [
    'Add-Type -TypeDefinition @"',
    'using System.Runtime.InteropServices;',
    'public class KomaWallWin32 {',
    '  [DllImport("user32.dll", CharSet = CharSet.Unicode)]',
    '  public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);',
    '}',
    '"@',
    `$result = [KomaWallWin32]::SystemParametersInfo(20, 0, '${escaped}', 3)`,
    'if ($result -eq 0) { throw "SystemParametersInfo failed to set desktop wallpaper." }',
  ].join('\n');

  await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    { windowsHide: true },
  );
}

async function applyMacWallpaper(imagePath: string): Promise<void> {
  const escaped = imagePath.replace(/"/g, '\\"');
  await execFileAsync('osascript', [
    '-e',
    `tell application "System Events" to tell every desktop to set picture to "${escaped}"`,
  ]);
}

async function applyLinuxWallpaper(imagePath: string): Promise<void> {
  const fileUri = `file://${imagePath}`;
  try {
    await execFileAsync('gsettings', [
      'set',
      'org.gnome.desktop.background',
      'picture-uri',
      fileUri,
    ]);
    await execFileAsync('gsettings', [
      'set',
      'org.gnome.desktop.background',
      'picture-uri-dark',
      fileUri,
    ]);
  } catch {
    await execFileAsync('feh', ['--bg-fill', imagePath]);
  }
}

export async function applyDesktopWallpaper(options: {
  staticImagePath: string;
  liveAssetPath: string;
  preferLive: boolean;
  dryRun: boolean;
}): Promise<ApplyOutcome> {
  const platform = process.platform;

  if (options.dryRun) {
    return {
      platform,
      mode: options.preferLive ? 'live-lively' : 'static',
      applied: false,
      details: `Dry run complete. Assets saved at ${options.staticImagePath} and ${options.liveAssetPath}`,
    };
  }

  if (platform === 'win32') {
    if (options.preferLive) {
      const lively = await findLivelyExecutable();
      if (lively) {
        await ensureLivelyRunning(lively.appPath);
        await execFileAsync(
          lively.cliPath,
          ['setwp', '--file', options.liveAssetPath],
          { windowsHide: true },
        );
        return {
          platform,
          mode: 'live-lively',
          applied: true,
          details: `Applied live animated wallpaper (${options.liveAssetPath}) via Lively Wallpaper.`,
        };
      }

      await applyWindowsStaticWallpaper(options.staticImagePath);
      return {
        platform,
        mode: 'static',
        applied: true,
        details:
          'Windows cannot play MP4 videos natively on desktop, so the still frame was applied. To make it move: install free Lively Wallpaper (`winget install rocksdanister.LivelyWallpaper`), open Lively Wallpaper once, then re-run with `--live`.',
      };
    }

    await applyWindowsStaticWallpaper(options.staticImagePath);
    return {
      platform,
      mode: 'static',
      applied: true,
      details:
        'Applied static frame to Windows Desktop. Pass `--live` (with Lively Wallpaper installed) to run the moving animation.',
    };
  }

  if (platform === 'darwin') {
    await applyMacWallpaper(options.staticImagePath);
    return {
      platform,
      mode: 'static',
      applied: true,
      details: 'Applied KomaWall scene to macOS Desktop.',
    };
  }

  if (platform === 'linux') {
    await applyLinuxWallpaper(options.staticImagePath);
    return {
      platform,
      mode: 'static',
      applied: true,
      details: 'Applied KomaWall scene to Linux Desktop.',
    };
  }

  throw new Error(`Unsupported operating system: ${platform}`);
}
