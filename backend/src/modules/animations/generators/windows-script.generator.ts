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
  const isVideoFlag = isVideo ? '$true' : '$false';

  return `$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

try {
  $title = '${safeTitle}'
  $slug = '${safeSlug}'
  $staticUrl = '${safeStaticUrl}'
  $liveUrl = '${safeLiveUrl}'
  $applyUrl = '${safeApplyUrl}'
  $isVideo = ${isVideoFlag}

  $cacheDir = Join-Path $env:LOCALAPPDATA 'KomaWall\\wallpapers'
  New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null

  $staticPath = Join-Path $cacheDir ($slug + '${staticExt}')
  if ($isVideo) {
    $livePath = Join-Path $cacheDir ($slug + '${liveExt}')
    $liveTarget = $livePath
  } else {
    $sceneDir = Join-Path $cacheDir $slug
    New-Item -ItemType Directory -Path $sceneDir -Force | Out-Null
    $livePath = Join-Path $sceneDir 'index.html'
    $liveTarget = $sceneDir
  }

  Write-Host ""
  Write-Host "KomaWall :: $title" -ForegroundColor Cyan
  Write-Host "[1/4] Downloading wallpaper assets..."
  Invoke-WebRequest -Uri $staticUrl -OutFile $staticPath -UseBasicParsing
  Invoke-WebRequest -Uri $liveUrl -OutFile $livePath -UseBasicParsing

  if (-not $isVideo) {
    $thumbName = 'thumbnail${staticExt}'
    Copy-Item -Path $staticPath -Destination (Join-Path $liveTarget $thumbName) -Force
    $livelyInfo = @{
      AppVersion = '1.0.0.0'
      Title = $title
      Thumbnail = $thumbName
      Preview = $thumbName
      Desc = 'KomaWall Live Scene'
      Author = 'KomaWall'
      License = ''
      Contact = ''
      Type = 1
      FileName = 'index.html'
      Arguments = ''
      IsAbsolutePath = $false
    } | ConvertTo-Json -Depth 3
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText((Join-Path $liveTarget 'LivelyInfo.json'), $livelyInfo, $utf8NoBom)
  }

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
    $runningProc = Get-Process -Name 'Lively' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($runningProc -and $runningProc.Path) {
      if ($runningProc.Path -like '*\\WindowsApps\\*') {
        $appxRunning = Get-AppxPackage -Name '*Lively*' -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($appxRunning) {
          return @{ Cli = $null; App = $null; IsCu = $false; AppxId = "$($appxRunning.PackageFamilyName)!App" }
        }
      } elseif (Test-Path $runningProc.Path) {
        $procDir = Split-Path $runningProc.Path
        $siblingCu = Join-Path $procDir 'livelycu.exe'
        if (Test-Path $siblingCu) {
          return @{ Cli = $siblingCu; App = $runningProc.Path; IsCu = $true; AppxId = $null }
        }
        return @{ Cli = $runningProc.Path; App = $runningProc.Path; IsCu = $false; AppxId = $null }
      }
    }

    $cuCmd = Get-Command 'livelycu.exe' -ErrorAction SilentlyContinue
    if ($cuCmd -and (Test-Path $cuCmd.Source)) {
      $siblingApp = Join-Path (Split-Path $cuCmd.Source) 'Lively.exe'
      return @{ Cli = $cuCmd.Source; App = $(if (Test-Path $siblingApp) { $siblingApp } else { $null }); IsCu = $true; AppxId = $null }
    }

    $dirs = New-Object System.Collections.Generic.List[string]
    $dirs.Add((Join-Path $env:LOCALAPPDATA 'Programs\\Lively Wallpaper'))
    $dirs.Add('C:\\Program Files\\Lively Wallpaper')
    $dirs.Add('C:\\Program Files (x86)\\Lively Wallpaper')

    $regPaths = @(
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
    )
    foreach ($rp in $regPaths) {
      Get-ItemProperty -Path $rp -ErrorAction SilentlyContinue | Where-Object {
        $_.DisplayName -like '*Lively Wallpaper*' -and $_.InstallLocation
      } | ForEach-Object {
        $dirs.Add($_.InstallLocation)
      }
    }

    foreach ($d in ($dirs | Select-Object -Unique)) {
      if (-not $d) { continue }
      $cu = Join-Path $d 'livelycu.exe'
      $app = Join-Path $d 'Lively.exe'
      if (Test-Path $cu) {
        return @{ Cli = $cu; App = $(if (Test-Path $app) { $app } else { $null }); IsCu = $true; AppxId = $null }
      }
      if (Test-Path $app) {
        return @{ Cli = $app; App = $app; IsCu = $false; AppxId = $null }
      }
    }

    $appCmd = Get-Command 'Lively.exe' -ErrorAction SilentlyContinue
    if ($appCmd -and (Test-Path $appCmd.Source)) {
      return @{ Cli = $appCmd.Source; App = $appCmd.Source; IsCu = $false; AppxId = $null }
    }

    $storeCu = Join-Path $env:LOCALAPPDATA 'Microsoft\\WindowsApps\\livelycu.exe'
    if (Test-Path $storeCu) {
      return @{ Cli = $storeCu; App = $null; IsCu = $true; AppxId = $null }
    }

    $storeApp = Join-Path $env:LOCALAPPDATA 'Microsoft\\WindowsApps\\Lively.exe'
    $appx = Get-AppxPackage -Name '*Lively*' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($appx) {
      return @{ Cli = $null; App = $null; IsCu = $false; AppxId = "$($appx.PackageFamilyName)!App" }
    }
    if (Test-Path $storeApp) {
      return @{ Cli = $storeApp; App = $storeApp; IsCu = $false; AppxId = $null }
    }

    return $null
  }

  function Wait-LivelyReady {
    param([int]$TimeoutSeconds = 20)
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
      $proc = Get-Process -Name 'Lively' -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($proc -and $proc.Responding) {
        Start-Sleep -Seconds 3
        return $true
      }
      Start-Sleep -Seconds 1
    }
    return $false
  }

  Write-Host "[3/4] Checking Windows live wallpaper engine (Lively Wallpaper)..."
  $lively = Find-LivelyCli
  $justInstalled = $false
  if (-not $lively) {
    $winget = Get-Command 'winget' -ErrorAction SilentlyContinue
    if ($winget) {
      Write-Host "      Installing free open-source Lively Wallpaper via winget (one-time setup)..." -ForegroundColor Yellow
      try {
        & winget install --id rocksdanister.LivelyWallpaper --exact --accept-package-agreements --accept-source-agreements
      } catch {}
      Start-Sleep -Seconds 3
      $lively = Find-LivelyCli
      if ($lively) { $justInstalled = $true }
    }

    if (-not $lively) {
      Write-Host "      Downloading Lively Wallpaper installer directly (one-time setup)..." -ForegroundColor Yellow
      try {
        $release = Invoke-RestMethod -Uri 'https://api.github.com/repos/rocksdanister/lively/releases/latest' -Headers @{ 'User-Agent' = 'KomaWall' } -UseBasicParsing
        $asset = $release.assets | Where-Object { $_.name -match '^lively_setup.*\\.exe$' } | Select-Object -First 1
        if ($asset -and $asset.browser_download_url) {
          $setupPath = Join-Path $env:TEMP 'komawall-lively-setup.exe'
          Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $setupPath -UseBasicParsing
          Write-Host "      Installing Lively Wallpaper silently..." -ForegroundColor Yellow
          Start-Process -FilePath $setupPath -ArgumentList '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CURRENTUSER' -Wait
          Remove-Item -Path $setupPath -Force -ErrorAction SilentlyContinue
          Start-Sleep -Seconds 3
          $lively = Find-LivelyCli
          if ($lively) { $justInstalled = $true }
        }
      } catch {}
    }
  }

  if ($lively) {
    Write-Host "[4/4] Applying moving live wallpaper..."
    $running = Get-Process -Name 'Lively' -ErrorAction SilentlyContinue
    if (-not $running) {
      if ($lively.App -and (Test-Path $lively.App)) {
        Start-Process -FilePath $lively.App | Out-Null
      } elseif ($lively.AppxId) {
        Start-Process -FilePath 'explorer.exe' -ArgumentList "shell:AppsFolder\\$($lively.AppxId)" | Out-Null
      }
      $waitSec = if ($justInstalled) { 25 } else { 15 }
      [void](Wait-LivelyReady -TimeoutSeconds $waitSec)
    }

    $appliedLive = $false
    if ($lively.AppxId) {
      Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[ComImport, Guid("2e941141-7f97-4756-ba1d-9decde894a3d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IApplicationActivationManager {
  int ActivateApplication([In] string appUserModelId, [In] string arguments, [In] uint options, [Out] out uint processId);
}
[ComImport, Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C")]
public class ApplicationActivationManagerClass {}
public static class KomaWallAam {
  public static uint Launch(string aumid, string args) {
    var mgr = (IApplicationActivationManager)new ApplicationActivationManagerClass();
    uint pid;
    int hr = mgr.ActivateApplication(aumid, args, 0, out pid);
    if (hr != 0) throw Marshal.GetExceptionForHR(hr);
    return pid;
  }
}
"@
    }

    for ($attempt = 1; $attempt -le 4; $attempt++) {
      try {
        if ($lively.IsCu -and $lively.Cli) {
          $global:LASTEXITCODE = 0
          & $lively.Cli setwp --file $liveTarget | Out-Null
          if ($LASTEXITCODE -eq 0) {
            $appliedLive = $true
            break
          }
        } elseif ($lively.AppxId) {
          $argStr = 'setwp --file "' + $liveTarget + '"'
          $pidOut = [KomaWallAam]::Launch($lively.AppxId, $argStr)
          if ($pidOut -gt 0) {
            $appliedLive = $true
            break
          }
        } elseif ($lively.Cli) {
          $argStr = 'setwp --file "' + $liveTarget + '"'
          $p = Start-Process -FilePath $lively.Cli -ArgumentList $argStr -PassThru -ErrorAction Stop
          Start-Sleep -Seconds 2
          if ($p -or (Get-Process -Name 'Lively' -ErrorAction SilentlyContinue)) {
            $appliedLive = $true
            break
          }
        }
      } catch {}
      Start-Sleep -Seconds 3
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
} catch {
  Write-Host ""
  Write-Host "KomaWall Error: $($_.Exception.Message)" -ForegroundColor Red
  Read-Host "Press Enter to close"
  exit 1
}
`;
}
