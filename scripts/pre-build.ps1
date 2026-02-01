# Script PowerShell de pré-build pour lancer les tests avant chaque build

Write-Host "🔍 Exécution des tests d'acceptation et de non-régression..." -ForegroundColor Cyan

# Lancer les tests Jest
Write-Host "📦 Tests unitaires (Jest)..." -ForegroundColor Yellow
npm run test
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Les tests Jest ont échoué" -ForegroundColor Red
    exit 1
}

# Lancer les tests Playwright
Write-Host "🎭 Tests d'acceptation (Playwright)..." -ForegroundColor Yellow
npm run test:acceptance
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Les tests Playwright ont échoué" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Tous les tests sont passés ! Le build peut continuer." -ForegroundColor Green
