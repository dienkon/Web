param(
  [switch]$SkipWebBuild,
  [switch]$SkipSmoke
)

$ErrorActionPreference = 'Stop'
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$distDir = Join-Path $root 'dist'
$rustDir = Join-Path $root 'src-rust'
$outDir = Join-Path $distDir 'desktop'
$workDir = Join-Path $root 'src-rust\target\pkg-work'

if (-not $SkipWebBuild) {
  Write-Host "==> Building complete offline ChemDex web bundle..."
  Push-Location $root
  try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "Web build failed." }
  } finally {
    Pop-Location
  }
}

if (-not (Test-Path (Join-Path $distDir 'index.html'))) {
  throw "Missing dist/index.html. Run web build first."
}

Write-Host "==> Compiling Native Rust ChemDex Engine & Setup Installer (Release, LTO, Stripped)..."
Push-Location $rustDir
try {
  cargo build --release --offline
  if ($LASTEXITCODE -ne 0) {
    cargo build --release
    if ($LASTEXITCODE -ne 0) { throw "Cargo release build failed." }
  }
} finally {
  Pop-Location
}

$appStub = Join-Path $rustDir 'target\release\chemdex.exe'
$setupStub = Join-Path $rustDir 'target\release\chemdex-installer.exe'
if (-not (Test-Path $appStub) -or -not (Test-Path $setupStub)) {
  throw "Expected Rust release binaries not found."
}

New-Item -ItemType Directory -Force -Path $outDir, $workDir | Out-Null

# 1. Pack deduplicated offline dist/ into chemdex-assets.pak (ZIP archive)
$assetsPak = Join-Path $workDir 'chemdex-assets.pak'
if (Test-Path $assetsPak) { Remove-Item $assetsPak -Force }

Write-Host "==> Packing offline ChemDex assets into compressed archive (deduplicating library)..."
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipStream = [IO.File]::Create($assetsPak)
$archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
$packedFiles = 0
$rawBytes = [int64]0
try {
  $skipExt = @('.png', '.jpg', '.jpeg', '.webp', '.woff2', '.mp3', '.glb')
  $allFiles = Get-ChildItem -Path $distDir -Recurse -File
  foreach ($f in $allFiles) {
    $rel = $f.FullName.Substring($distDir.Length + 1).Replace('\', '/')
    # Skip output folders, dev test-3d.html, source maps, and duplicated trung-tam/assets/library (served from assets/library)
    if ($rel.StartsWith('desktop/') -or $rel.StartsWith('android/') -or $rel -eq 'test-3d.html' -or $rel.EndsWith('.map') -or $rel.StartsWith('trung-tam/assets/library/')) {
      continue
    }
    $ext = $f.Extension.ToLowerInvariant()
    $level = if ($skipExt -contains $ext) { [System.IO.Compression.CompressionLevel]::Fastest } else { [System.IO.Compression.CompressionLevel]::Optimal }
    $entry = $archive.CreateEntry($rel, $level)
    $inFs = [IO.File]::OpenRead($f.FullName)
    $es = $entry.Open()
    try {
      $inFs.CopyTo($es)
    } finally {
      $es.Dispose()
      $inFs.Dispose()
    }
    $packedFiles++
    $rawBytes += $f.Length
  }
} finally {
  $archive.Dispose()
  $zipStream.Dispose()
}

$pakLen = (Get-Item $assetsPak).Length
Write-Host ("    Packed {0} offline files ({1:N1} MB raw -> {2:N1} MB compressed)" -f $packedFiles, ($rawBytes / 1MB), ($pakLen / 1MB))

# 2. Build Standalone Portable single-file ChemDex.exe (Rust binary + CHMDATA1 appended archive)
$portableExe = Join-Path $outDir 'ChemDex.exe'
Write-Host "==> Assembling standalone portable ChemDex.exe..."
$outFs = [IO.File]::Create($portableExe)
try {
  $stubBytes = [IO.File]::ReadAllBytes($appStub)
  $outFs.Write($stubBytes, 0, $stubBytes.Length)
  $pakFs = [IO.File]::OpenRead($assetsPak)
  try {
    $pakFs.CopyTo($outFs)
  } finally {
    $pakFs.Dispose()
  }
  $lenBytes = [BitConverter]::GetBytes([uint64]$pakLen)
  $magic = [Text.Encoding]::ASCII.GetBytes('CHMDATA1')
  $outFs.Write($lenBytes, 0, 8)
  $outFs.Write($magic, 0, 8)
} finally {
  $outFs.Dispose()
}

# 3. Build Native Windows Setup Installer ChemDex-Setup-x64.exe (Installer Stub + ZIP containing ChemDex.exe + CHMSFX20)
$setupPayloadZip = Join-Path $workDir 'setup-payload.zip'
if (Test-Path $setupPayloadZip) { Remove-Item $setupPayloadZip -Force }
$sZipFs = [IO.File]::Create($setupPayloadZip)
$sArc = New-Object System.IO.Compression.ZipArchive($sZipFs, [System.IO.Compression.ZipArchiveMode]::Create, $false)
try {
  # Store already-compressed ChemDex.exe with NoCompression for instant extraction!
  $e = $sArc.CreateEntry('ChemDex.exe', [System.IO.Compression.CompressionLevel]::NoCompression)
  $inExe = [IO.File]::OpenRead($portableExe)
  $es = $e.Open()
  try { $inExe.CopyTo($es) } finally { $es.Dispose(); $inExe.Dispose() }
} finally {
  $sArc.Dispose()
  $sZipFs.Dispose()
}

$setupExe = Join-Path $outDir 'ChemDex-Setup-x64.exe'
$payloadLen = (Get-Item $setupPayloadZip).Length
Write-Host "==> Assembling native Rust Windows installer ChemDex-Setup-x64.exe..."
$setFs = [IO.File]::Create($setupExe)
try {
  $stubBytes = [IO.File]::ReadAllBytes($setupStub)
  $setFs.Write($stubBytes, 0, $stubBytes.Length)
  $pFs = [IO.File]::OpenRead($setupPayloadZip)
  try { $pFs.CopyTo($setFs) } finally { $pFs.Dispose() }
  $lenBytes = [BitConverter]::GetBytes([uint64]$payloadLen)
  $magic = [Text.Encoding]::ASCII.GetBytes('CHMSFX20')
  $setFs.Write($lenBytes, 0, 8)
  $setFs.Write($magic, 0, 8)
} finally {
  $setFs.Dispose()
}

Remove-Item $assetsPak, $setupPayloadZip -Force -ErrorAction SilentlyContinue

# 4. Run live automated smoke tests on BOTH ChemDex.exe AND ChemDex-Setup-x64.exe
if (-not $SkipSmoke) {
  Write-Host "==> Running live smoke test on portable ChemDex.exe (Home + Lab 3D WebGL2)..."
  $tmpProf = Join-Path ([IO.Path]::GetTempPath()) ("chemdex-smoke-" + [Guid]::NewGuid().ToString("N").Substring(0,8))
  $reportPath = Join-Path $workDir 'desktop-smoke-report.json'
  if (Test-Path $reportPath) { Remove-Item $reportPath -Force }
  try {
    $env:CHEMDEX_PROFILE_DIR = $tmpProf
    $p = Start-Process -FilePath $portableExe -ArgumentList "--smoke-test `"$reportPath`"" -Wait -PassThru
    if ($p.ExitCode -ne 0) {
      $body = if (Test-Path $reportPath) { Get-Content $reportPath -Raw } else { "No report generated" }
      throw "ChemDex.exe smoke test failed (exit $($p.ExitCode)): $body"
    }
    Write-Host (Get-Content $reportPath -Raw)
  } finally {
    Remove-Item Env:\CHEMDEX_PROFILE_DIR -ErrorAction SilentlyContinue
    if (Test-Path $tmpProf) { Remove-Item $tmpProf -Recurse -Force -ErrorAction SilentlyContinue }
  }

  Write-Host "==> Testing silent install -> launch -> uninstall of ChemDex-Setup-x64.exe..."
  $tmpInstall = Join-Path ([IO.Path]::GetTempPath()) ("chemdex-inst-" + [Guid]::NewGuid().ToString("N").Substring(0,8))
  $tmpProf2 = Join-Path ([IO.Path]::GetTempPath()) ("chemdex-inst-prof-" + [Guid]::NewGuid().ToString("N").Substring(0,8))
  $reportPath2 = Join-Path $workDir 'installed-smoke-report.json'
  try {
    $instProc = Start-Process -FilePath $setupExe -ArgumentList "--silent --dir `"$tmpInstall`" --no-shortcuts --no-registry" -Wait -PassThru
    if ($instProc.ExitCode -ne 0) { throw "Silent install failed with code $($instProc.ExitCode)" }
    $installedApp = Join-Path $tmpInstall 'ChemDex.exe'
    if (-not (Test-Path $installedApp)) { throw "Installed ChemDex.exe missing at $installedApp" }
    $env:CHEMDEX_PROFILE_DIR = $tmpProf2
    $runProc = Start-Process -FilePath $installedApp -ArgumentList "--smoke-test `"$reportPath2`"" -Wait -PassThru
    if ($runProc.ExitCode -ne 0) { throw "Installed ChemDex.exe smoke failed with code $($runProc.ExitCode)" }
    Write-Host "    Installed ChemDex.exe verified OK!"
    $uninstProc = Start-Process -FilePath $setupExe -ArgumentList "--uninstall --silent --dir `"$tmpInstall`"" -Wait -PassThru
    if ($uninstProc.ExitCode -ne 0) { throw "Silent uninstall failed with code $($uninstProc.ExitCode)" }
    Write-Host "    Silent install + launch + uninstall verified cleanly!"
  } finally {
    Remove-Item Env:\CHEMDEX_PROFILE_DIR -ErrorAction SilentlyContinue
    if (Test-Path $tmpInstall) { Remove-Item $tmpInstall -Recurse -Force -ErrorAction SilentlyContinue }
    if (Test-Path $tmpProf2) { Remove-Item $tmpProf2 -Recurse -Force -ErrorAction SilentlyContinue }
  }
}

$shaExe = (Get-FileHash $portableExe -Algorithm SHA256).Hash.ToLowerInvariant()
$shaSetup = (Get-FileHash $setupExe -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -Path (Join-Path $outDir 'SHA256SUMS.txt') -Value "$shaExe  ChemDex.exe`r`n$shaSetup  ChemDex-Setup-x64.exe" -Encoding ascii

Write-Host ("==> SUCCESS! Portable EXE: {0} ({1:N2} MB)" -f $portableExe, ((Get-Item $portableExe).Length / 1MB))
Write-Host ("==> SUCCESS! Setup EXE:    {0} ({1:N2} MB)" -f $setupExe, ((Get-Item $setupExe).Length / 1MB))
