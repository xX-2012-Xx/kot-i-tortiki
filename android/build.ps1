param(
  [Parameter(Mandatory=$true)][string]$JdkHome,
  [Parameter(Mandatory=$true)][string]$AndroidSdk,
  [string]$VersionCode = "1",
  [string]$VersionName = "1.0.0"
)
$ErrorActionPreference = "Stop"
$origGame = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
# актуальные ассеты игры из dist/itch -> android/assets/www
$siteSrc = Join-Path $origGame "dist\itch"
$wwwOrig = Join-Path $origGame "android\assets\www"
if (!(Test-Path (Join-Path $siteSrc "index.html"))) { throw "Сначала соберите веб-сборку: node tools/build-platforms.mjs" }
if (Test-Path $wwwOrig) { Remove-Item $wwwOrig -Recurse -Force }
New-Item -ItemType Directory -Force $wwwOrig | Out-Null
Copy-Item (Join-Path $siteSrc "*") $wwwOrig -Recurse -Force
# aapt2/javac на Windows не любят путь с кириллицей — собираем в ASCII-временной папке
$workRoot = Join-Path $env:TEMP "kotitortiki-android-build"
if (Test-Path $workRoot) { Remove-Item $workRoot -Recurse -Force }
New-Item -ItemType Directory -Force $workRoot | Out-Null
Copy-Item (Join-Path $origGame "android") (Join-Path $workRoot "android") -Recurse -Force
$root = $workRoot
$androidDir = Join-Path $root "android"
$build = Join-Path $androidDir "build"
$dist = Join-Path $origGame "dist"
New-Item -ItemType Directory -Force $dist | Out-Null
$www = Join-Path $androidDir "assets\www"
$bt = Join-Path $AndroidSdk "build-tools\36.0.0"
$platform = Join-Path $AndroidSdk "platforms\android-36\android.jar"
$javac = Join-Path $JdkHome "bin\javac.exe"
$java = Join-Path $JdkHome "bin\java.exe"
$jar = Join-Path $JdkHome "bin\jar.exe"

if (Test-Path $build) { Remove-Item $build -Recurse -Force }
New-Item -ItemType Directory -Force $build, $dist | Out-Null
if (!(Test-Path $www)) { throw "Missing android/assets/www - run build-platforms.mjs and copy dist/itch there" }

# 1) resources
& "$bt\aapt2.exe" compile --dir (Join-Path $androidDir "res") -o (Join-Path $build "res.zip")
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

# 2) link resources + manifest + assets + generate R.java
& "$bt\aapt2.exe" link -o (Join-Path $build "base-unsigned.apk") -I $platform --manifest (Join-Path $androidDir "AndroidManifest.xml") -R (Join-Path $build "res.zip") --java (Join-Path $build "gen") --auto-add-overlay --version-code $VersionCode --version-name $VersionName
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

# 2b) assets: aapt2 на Windows пишет пути с обратными слэшами — добавляем через jar (forward slashes)
New-Item -ItemType Directory -Force (Join-Path $build "stage\assets") | Out-Null
Copy-Item (Join-Path $androidDir "assets\www") (Join-Path $build "stage\assets\www") -Recurse -Force

# 3) javac
New-Item -ItemType Directory -Force (Join-Path $build "classes"), (Join-Path $build "dex") | Out-Null
$javaFiles = @()
$javaFiles += Get-ChildItem (Join-Path $androidDir "src") -Recurse -Filter *.java | ForEach-Object { $_.FullName }
$javaFiles += Get-ChildItem (Join-Path $build "gen") -Recurse -Filter *.java | ForEach-Object { $_.FullName }
& $javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $platform -d (Join-Path $build "classes") @javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

# 4) d8
$classes = Get-ChildItem (Join-Path $build "classes") -Recurse -Filter *.class | ForEach-Object { $_.FullName }
& "$bt\d8.bat" --release --lib $platform --min-api 28 --output (Join-Path $build "dex") @classes
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

# 5) put classes.dex and assets (forward-slash paths) into APK
& $jar uf (Join-Path $build "base-unsigned.apk") -C (Join-Path $build "dex") classes.dex
if ($LASTEXITCODE -ne 0) { throw "jar update failed" }
& $jar uf (Join-Path $build "base-unsigned.apk") -C (Join-Path $build "stage") assets
if ($LASTEXITCODE -ne 0) { throw "jar assets update failed" }

# 6) zipalign
& "$bt\zipalign.exe" -f -p 4 (Join-Path $build "base-unsigned.apk") (Join-Path $build "aligned.apk")
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

# 7) sign
$ks = Join-Path $androidDir "keystore\kotitortiki-release.jks"
if (!(Test-Path $ks)) { throw "Keystore not found: $ks" }
$pass = $env:KOTITOR_RELEASE_PASS
if (!$pass) { throw "Set env KOTITOR_RELEASE_PASS to keystore password" }
& "$bt\apksigner.bat" sign --ks $ks --ks-key-alias kotitortiki --ks-pass "pass:$pass" --key-pass "pass:$pass" --out (Join-Path $dist "kot-i-tortiki-release.apk") (Join-Path $build "aligned.apk")
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

& "$bt\apksigner.bat" verify --verbose --print-certs (Join-Path $dist "kot-i-tortiki-release.apk")
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }
Write-Host "Built: $(Join-Path $dist 'kot-i-tortiki-release.apk')"
