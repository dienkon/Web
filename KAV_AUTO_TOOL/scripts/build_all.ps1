$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = "d:\VsCode\Web\MyWeb\KAV_AUTO_TOOL"
$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

# Clean up older versions & idsig files in dist/
Get-ChildItem -Path (Join-Path $dist "*") -Include "*v3.0*", "*v4.0*", "*v5.0*", "*v6.0*", "*v6.1*", "*v6.2*", "*v7.0*", "*v7.1*", "*v7.2*", "*v7.3*", "*v7.4*", "*v1.0*", "*.idsig" -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

# ===========================================================================
# 0. Generate 1000 Keys, License Guard, Static Key Manager & iOS Hub
# ===========================================================================
& node (Join-Path $root "scripts\generate_keys_and_manager.js")
& node (Join-Path $root "scripts\build_ios_hub.js")

# Ensure icons exist in kav-video-pro/icons
$vpIcons = Join-Path $root "kav-video-pro\icons"
New-Item -ItemType Directory -Force -Path $vpIcons | Out-Null
Copy-Item -Force (Join-Path $root "icons\icon16.png") (Join-Path $vpIcons "icon16.png")
Copy-Item -Force (Join-Path $root "icons\icon48.png") (Join-Path $vpIcons "icon48.png")
Copy-Item -Force (Join-Path $root "icons\icon128.png") (Join-Path $vpIcons "icon128.png")

function Pack-Zip($sourceRoot, $filesList, $outZipPath) {
  if (Test-Path $outZipPath) { Remove-Item -Force $outZipPath }
  $zs = [System.IO.File]::Open($outZipPath, [System.IO.FileMode]::Create)
  $arc = New-Object System.IO.Compression.ZipArchive($zs, [System.IO.Compression.ZipArchiveMode]::Create)
  foreach ($rel in $filesList) {
    $fp = Join-Path $sourceRoot ($rel -replace '/', '\')
    $ent = $arc.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
    $es = $ent.Open()
    $bytes = [System.IO.File]::ReadAllBytes($fp)
    $es.Write($bytes, 0, $bytes.Length)
    $es.Close()
  }
  $arc.Dispose()
  $zs.Close()
}

# ===========================================================================
# 1. Build PC Extension ZIPs (Main v7.5 + Standalone Video-Only v1.1)
# ===========================================================================
$mainZip = Join-Path $dist "KAV_Auto_Extension_PC_v7.5.zip"
Pack-Zip $root @(
  "manifest.json",
  "background.js",
  "popup.html",
  "popup.css",
  "popup.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "src/video_curriculum.js",
  "src/curriculum.js",
  "src/solver.js",
  "src/gemini_solver.js",
  "src/license_guard.js",
  "src/page_bridge.js",
  "src/content.js",
  "src/overlay.css"
) $mainZip
Write-Output "[OK] Built Main PC Extension ZIP: $mainZip"

$vpRoot = Join-Path $root "kav-video-pro"
$vpZip = Join-Path $dist "KAV_Video_Only_PC_v1.1.zip"
Pack-Zip $vpRoot @(
  "manifest.json",
  "background.js",
  "popup.html",
  "popup.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "src/license_guard.js",
  "src/video_curriculum.js",
  "src/video_bridge.js",
  "src/video_controller.js",
  "src/video_overlay.css"
) $vpZip
Write-Output "[OK] Built Standalone Video-Only PC Extension ZIP: $vpZip"

# ===========================================================================
# 2. Build Main Userscript (dist/kav_auto_study.user.js v7.5)
# ===========================================================================
$cssContent        = [System.IO.File]::ReadAllText((Join-Path $root "src\overlay.css"), [System.Text.Encoding]::UTF8)
$videoCurriculumJs = [System.IO.File]::ReadAllText((Join-Path $root "src\video_curriculum.js"), [System.Text.Encoding]::UTF8)
$curriculumJs      = [System.IO.File]::ReadAllText((Join-Path $root "src\curriculum.js"), [System.Text.Encoding]::UTF8)
$solverJs          = [System.IO.File]::ReadAllText((Join-Path $root "src\solver.js"), [System.Text.Encoding]::UTF8)
$geminiSolverJs    = [System.IO.File]::ReadAllText((Join-Path $root "src\gemini_solver.js"), [System.Text.Encoding]::UTF8)
$licenseGuardJs    = [System.IO.File]::ReadAllText((Join-Path $root "src\license_guard.js"), [System.Text.Encoding]::UTF8)
$bridgeJs          = [System.IO.File]::ReadAllText((Join-Path $root "src\page_bridge.js"), [System.Text.Encoding]::UTF8)
$contentJs         = [System.IO.File]::ReadAllText((Join-Path $root "src\content.js"), [System.Text.Encoding]::UTF8)
$cssJson = $cssContent | ConvertTo-Json -Compress
$header = @'
// ==UserScript==
// @name         KAV Pro v7.5 - Toán 12 100% (Tự Chia Màn Hình Đa Luồng • Key Tĩnh 0-Read)
// @namespace    https://vi.khanacademy.org/
// @version      7.5.0
// @description  Giải 100% 25/25 bài tập Toán 12 cục bộ (0 Gợi ý), tự chia màn hình 50/50 / 2×2 / 3×2 cho chế độ Song Song Đa Luồng (Video + Bài tập chạy đồng thời trên màn ảnh tính đủ 100%), tùy chỉnh kích thước popup mượt trên PC & Mobile, Key Tĩnh 0-Read gắn cứng 1 thiết bị từ DkTEST.
// @author       KAV Auto Tool
// @match        https://vi.khanacademy.org/*
// @match        https://www.khanacademy.org/*
// @match        https://*.khanacademy.org/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      generativelanguage.googleapis.com
// @connect      dk-test-v3.vercel.app
// ==/UserScript==

(function () {
  'use strict';
  function injectStyles() {
    if (document.getElementById('kav-userscript-style')) return;
    const target = document.head || document.documentElement;
    if (!target) {
      document.addEventListener('DOMContentLoaded', injectStyles, { once: true });
      return;
    }
    const style = document.createElement('style');
    style.id = 'kav-userscript-style';
'@
$userScript = $header + "`n    style.textContent = " + $cssJson + ";`n" + @'
    target.appendChild(style);
  }
  injectStyles();
'@ + "`n`n" + $videoCurriculumJs + "`n`n" + $curriculumJs + "`n`n" + $solverJs + "`n`n" + $geminiSolverJs + "`n`n" + $licenseGuardJs + "`n`n" + $bridgeJs + "`n`n" + $contentJs + "`n})();`n"
$userScriptPath = Join-Path $dist "kav_auto_study.user.js"
[System.IO.File]::WriteAllText($userScriptPath, $userScript, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "[OK] Built Main Userscript: $userScriptPath"

# ===========================================================================
# 3. Compile & Sign BOTH Native Android APKs (Main v6.1 + Video-Only v1.0)
# ===========================================================================
$tc = "C:\Users\Duong Thanh Dien\.gemini\antigravity\brain\3214e96e-cf8d-4f83-9299-8563921d905e\scratch\android-toolchain"
$jdkDir = Join-Path $tc "jdk17"
$sdkRoot = Join-Path $tc "sdk"
$btDir = Join-Path $sdkRoot "build-tools\34.0.0"
$androidJar = Join-Path $sdkRoot "platforms\android-34\android.jar"
$keystorePath = Join-Path $tc "kav_release.jks"

$env:JAVA_HOME = $jdkDir
$env:PATH = "$jdkDir\bin;$btDir;$env:PATH"

function Build-SignedApk($appDir, $workName, $outApkPath) {
  $buildDir = Join-Path $tc $workName
  if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
  New-Item -ItemType Directory -Force -Path $buildDir | Out-Null

  $mipmapDir = Join-Path $appDir "res\mipmap-xxhdpi"
  New-Item -ItemType Directory -Force -Path $mipmapDir | Out-Null
  Copy-Item -Force (Join-Path $root "icons\icon128.png") (Join-Path $mipmapDir "ic_launcher.png")

  $compiledResZip = Join-Path $buildDir "compiled_res.zip"
  & "$btDir\aapt2.exe" compile --dir (Join-Path $appDir "res") -o $compiledResZip

  $genJavaDir = Join-Path $buildDir "gen"
  New-Item -ItemType Directory -Force -Path $genJavaDir | Out-Null
  $unsignedUnalignedApk = Join-Path $buildDir "unsigned_unaligned.apk"

  & "$btDir\aapt2.exe" link `
    -I $androidJar `
    --manifest (Join-Path $appDir "AndroidManifest.xml") `
    -A (Join-Path $appDir "assets") `
    --java $genJavaDir `
    -o $unsignedUnalignedApk `
    $compiledResZip

  $classesDir = Join-Path $buildDir "classes"
  New-Item -ItemType Directory -Force -Path $classesDir | Out-Null
  $javaSources = Get-ChildItem -Path $genJavaDir, (Join-Path $appDir "java") -Recurse -Filter "*.java" | ForEach-Object { $_.FullName }

  & "$jdkDir\bin\javac.exe" -encoding UTF-8 --release 11 -classpath $androidJar -d $classesDir $javaSources

  $dexDir = Join-Path $buildDir "dex"
  New-Item -ItemType Directory -Force -Path $dexDir | Out-Null
  $classFiles = Get-ChildItem -Path $classesDir -Recurse -Filter "*.class" | ForEach-Object { $_.FullName }

  & "$btDir\d8.bat" --min-api 24 --lib $androidJar --output $dexDir $classFiles

  $apkArchive = [System.IO.Compression.ZipFile]::Open($unsignedUnalignedApk, [System.IO.Compression.ZipArchiveMode]::Update)
  $dexEntry = $apkArchive.CreateEntry("classes.dex", [System.IO.Compression.CompressionLevel]::Optimal)
  $dexStream = $dexEntry.Open()
  $dexBytes = [System.IO.File]::ReadAllBytes((Join-Path $dexDir "classes.dex"))
  $dexStream.Write($dexBytes, 0, $dexBytes.Length)
  $dexStream.Close()
  $apkArchive.Dispose()

  $alignedApk = Join-Path $buildDir "aligned.apk"
  & "$btDir\zipalign.exe" -f -p 4 $unsignedUnalignedApk $alignedApk

  if (Test-Path $outApkPath) { Remove-Item -Force $outApkPath }
  & "$btDir\apksigner.bat" sign `
    --ks $keystorePath `
    --ks-key-alias kavkey `
    --ks-pass pass:kav123456 `
    --key-pass pass:kav123456 `
    --out $outApkPath `
    $alignedApk

  $idsig = "$outApkPath.idsig"
  if (Test-Path $idsig) { Remove-Item -Force $idsig }
  & "$btDir\apksigner.bat" verify --verbose $outApkPath | Select-Object -First 6
  Write-Output "[OK] Built & Signed APK: $outApkPath"
}

# Copy fresh assets for Main APK
$mainAppDir = Join-Path $root "android-app"
$mainAssets = Join-Path $mainAppDir "assets"
New-Item -ItemType Directory -Force -Path $mainAssets | Out-Null
Copy-Item -Force (Join-Path $root "src\overlay.css") (Join-Path $mainAssets "overlay.css")
Copy-Item -Force (Join-Path $root "src\video_curriculum.js") (Join-Path $mainAssets "video_curriculum.js")
Copy-Item -Force (Join-Path $root "src\curriculum.js") (Join-Path $mainAssets "curriculum.js")
Copy-Item -Force (Join-Path $root "src\solver.js") (Join-Path $mainAssets "solver.js")
Copy-Item -Force (Join-Path $root "src\gemini_solver.js") (Join-Path $mainAssets "gemini_solver.js")
Copy-Item -Force (Join-Path $root "src\license_guard.js") (Join-Path $mainAssets "license_guard.js")
Copy-Item -Force (Join-Path $root "src\page_bridge.js") (Join-Path $mainAssets "page_bridge.js")
Copy-Item -Force (Join-Path $root "src\content.js") (Join-Path $mainAssets "content.js")

Build-SignedApk $mainAppDir "apk-build-main" (Join-Path $dist "KAV_Auto_Toan12_v7.5.apk")
Build-SignedApk (Join-Path $vpRoot "android-app") "apk-build-vidpro" (Join-Path $dist "KAV_Video_Only_Android_v1.1.apk")

Write-Output "`n=== ALL DIST PACKAGES ==="
Get-ChildItem $dist | Select-Object Name, Length
