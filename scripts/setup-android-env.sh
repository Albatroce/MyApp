#!/bin/bash
# Script de configuration d'environnement Android pour macOS/Linux
# Utilisation: source setup-android-env.sh ou . setup-android-env.sh

echo "Configuration de l'environnement Android..."

# Déterminer le chemin du SDK Android
if [ -z "$ANDROID_HOME" ]; then
    # Chemin par défaut pour macOS
    if [ -d "$HOME/Library/Android/sdk" ]; then
        export ANDROID_HOME="$HOME/Library/Android/sdk"
    # Chemin par défaut pour Linux
    elif [ -d "$HOME/Android/Sdk" ]; then
        export ANDROID_HOME="$HOME/Android/Sdk"
    else
        echo "❌ SDK Android non trouvé"
        echo "Veuillez installer Android Studio ou définir ANDROID_HOME"
        return 1 2>/dev/null || exit 1
    fi
fi

# Ajouter au PATH
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"

echo "✓ ANDROID_HOME = $ANDROID_HOME"
echo "✓ PATH configuré pour emulator et platform-tools"

# Vérifier ADB
if command -v adb &> /dev/null; then
    echo "✓ ADB est disponible"
    adb --version | head -1
else
    echo "⚠️  ADB n'est pas disponible"
fi

# Lister les émulateurs disponibles
echo ""
echo "Émulateurs disponibles:"
if command -v emulator &> /dev/null; then
    emulator -list-avds
else
    echo "⚠️  emulator n'est pas disponible"
fi
