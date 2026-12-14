# Builds gtaw-lspd-cad with MSYS2 and installs it into FiveM.
#  1) installs the MSYS2 build tools if they are missing (asks first)
#  2) runs tools/build-mingw.sh (tools\install.bat dev makes a developer build)
#  3) copies gtaw-lspd-cad.asi into the FiveM plugins folder
#  4) developer build only: links gtaw-lspd-cad-web to build\web, so a rebuilt bundle is picked up
#     without copying anything, even while the game is running
param([switch]$Dev)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$build = Join-Path $repo 'build'
$plugins = Join-Path $env:LOCALAPPDATA 'FiveM\FiveM.app\plugins'
if (-not (Test-Path $plugins)) { throw "FiveM plugins folder not found: $plugins" }

$msys = @($env:MSYS2_ROOT, 'C:\msys64', 'C:\tools\msys64') |
  Where-Object { $_ -and (Test-Path (Join-Path $_ 'usr\bin\bash.exe')) } | Select-Object -First 1
if (-not $msys) { throw 'MSYS2 not found. Install it from https://www.msys2.org (default folder C:\msys64) and run this again.' }
$bash = Join-Path $msys 'usr\bin\bash.exe'

function Invoke-Msys([string]$command) {
  $env:MSYSTEM = 'MINGW64'
  $env:CHERE_INVOKING = '1'
  Push-Location $repo
  try { & $bash -lc $command | Out-Host } finally { Pop-Location }
  return $LASTEXITCODE
}

$bin = Join-Path $msys 'mingw64\bin'
$haveTools = (Test-Path (Join-Path $bin 'g++.exe')) -and (Test-Path (Join-Path $bin 'windres.exe')) -and
  ((Test-Path (Join-Path $msys 'usr\bin\python3.exe')) -or (Test-Path (Join-Path $bin 'python3.exe')))
if (-not $haveTools) {
  $answer = Read-Host 'The MSYS2 build tools (gcc, binutils, python) are missing. Install them now? [Y/n]'
  if ($answer -match '^[nN]') { throw 'Build tools are needed to build the plugin.' }
  if ((Invoke-Msys 'pacman -S --needed --noconfirm mingw-w64-x86_64-gcc mingw-w64-x86_64-binutils python') -ne 0) {
    throw 'Installing the build tools failed.'
  }
}

Write-Host 'Building...'
$cmd = if ($Dev) { 'DEV=1 tools/build-mingw.sh' } else { 'tools/build-mingw.sh' }
if ((Invoke-Msys $cmd) -ne 0) { throw 'Build failed; see the messages above.' }

try {
  Copy-Item (Join-Path $build 'package\gtaw-lspd-cad.asi') $plugins -Force
  Write-Host 'Copied gtaw-lspd-cad.asi.'
} catch {
  throw "Could not copy the .asi. Close the game and run this again. ($($_.Exception.Message))"
}

$web = Join-Path $plugins 'gtaw-lspd-cad-web'
if (Test-Path $web) {
  $item = Get-Item $web -Force
  if ($item.LinkType -eq 'Junction') { $item.Delete() }
  elseif (Test-Path (Join-Path $web 'c1.js')) { Remove-Item $web -Recurse -Force }   # left by an earlier install
  else { throw "$web does not look like ours; check it by hand." }
}
if (Test-Path (Join-Path $build 'package\gtaw-lspd-cad-web')) {
  New-Item -ItemType Junction -Path $web -Target (Join-Path $build 'web') | Out-Null
  Write-Host "Developer build: gtaw-lspd-cad-web -> $(Join-Path $build 'web')"
}
Write-Host 'Done. If the game is running, close and reopen the CAD. Log: gtaw-lspd-cad.log'
