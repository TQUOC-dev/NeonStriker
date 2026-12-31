$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $root "android-app"
$verFile = Join-Path $androidDir "version.properties"
$wwwVerFile = Join-Path $root "www\data\version.json"
$releasesDir = Join-Path $root "releases"

# 1. Tăng versionCode & patch versionName
$lines = Get-Content $verFile
$code = 1
$name = "1.0.0"
foreach ($line in $lines) {
    if ($line -match "^VERSION_CODE=(\d+)") { $code = [int]$Matches[1] + 1 }
    if ($line -match "^VERSION_NAME=(.+)") { $name = $Matches[1].Trim() }
}
$parts = $name.Split(".")
if ($parts.Count -eq 3) {
    $parts[2] = [string]([int]$parts[2] + 1)
    $newName = $parts -join "."
} else {
    $newName = "1.0.$code"
}

@(
    "VERSION_CODE=$code"
    "VERSION_NAME=$newName"
) | Set-Content -Path $verFile -Encoding UTF8

$verJson = Get-Content $wwwVerFile -Raw | ConvertFrom-Json
$verJson.versionCode = $code
$verJson.versionName = $newName
$verJson.otaVersion = $code
$verJson | ConvertTo-Json -Depth 4 | Set-Content -Path $wwwVerFile -Encoding UTF8

# 2. Đồng bộ assets & Build APK Release
& (Join-Path $PSScriptRoot "sync-assets.ps1")
Push-Location $androidDir
try {
    & ".\gradlew.bat" assembleRelease
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed" }
} finally {
    Pop-Location
}

New-Item -ItemType Directory -Force -Path $releasesDir | Out-Null
$apkSrc = Join-Path $androidDir "app\build\outputs\apk\release\app-release.apk"
$apkOut = Join-Path $releasesDir "NeonStriker-v$newName.apk"
Copy-Item -Force $apkSrc $apkOut

# 3. Git commit, tag & GitHub Release
Push-Location $root
try {
    git add .
    git commit -m "release: v$newName (build $code)"
    git push origin main
    $tag = "v$newName"
    git tag $tag
    git push origin $tag
    if (Get-Command gh -ErrorAction SilentlyContinue) {
        gh release create $tag $apkOut --title "Neon Striker $tag" --notes "Bản phát hành $tag (versionCode $code)"
    } else {
        Write-Warning "Chưa cài đặt GitHub CLI (gh). Vui lòng upload $apkOut lên Release $tag."
    }
} finally {
    Pop-Location
}
