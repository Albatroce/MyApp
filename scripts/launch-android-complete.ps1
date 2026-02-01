# Script de lancement Android
# Usage: .\scripts\launch-android-complete.ps1

param(
    [string]$AVD = "Medium_Phone",
    [string]$Flavor = "dev",
    [switch]$SkipEmulator,
    [switch]$Help
)

if ($Help) {
    Write-Host "Script de lancement complet Android"
    Write-Host ""
    Write-Host "Usage: .\scripts\launch-android-complete.ps1 [Options]"
    Write-Host ""
    Write-Host "Options:"
    Write-Host "  -AVD <name>           Nom de l'AVD a lancer (defaut: Medium_Phone)"
    Write-Host "  -Flavor <flavor>      Flavor: dev, staging, prod (defaut: dev)"
    Write-Host "  -SkipEmulator        Ne pas lancer l'emulateur"
    Write-Host "  -Help                Affiche cette aide"
    exit 0
}

Write-Host ""
Write-Host "[ANDROID LAUNCH COMPLETE]" -ForegroundColor Cyan
Write-Host ""

# ETAPE 1: Configuration de l'environnement
Write-Host "[ETAPE 1: Configuration]" -ForegroundColor Yellow
$sdkPath = "$env:LOCALAPPDATA\Android\Sdk"

if (-not (Test-Path $sdkPath)) {
    Write-Host "ERREUR: SDK Android non trouve" -ForegroundColor Red
    exit 1
}

$env:ANDROID_HOME = $sdkPath
$platformToolsPath = "$sdkPath\platform-tools"
$emulatorPath = "$sdkPath\emulator"

if (Test-Path $platformToolsPath) {
    if ($env:PATH -notlike "*platform-tools*") {
        $env:PATH += ";$platformToolsPath"
    }
    Write-Host "OK - platform-tools configures" -ForegroundColor Green
}

if (Test-Path $emulatorPath) {
    if ($env:PATH -notlike "*emulator*") {
        $env:PATH += ";$emulatorPath"
    }
    Write-Host "OK - emulator configure" -ForegroundColor Green
}

# ETAPE 2: Verification d'ADB
Write-Host ""
Write-Host "[ETAPE 2: Verification ADB]" -ForegroundColor Yellow
try {
    $adbVersion = & adb version 2>&1 | Select-Object -First 1
    Write-Host "OK - ADB disponible" -ForegroundColor Green
} catch {
    Write-Host "ERREUR: ADB ne fonctionne pas" -ForegroundColor Red
    exit 1
}

# ETAPE 3: Emulateur
Write-Host ""
Write-Host "[ETAPE 3: Emulateur]" -ForegroundColor Yellow

if (-not $SkipEmulator) {
    Write-Host "Verification de l'emulateur..." -ForegroundColor Cyan
    
    # Tuer les anciens processus emulateur
    Get-Process | Where-Object {$_.ProcessName -like "*emulator*"} | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    
    # Redemarrer ADB
    adb kill-server | Out-Null
    adb start-server | Out-Null
    Start-Sleep -Seconds 3
    
    Write-Host "Lancement de l'emulateur: $AVD" -ForegroundColor Cyan
    Write-Host "Cela peut prendre 5-10 minutes..." -ForegroundColor Cyan
    
    # Lancer l'emulateur
    Start-Job { & emulator -avd $AVD } | Out-Null
    
    $maxAttempts = 125
    $attempts = 0
    
    while ($attempts -lt $maxAttempts) {
        Start-Sleep -Seconds 2
        $attempts++
        
        $devices = & adb devices 2>&1
        if ($devices -match "emulator.*device`$") {
            Write-Host "OK - Emulateur connecte!" -ForegroundColor Green
            break
        }
        
        if ($attempts % 30 -eq 0) {
            Write-Host "Attente... ($($attempts * 2)s / 250s)" -ForegroundColor Gray
        }
    }
    
    if ($attempts -ge $maxAttempts) {
        Write-Host "AVERTISSEMENT: L'emulateur n'a pas pu se connecter apres 4 minutes" -ForegroundColor Yellow
        Write-Host "Verifiez que Android Studio est a jour et que la virtualisation est activee" -ForegroundColor Yellow
    }
} else {
    Write-Host "Attente de l'emulateur (mode SkipEmulator)..." -ForegroundColor Cyan
    Start-Sleep -Seconds 10
}

# ETAPE 4: Verification des appareils
Write-Host ""
Write-Host "[ETAPE 4: Appareils]" -ForegroundColor Yellow
$devices = & adb devices
$devices | Select-String "emulator|device" | ForEach-Object {
    $line = $_ -replace '^\s+|\s+$'
    if ($line -match "device`$") {
        Write-Host "OK - $line" -ForegroundColor Green
    }
}

# ETAPE 5: Build
Write-Host ""
Write-Host "[ETAPE 5: Build et lancement]" -ForegroundColor Yellow
Write-Host "Flavor: $Flavor" -ForegroundColor Cyan

$npmCommand = switch ($Flavor) {
    "dev" { "android:dev" }
    "staging" { "android:staging" }
    "prod" { "android:prod" }
    default { "android" }
}

Write-Host "Lancement: npm run $npmCommand" -ForegroundColor Cyan
Write-Host ""

# Construire les arguments additionnels
$additionalArgs = @()

# Ajouter le suffix d'applicationId si flavor n'est pas prod
if ($Flavor -ne "prod") {
    $additionalArgs += "--appIdSuffix", $Flavor
}

# Lancer la commande npm avec les arguments
& npm run $npmCommand -- @additionalArgs

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "[SUCCESS! Application lancee]" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "ERREUR: Le build a echoue" -ForegroundColor Red
    exit $LASTEXITCODE
}
