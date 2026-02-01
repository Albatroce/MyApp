# Script d'installation et configuration du projet
# Cet script configure tout pour commencer à développer

Write-Host "🚀 Configuration du projet MyApp..." -ForegroundColor Green
Write-Host ""

# Vérifier que npm est installé
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "❌ npm n'est pas installé. Veuillez installer Node.js d'abord." -ForegroundColor Red
    exit 1
}

Write-Host "✓ npm trouvé: $(npm --version)" -ForegroundColor Green

# Installer les dépendances
Write-Host ""
Write-Host "📦 Installation des dépendances..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Erreur lors de l'installation des dépendances" -ForegroundColor Red
    exit 1
}

# Initialiser Husky
Write-Host ""
Write-Host "🪝 Configuration de Husky (pre-commit hooks)..." -ForegroundColor Yellow
npx husky install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Husky configuré avec succès" -ForegroundColor Green
} else {
    Write-Host "⚠️  Attention: Husky peut déjà être configuré" -ForegroundColor Yellow
}

# Vérifier la qualité du code
Write-Host ""
Write-Host "🔍 Vérification de la qualité du code..." -ForegroundColor Yellow
npm run quality
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Tous les checks passent!" -ForegroundColor Green
} else {
    Write-Host "⚠️  Il y a des problèmes de qualité de code" -ForegroundColor Yellow
    Write-Host "Exécutez: npm run quality:fix" -ForegroundColor Cyan
}

# Lancer les tests
Write-Host ""
Write-Host "🧪 Exécution des tests..." -ForegroundColor Yellow
npm run test -- --passWithNoTests
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Tous les tests passent!" -ForegroundColor Green
} else {
    Write-Host "⚠️  Certains tests ont échoué" -ForegroundColor Yellow
}

# Résumé
Write-Host ""
Write-Host "================================" -ForegroundColor Green
Write-Host "✅ Configuration terminée!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""
Write-Host "Prochaines étapes:" -ForegroundColor Cyan
Write-Host "  1. Lire: DEVELOPER_QUICK_START.md" -ForegroundColor White
Write-Host "  2. Démarrer le dev: npm start" -ForegroundColor White
Write-Host "  3. Avant PR: npm run quality:fix && npm run test" -ForegroundColor White
Write-Host ""
Write-Host "Commandes utiles:" -ForegroundColor Cyan
Write-Host "  npm start              - Démarrer le métro" -ForegroundColor White
Write-Host "  npm run android        - Lancer sur Android" -ForegroundColor White
Write-Host "  npm run quality:fix    - Corriger le code" -ForegroundColor White
Write-Host "  npm run test:watch     - Tests en mode watch" -ForegroundColor White
Write-Host ""
