# Script de configuration de l'environnement Android pour Windows
# Ce script configure temporairement le PATH pour cette session PowerShell

Write-Host "Configuration de l'environnement Android..." -ForegroundColor Cyan

# Chemins par défaut pour Android SDK
$sdkPath = "$env:LOCALAPPDATA\Android\Sdk"
$platformToolsPath = "$sdkPath\platform-tools"
$emulatorPath = "$sdkPath\emulator"

# Vérifier si le SDK existe
if (-not (Test-Path $sdkPath)) {
    Write-Host "❌ SDK Android non trouvé dans: $sdkPath" -ForegroundColor Red
    Write-Host "Veuillez installer Android Studio et configurer le SDK Android." -ForegroundColor Yellow
    Write-Host "Ou modifiez le chemin dans ce script si votre SDK est ailleurs." -ForegroundColor Yellow
    exit 1
}

# Ajouter au PATH pour cette session
if (Test-Path $platformToolsPath) {
    $env:Path += ";$platformToolsPath"
    Write-Host "✓ platform-tools ajouté au PATH" -ForegroundColor Green
} else {
    Write-Host "⚠ platform-tools non trouvé dans: $platformToolsPath" -ForegroundColor Yellow
}

if (Test-Path $emulatorPath) {
    $env:Path += ";$emulatorPath"
    Write-Host "✓ emulator ajouté au PATH" -ForegroundColor Green
} else {
    Write-Host "⚠ emulator non trouvé dans: $emulatorPath" -ForegroundColor Yellow
}

# Définir ANDROID_HOME
$env:ANDROID_HOME = $sdkPath
Write-Host "✓ ANDROID_HOME défini: $sdkPath" -ForegroundColor Green

# Vérifier ADB
try {
    $adbVersion = & adb version 2>&1
    Write-Host "✓ ADB fonctionne" -ForegroundColor Green
} catch {
    Write-Host "❌ ADB ne fonctionne pas. Vérifiez votre installation Android SDK." -ForegroundColor Red
}

# Lister les émulateurs disponibles
Write-Host "`nRecherche des émulateurs disponibles..." -ForegroundColor Cyan
try {
    $avds = & emulator -list-avds 2>&1
    if ($avds -and $avds.Count -gt 0) {
        Write-Host "✓ Émulateurs trouvés:" -ForegroundColor Green
        $avds | ForEach-Object { Write-Host "  - $_" -ForegroundColor White }
        Write-Host "`nPour lancer un émulateur, utilisez:" -ForegroundColor Cyan
        Write-Host "  emulator -avd $($avds[0])" -ForegroundColor Yellow
    } else {
        Write-Host "⚠ Aucun émulateur trouvé." -ForegroundColor Yellow
        Write-Host "Créez un émulateur via Android Studio > Device Manager" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠ Impossible de lister les émulateurs (emulator non trouvé)" -ForegroundColor Yellow
}

# Vérifier les appareils connectés
Write-Host "`nVérification des appareils connectés..." -ForegroundColor Cyan
try {
    $devices = & adb devices 2>&1
    Write-Host $devices
    if ($devices -match "device$") {
        Write-Host "✓ Appareil(s) connecté(s)" -ForegroundColor Green
    } else {
        Write-Host "⚠ Aucun appareil connecté" -ForegroundColor Yellow
        Write-Host "Lancez un émulateur ou connectez un appareil physique" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠ Impossible de vérifier les appareils" -ForegroundColor Yellow
}

Write-Host "`n✅ Configuration terminée pour cette session PowerShell" -ForegroundColor Green
Write-Host "Note: Ces changements sont temporaires. Pour les rendre permanents," -ForegroundColor Cyan
Write-Host "ajoutez ces chemins à votre variable d'environnement PATH dans Windows." -ForegroundColor Cyan
