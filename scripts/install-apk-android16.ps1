# Script d'installation manuelle pour Android 16 (API 36)
# Contourne le bug "Can't find service: package"

param(
    [string]$Flavor = "dev",
    [string]$BuildType = "debug"
)

$apkPath = "android\app\build\outputs\apk\$Flavor\$BuildType\app-$Flavor-$BuildType.apk"

Write-Host "Verification de l'APK..." -ForegroundColor Cyan
if (-not (Test-Path $apkPath)) {
    Write-Host "APK non trouve: $apkPath" -ForegroundColor Red
    $flavorCap = $Flavor.Substring(0,1).ToUpper() + $Flavor.Substring(1)
    $buildTypeCap = $BuildType.Substring(0,1).ToUpper() + $BuildType.Substring(1)
    Write-Host "Construisez d'abord l'APK avec: cd android; .\gradlew.bat assemble${flavorCap}${buildTypeCap}" -ForegroundColor Yellow
    exit 1
}

Write-Host "APK trouve: $apkPath" -ForegroundColor Green

Write-Host ""
Write-Host "Verification de l'emulateur..." -ForegroundColor Cyan
$devices = adb devices | Select-String "device$"
if (-not $devices) {
    Write-Host "Aucun appareil connecte" -ForegroundColor Red
    Write-Host "Lancez d'abord un emulateur" -ForegroundColor Yellow
    exit 1
}

Write-Host "Emulateur connecte" -ForegroundColor Green

Write-Host ""
Write-Host "Installation de l'APK..." -ForegroundColor Cyan
Write-Host "Note: Android 16 a un bug avec le service package manager." -ForegroundColor Yellow
Write-Host "Si l'installation echoue, essayez les solutions suivantes:" -ForegroundColor Yellow
Write-Host "   1. Utilisez un emulateur avec Android 15 (API 35) ou inferieur" -ForegroundColor Yellow
Write-Host "   2. Reinitialisez l'emulateur (Wipe Data dans Android Studio)" -ForegroundColor Yellow
Write-Host "   3. Utilisez Android Studio pour installer l'APK (drag and drop)" -ForegroundColor Yellow
Write-Host ""

# Tentative d'installation avec differentes methodes
$methods = @(
    @{ name = "Methode 1: adb install -r -t -d"; cmd = "adb", "install", "-r", "-t", "-d", $apkPath },
    @{ name = "Methode 2: adb install -r"; cmd = "adb", "install", "-r", $apkPath },
    @{ name = "Methode 3: adb install -r -g"; cmd = "adb", "install", "-r", "-g", $apkPath }
)

foreach ($method in $methods) {
    Write-Host ""
    Write-Host "Tentative: $($method.name)" -ForegroundColor Cyan
    try {
        $result = & $method.cmd[0] $method.cmd[1..($method.cmd.Length-1)] 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Installation reussie!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Lancement de l'application..." -ForegroundColor Cyan
            $packageName = if ($Flavor -eq "dev") { "com.myapp.dev" } elseif ($Flavor -eq "staging") { "com.myapp.staging" } else { "com.myapp" }
            adb shell monkey -p $packageName -c android.intent.category.LAUNCHER 1
            exit 0
        } else {
            Write-Host "Echec: $result" -ForegroundColor Red
        }
    } catch {
        Write-Host "Erreur: $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Toutes les methodes d'installation ont echoue" -ForegroundColor Red
Write-Host ""
Write-Host "Solutions alternatives:" -ForegroundColor Yellow
Write-Host "   1. Creez un nouvel emulateur avec Android 15 (API 35) dans Android Studio" -ForegroundColor White
Write-Host "   2. Utilisez Android Studio > Device Manager > Wipe Data sur l'emulateur actuel" -ForegroundColor White
Write-Host "   3. Glissez-deposez l'APK directement dans l'emulateur depuis Android Studio" -ForegroundColor White
$resolvedPath = if (Test-Path $apkPath) { (Resolve-Path $apkPath).Path } else { $apkPath }
Write-Host ""
Write-Host "Chemin APK: $resolvedPath" -ForegroundColor Cyan
exit 1
