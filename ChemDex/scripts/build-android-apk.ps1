param(
  [switch]$SkipWebBuild
)

$ErrorActionPreference = 'Stop'

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$distDir = Join-Path $root 'dist'
$androidDir = Join-Path $root 'android'
$appMain = Join-Path $androidDir 'app\src\main'
$buildDir = Join-Path $androidDir 'build'
$outDir = Join-Path $distDir 'android'

$toolsRoot = Join-Path $env:LOCALAPPDATA 'ChemDex-BuildTools'
$jdkDir = if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\javac.exe'))) { $env:JAVA_HOME } else { Join-Path $toolsRoot 'jdk-21' }
$sdkDir = if ($env:ANDROID_HOME -and (Test-Path (Join-Path $env:ANDROID_HOME 'platforms\android-35\android.jar'))) { $env:ANDROID_HOME } else { Join-Path $toolsRoot 'android-sdk' }

$javac = Join-Path $jdkDir 'bin\javac.exe'
$keytool = Join-Path $jdkDir 'bin\keytool.exe'
$androidJar = Join-Path $sdkDir 'platforms\android-35\android.jar'
$btDir = Join-Path $sdkDir 'build-tools\35.0.0'
$aapt2 = Join-Path $btDir 'aapt2.exe'
$d8 = Join-Path $btDir 'd8.bat'
$zipalign = Join-Path $btDir 'zipalign.exe'
$apksigner = Join-Path $btDir 'apksigner.bat'

foreach ($tool in @($javac, $keytool, $androidJar, $aapt2, $d8, $zipalign, $apksigner)) {
  if (-not (Test-Path $tool)) { throw "Missing Android build tool: $tool" }
}

$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkDir
$env:PATH = "$jdkDir\bin;$btDir;$env:PATH"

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

if (Test-Path $buildDir) { Remove-Item $buildDir -Recurse -Force }
$resFlat = Join-Path $buildDir 'res-flat'
$genDir = Join-Path $buildDir 'gen'
$classesDir = Join-Path $buildDir 'classes'
$dexDir = Join-Path $buildDir 'dex'
$assetsStage = Join-Path $buildDir 'assets-stage'
New-Item -ItemType Directory -Force -Path $resFlat, $genDir, $classesDir, $dexDir, $assetsStage, $outDir | Out-Null

Write-Host "==> Step 1/6: Compiling Android resources with aapt2..."
& $aapt2 compile --dir (Join-Path $appMain 'res') -o (Join-Path $resFlat 'res.zip')
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed." }

$baseApk = Join-Path $buildDir 'base.apk'
Write-Host "==> Step 2/6: Linking AndroidManifest.xml and resources with aapt2..."
& $aapt2 link `
  -o $baseApk `
  -I $androidJar `
  --manifest (Join-Path $appMain 'AndroidManifest.xml') `
  --java $genDir `
  --min-sdk-version 24 `
  --target-sdk-version 35 `
  --version-code 200 `
  --version-name "2.0.0" `
  (Join-Path $resFlat 'res.zip')
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed." }

Write-Host "==> Step 3/6: Compiling Java sources with JDK 21 (Java 11 bytecode for Android)..."
$javaFiles = @(Get-ChildItem -Path (Join-Path $appMain 'java'), $genDir -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
& $javac --release 11 -classpath $androidJar -d $classesDir @javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed." }

Write-Host "==> Step 4/6: Converting bytecode to Dalvik DEX with d8..."
$classFiles = @(Get-ChildItem -Path $classesDir -Recurse -Filter '*.class' | ForEach-Object { $_.FullName })
& $d8 --release --min-api 24 --lib $androidJar --output $dexDir @classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed." }

Write-Host "==> Step 5/6: Packaging classes.dex + complete offline ChemDex assets into APK..."
$unsignedApk = Join-Path $buildDir 'unsigned.apk'
Copy-Item -Path $baseApk -Destination $unsignedApk -Force

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$fs = [IO.File]::Open($unsignedApk, [IO.FileMode]::Open, [IO.FileAccess]::ReadWrite)
$arc = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Update, $false)
$packedCount = 0
$rawBytes = [int64]0
try {
  # Add classes.dex
  $dexEntry = $arc.CreateEntry('classes.dex', [System.IO.Compression.CompressionLevel]::Optimal)
  $dexIn = [IO.File]::OpenRead((Join-Path $dexDir 'classes.dex'))
  $dexOut = $dexEntry.Open()
  try { $dexIn.CopyTo($dexOut) } finally { $dexOut.Dispose(); $dexIn.Dispose() }

  # Add deduplicated offline ChemDex dist/ under assets/www/
  $storeExt = @('.png', '.jpg', '.jpeg', '.webp', '.woff2', '.mp3', '.glb')
  $allFiles = Get-ChildItem -Path $distDir -Recurse -File
  foreach ($f in $allFiles) {
    $rel = $f.FullName.Substring($distDir.Length + 1).Replace('\', '/')
    if ($rel.StartsWith('desktop/') -or $rel.StartsWith('android/') -or $rel -eq 'test-3d.html' -or $rel.EndsWith('.map') -or $rel.StartsWith('trung-tam/assets/library/')) {
      continue
    }
    $ext = $f.Extension.ToLowerInvariant()
    $lvl = if ($storeExt -contains $ext) { [System.IO.Compression.CompressionLevel]::NoCompression } else { [System.IO.Compression.CompressionLevel]::Optimal }
    $entry = $arc.CreateEntry("assets/www/$rel", $lvl)
    $inS = [IO.File]::OpenRead($f.FullName)
    $outS = $entry.Open()
    try { $inS.CopyTo($outS) } finally { $outS.Dispose(); $inS.Dispose() }
    $packedCount++
    $rawBytes += $f.Length
  }
} finally {
  $arc.Dispose()
  $fs.Dispose()
}
Write-Host ("    Embedded {0} offline web files ({1:N1} MB raw) into APK assets/www/" -f $packedCount, ($rawBytes / 1MB))

Write-Host "==> Step 6/6: Zipaligning and signing APK (v1 + v2 + v3 schemes)..."
$alignedApk = Join-Path $buildDir 'aligned.apk'
& $zipalign -f -p 4 $unsignedApk $alignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed." }

$keystore = Join-Path $androidDir 'chemdex-release.jks'
$storePass = 'ChemDexOffline2026!'
if (-not (Test-Path $keystore)) {
  Write-Host "    Generating release signing keystore at $keystore..."
  & $keytool -genkeypair -v -keystore $keystore -storetype PKCS12 -alias chemdex -keyalg RSA -keysize 2048 -validity 10000 -storepass $storePass -keypass $storePass -dname "CN=ChemDex, OU=Education, O=ChemDex, L=HoChiMinh, S=HCM, C=VN"
  if ($LASTEXITCODE -ne 0) { throw "keytool failed." }
}

$finalApk = Join-Path $outDir 'ChemDex-Offline.apk'
if (Test-Path $finalApk) { Remove-Item $finalApk -Force }
& $apksigner sign --ks $keystore --ks-key-alias chemdex --ks-pass "pass:$storePass" --key-pass "pass:$storePass" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out $finalApk $alignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed." }
Remove-Item (Join-Path $outDir '*.idsig') -Force -ErrorAction SilentlyContinue

Write-Host "==> Verifying APK signature and zipalign..."
& $apksigner verify --verbose --print-certs $finalApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed." }
& $zipalign -c -v 4 $finalApk | Select-Object -Last 5
if ($LASTEXITCODE -ne 0) { throw "zipalign verify failed." }

$shaApk = (Get-FileHash $finalApk -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -Path (Join-Path $outDir 'SHA256SUMS.txt') -Value "$shaApk  ChemDex-Offline.apk" -Encoding ascii

$apkMB = (Get-Item $finalApk).Length / 1MB
Write-Host ("==> SUCCESS! Verified Android APK: {0} ({1:N2} MB)" -f $finalApk, $apkMB)
