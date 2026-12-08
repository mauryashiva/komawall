import type { AnimationPublicItem } from '@modules/animations/types/animation.types.js';

function escapePsSingle(value: string): string {
  return value.replace(/'/g, "''");
}

/**
 * Generates a self-contained Windows PowerShell 5.1+ script that applies
 * the wallpaper on any Windows 10/11 PC without requiring Node.js.
 * Sets static desktop wallpaper immediately and uses/installs Lively Wallpaper
 * via built-in winget for moving live video/HTML5 playback.
 */
export function generateWindowsApplyScript(
  item: AnimationPublicItem,
  applyTrackUrl: string,
): string {
  const isVideo = item.mediaKind === 'video' && Boolean(item.videoUrl);
  const liveSourceUrl = isVideo ? item.videoUrl! : item.liveSceneUrl;
  const liveExt = isVideo
    ? liveSourceUrl.toLowerCase().includes('.webm')
      ? '.webm'
      : '.mp4'
    : '.html';
  const staticExt = item.staticWallpaperUrl.toLowerCase().includes('.jpg')
    ? '.jpg'
    : '.png';

  const safeTitle = escapePsSingle(item.title);
  const safeSlug = escapePsSingle(item.slug);
  const safeStaticUrl = escapePsSingle(item.staticWallpaperUrl);
  const safeLiveUrl = escapePsSingle(liveSourceUrl);
  const safeApplyUrl = escapePsSingle(applyTrackUrl);

  return `$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$title = '${safeTitle}'
$slug = '${safeSlug}'
$staticUrl = '${safeStaticUrl}'
$liveUrl = '${safeLiveUrl}'
$applyUrl = '${safeApplyUrl}'

$cacheDir = Join-Path $env:LOCALAPPDATA 'KomaWall\\wallpapers'
New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null

$staticPath = Join-Path $cacheDir ($slug + '${staticExt}')
$livePath = Join-Path $cacheDir ($slug + '${(isVideo ? liveExt : '-live.html')}')

Write-Host ""
Write-Host "KomaWall :: $title" -ForegroundColor Cyan
Write-Host "[1/4] Downloading wallpaper assets..."
Invoke-WebRequest -Uri $staticUrl -OutFile $staticPath -UseBasicParsing
Invoke-WebRequest -Uri $liveUrl -OutFile $livePath -UseBasicParsing

Write-Host "[2/4] Setting instant desktop wallpaper frame..."
Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class KomaWallWin32 {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@
[void][KomaWallWin32]::SystemParametersInfo(20, 0, $staticPath, 3)

function Find-LivelyCli {
  $cmd = Get-Command 'livelycu.exe' -ErrorAction SilentlyContinue
  if ($cmd -and (Test-Path $cmd.Source)) {
    return @{ Cli = $cmd.Source; App = (Join-Path (Split-Path $cmd.Source) 'Lively.exe') }
  }
  $dirs = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\\Lively Wallpaper'),
    'C:\\Program Files\\Lively Wallpaper',
    'C:\\Program Files (x86)\\Lively Wallpaper'
  )
  foreach ($d in $dirs) {
    $cu = Join-Path $d 'livelycu.exe'
    $app = Join-Path $d 'Lively.exe'
    if (Test-Path $cu) { return @{ Cli = $cu; App = $(if (Test-Path $app) { $app } else { $null }) } }
    if (Test-Path $app) { return @{ Cli = $app; App = $app } }
  }
  $storeApp = Join-Path $env:LOCALAPPDATA 'Microsoft\\WindowsApps\\Lively.exe'
  if (Test-Path $storeApp) { return @{ Cli = $storeApp; App = $storeApp } }
  return $null
}

Write-Host "[3/4] Checking Windows live wallpaper engine (Lively Wallpaper)..."
$lively = Find-LivelyCli
if (-not $lively) {
  $winget = Get-Command 'winget' -ErrorAction SilentlyContinue
  if ($winget) {
    Write-Host "      Installing free open-source Lively Wallpaper (one-time setup)..." -ForegroundColor Yellow
    & winget install --id rocksdanister.LivelyWallpaper --exact --accept-package-agreements --accept-source-agreements
    Start-Sleep -Seconds 2
    $lively = Find-LivelyCli
  }
}

if ($lively) {
  Write-Host "[4/4] Applying moving live wallpaper..."
  $running = Get-Process -Name 'Lively' -ErrorAction SilentlyContinue
  if (-not $running -and $lively.App -and (Test-Path $lively.App)) {
    Start-Process -FilePath $lively.App | Out-Null
    Start-Sleep -Seconds 5
  }
  $appliedLive = $false
  for ($attempt = 1; $attempt -le 3; $attempt++) {
    try {
      & $lively.Cli setwp --file $livePath | Out-Null
      if ($LASTEXITCODE -eq 0 -or $null -eq $LASTEXITCODE) {
        $appliedLive = $true
        break
      }
    } catch {}
    Start-Sleep -Seconds 2
  }
  if ($appliedLive) {
    Write-Host "Done! Moving live wallpaper is now active on your desktop." -ForegroundColor Green
  } else {
    Write-Host "Static wallpaper applied. Open Lively Wallpaper from Start Menu and re-run to activate motion." -ForegroundColor Yellow
  }
} else {
  Write-Host "[4/4] Static wallpaper applied. Install Lively Wallpaper (https://www.rocksdanister.com/lively/) and re-run for moving motion." -ForegroundColor Yellow
}

try {
  Invoke-RestMethod -Method Post -Uri $applyUrl -TimeoutSec 3 | Out-Null
} catch {}
Write-Host ""
`;
}
