#!/bin/bash

# Script d'installation et configuration du projet
# Cet script configure tout pour commencer à développer

echo "🚀 Configuration du projet MyApp..."
echo ""

# Vérifier que npm est installé
if ! command -v npm &> /dev/null; then
    echo "❌ npm n'est pas installé. Veuillez installer Node.js d'abord."
    exit 1
fi

echo "✓ npm trouvé: $(npm --version)"

# Installer les dépendances
echo ""
echo "📦 Installation des dépendances..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors de l'installation des dépendances"
    exit 1
fi

# Initialiser Husky
echo ""
echo "🪝 Configuration de Husky (pre-commit hooks)..."
npx husky install
if [ $? -eq 0 ]; then
    echo "✓ Husky configuré avec succès"
else
    echo "⚠️  Attention: Husky peut déjà être configuré"
fi

# Vérifier la qualité du code
echo ""
echo "🔍 Vérification de la qualité du code..."
npm run quality
if [ $? -eq 0 ]; then
    echo "✓ Tous les checks passent!"
else
    echo "⚠️  Il y a des problèmes de qualité de code"
    echo "Exécutez: npm run quality:fix"
fi

# Lancer les tests
echo ""
echo "🧪 Exécution des tests..."
npm run test -- --passWithNoTests
if [ $? -eq 0 ]; then
    echo "✓ Tous les tests passent!"
else
    echo "⚠️  Certains tests ont échoué"
fi

# Résumé
echo ""
echo "================================"
echo "✅ Configuration terminée!"
echo "================================"
echo ""
echo "Prochaines étapes:"
echo "  1. Lire: DEVELOPER_QUICK_START.md"
echo "  2. Démarrer le dev: npm start"
echo "  3. Avant PR: npm run quality:fix && npm run test"
echo ""
echo "Commandes utiles:"
echo "  npm start              - Démarrer le métro"
echo "  npm run ios            - Lancer sur iOS"
echo "  npm run quality:fix    - Corriger le code"
echo "  npm run test:watch     - Tests en mode watch"
echo ""
