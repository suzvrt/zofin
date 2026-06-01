# Regenera android/, limpa Gradle, desinstala o app no dispositivo USB e reinstala (expo run:android).
# Uso: .\scripts\android-rebuild-install.ps1
# Requer: ANDROID_HOME, adb no PATH, celular com depuracao USB.

$ErrorActionPreference = 'Stop'

$PackageId = 'com.suzvrt.zofin'
$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $ProjectRoot

function Invoke-Step {
    param([string]$Label, [scriptblock]$Action)
    Write-Host ''
    Write-Host "==> $Label" -ForegroundColor Cyan
    & $Action
    if ($LASTEXITCODE -ne 0) {
        throw "Failed: $Label (exit $LASTEXITCODE)"
    }
}

try {
    Invoke-Step 'npx expo prebuild --clean --platform android' {
        npx expo prebuild --clean --platform android
    }

    $gradlew = Join-Path $ProjectRoot 'android\gradlew.bat'
    if (-not (Test-Path $gradlew)) {
        throw 'android\gradlew.bat not found (prebuild failed?)'
    }

    Invoke-Step 'gradlew clean' {
        Push-Location (Join-Path $ProjectRoot 'android')
        try {
            .\gradlew.bat clean
        } finally {
            Pop-Location
        }
    }

    Write-Host ''
    Write-Host "==> adb uninstall $PackageId (ok if app missing or no device)" -ForegroundColor Cyan
    & adb uninstall $PackageId 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host '    (not installed or adb: no device - continuing)' -ForegroundColor DarkYellow
    }

    Invoke-Step 'npx expo run:android' {
        npx expo run:android
    }

    Write-Host ''
    Write-Host 'Done.' -ForegroundColor Green
}
catch {
    Write-Host ''
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
