#!/bin/bash
# Script de pré-build pour lancer les tests avant chaque build

echo "🔍 Exécution des tests d'acceptation et de non-régression..."

# Lancer les tests Jest
echo "📦 Tests unitaires (Jest)..."
npm run test || exit 1

# Lancer les tests Playwright
echo "🎭 Tests d'acceptation (Playwright)..."
npm run test:acceptance || exit 1

echo "✅ Tous les tests sont passés ! Le build peut continuer."
