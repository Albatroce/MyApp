# Guide de Contribution - MyApp

Merci de votre intérêt pour contribuer à MyApp ! Ce guide vous aidera à bien démarrer.

## 📋 Table des Matières

- [Prérequis](#prérequis)
- [Installation](#installation)
- [Standards de Code](#standards-de-code)
- [Workflow de Développement](#workflow-de-développement)
- [Tests](#tests)
- [Pull Requests](#pull-requests)

---

## Prérequis

- **Node.js:** >= 20.0.0
- **npm:** >= 10.0.0
- **React Native CLI**
- **Android Studio** (pour Android)
- **Xcode** (pour iOS, macOS uniquement)

## Installation

### 1. Cloner le Projet

```bash
git clone <repository-url>
cd MyApp
```

### 2. Installer les Dépendances

```bash
npm install
```

### 3. Configurer l'Environnement

```bash
# Copier le template d'environnement
cp .env.example .env

# Éditer .env avec vos valeurs locales
# Voir SECURITY_SETUP.md pour plus de détails
```

### 4. Vérifier l'Installation

```bash
# Vérifier la qualité du code
npm run quality

# Lancer les tests
npm test
```

### 5. Lancer l'Application

```bash
# Android
npm run android

# iOS
npm run ios
```

---

## Standards de Code

Nous suivons des standards de code stricts pour maintenir la qualité du projet.

### Documents de Référence

- **[CODING_STANDARDS.md](docs/CODING_STANDARDS.md)** - Standards détaillés de code
- **[CODE_QUALITY_PLAN.md](CODE_QUALITY_PLAN.md)** - Plan d'amélioration de la qualité

### Règles Essentielles

#### ✅ À FAIRE

- Utiliser TypeScript strict
- Écrire des tests pour le nouveau code
- Suivre les conventions de nommage
- Utiliser le logger au lieu de console.log
- Documenter les fonctions complexes
- Garder les fonctions < 150 lignes
- Limiter la complexité cyclomatique < 12

#### ❌ NE PAS FAIRE

- `@ts-ignore` ou `@ts-nocheck` (sauf cas exceptionnel documenté)
- `console.log` (utiliser `logger`)
- `any` sans justification
- Commiter du code commenté
- Ignorer les warnings ESLint
- Bypass les pre-commit hooks

### Outils Automatiques

Le projet utilise plusieurs outils pour garantir la qualité :

#### Pre-commit Hooks (Husky)

Avant chaque commit, les hooks exécutent automatiquement :

- ESLint avec auto-fix
- Prettier formatting
- Type checking

```bash
# Les hooks s'exécutent automatiquement
git commit -m "message"

# ⚠️ Bypass (URGENCE UNIQUEMENT)
git commit --no-verify -m "message"
```

#### Scripts de Vérification

```bash
# Vérifier la qualité globale
npm run quality

# Vérification stricte (0 warnings)
npm run quality:strict

# Détecter les problèmes de qualité
npm run check-quality

# Vérifier les @ts-ignore
npm run check-ts-ignore

# Lister les TODOs
npm run check-todos

# Auto-fix ESLint
npm run lint:fix
```

---

## Workflow de Développement

### 1. Créer une Branche

```bash
# Format: <type>/<description>
git checkout -b feat/add-dark-mode
git checkout -b fix/streak-calculation
git checkout -b refactor/split-settings-screen
```

Types de branches :

- `feat/` - Nouvelle fonctionnalité
- `fix/` - Correction de bug
- `refactor/` - Refactoring
- `test/` - Ajout de tests
- `docs/` - Documentation

### 2. Développer

```bash
# Faire vos modifications
# Les pre-commit hooks vérifieront automatiquement votre code
```

### 3. Vérifier la Qualité

```bash
# Avant de commit, vérifier manuellement
npm run quality:strict
npm run test
```

### 4. Commiter

```bash
# Format: <type>: <description>
git add .
git commit -m "feat: add dark mode toggle to settings"

# Les hooks Husky s'exécutent automatiquement
# Si échec, corriger et recommiter
```

### 5. Pousser

```bash
git push origin feat/add-dark-mode
```

### 6. Créer une Pull Request

Voir section [Pull Requests](#pull-requests) ci-dessous.

---

## Tests

### Exécuter les Tests

```bash
# Tous les tests
npm test

# Avec couverture
npm run test:coverage

# Watch mode (développement)
npm test -- --watch
```

### Écrire des Tests

#### Localisation

Placer les tests à côté du fichier source :

```
src/
  utils/
    scheduler.ts
    scheduler.test.ts
```

#### Structure

```typescript
import { calculateNextReview } from './scheduler';

describe('Scheduler', () => {
  describe('calculateNextReview', () => {
    it('should calculate next review for new card', () => {
      const result = calculateNextReview({
        interval: 0,
        repetitions: 0,
        easeFactor: 2.5,
      });

      expect(result.interval).toBe(1);
      expect(result.nextReview).toBeDefined();
    });

    it('should handle edge case with zero ease factor', () => {
      // Test edge case
    });
  });
});
```

#### Couverture Requise

- **Minimum global:** 70%
- **Services critiques:** 80%+
- **Utils:** 100%

---

## Pull Requests

### Avant de Créer une PR

Checklist :

- [ ] Code respecte les standards (voir CODING_STANDARDS.md)
- [ ] Tests ajoutés pour le nouveau code
- [ ] Tous les tests passent (`npm test`)
- [ ] Qualité stricte OK (`npm run quality:strict`)
- [ ] Pas de console.log
- [ ] Pas de @ts-ignore non documenté
- [ ] Documentation mise à jour si nécessaire
- [ ] Commits atomiques avec messages clairs

### Créer la PR

1. **Titre clair**

   ```
   feat: Add dark mode toggle to settings
   fix: Correct streak calculation for DST
   refactor: Split SettingsScreen into components
   ```

2. **Description complète**

   ```markdown
   ## Description

   Implémente un toggle dark mode dans les paramètres de l'application.

   ## Changements

   - Ajout du ThemeContext
   - Toggle dans SettingsScreen
   - Styles adaptés pour les deux thèmes

   ## Screenshots

   [Joindre des captures d'écran si UI]

   ## Tests

   - [x] Tests unitaires ajoutés
   - [x] Tests manuels sur iOS/Android
   - [x] Couverture > 70%

   ## Checklist

   - [x] Code respecte CODING_STANDARDS.md
   - [x] Tous les tests passent
   - [x] Documentation mise à jour
   ```

3. **Demander une Review**
   - Assigner au moins 1 reviewer
   - Répondre aux commentaires rapidement
   - Appliquer les suggestions constructives

### Processus de Review

#### Pour les Reviewers

Vérifier :

- [ ] Code suit les standards du projet
- [ ] Logique métier correcte
- [ ] Tests appropriés et passants
- [ ] Pas de régression
- [ ] Documentation claire
- [ ] Performance acceptable

Commenter de manière constructive :

```markdown
✅ BON
"Bonne approche avec useMemo ici. Suggestion : on pourrait aussi extraire
cette logique dans un hook personnalisé pour la réutilisabilité."

❌ MAUVAIS
"C'est nul, à refaire."
```

#### Pour l'Auteur

- Répondre à tous les commentaires
- Ne pas prendre les critiques personnellement
- Expliquer les choix techniques si nécessaire
- Appliquer les suggestions ou justifier les refus

### Merge

Une PR peut être mergée quand :

- ✅ Au moins 1 approbation
- ✅ Tous les checks CI/CD passent
- ✅ Tous les commentaires resolus
- ✅ Branche à jour avec main

---

## CI/CD

### Checks Automatiques

Chaque PR déclenche automatiquement :

1. **Quality Check**

   - ESLint (0 warnings)
   - Prettier
   - TypeScript strict

2. **Tests**

   - Jest avec couverture
   - Threshold 70%

3. **Security**

   - npm audit
   - Détection de secrets

4. **Build**
   - Android APK debug

### Échec des Checks

Si les checks échouent :

1. Consulter les logs CI/CD
2. Reproduire localement : `npm run quality:strict && npm test`
3. Corriger les problèmes
4. Push les corrections

---

## Logging

### Utiliser le Logger

```typescript
import { logger } from '@/utils/logger';

// ❌ INTERDIT
console.log('User data:', data);

// ✅ BON
logger.info('User logged in', { userId: user.id });
logger.debug('Fetching data', { params });
logger.error('Failed to save', error);
```

### Niveaux de Log

- `debug` - Développement uniquement
- `info` - Événements importants
- `warn` - Avertissements
- `error` - Erreurs

---

## Structure du Projet

```
MyApp/
├── src/
│   ├── screens/          # Écrans de l'application
│   ├── services/         # Logique métier
│   ├── types/            # Types TypeScript
│   ├── utils/            # Fonctions utilitaires
│   └── config/           # Configuration
├── docs/                 # Documentation
├── scripts/              # Scripts de build et qualité
├── __tests__/            # Tests (si non colocalisés)
├── .husky/               # Git hooks
└── android/ios/          # Configurations natives
```

---

## Ressources

### Documentation Interne

- [CODING_STANDARDS.md](docs/CODING_STANDARDS.md) - Standards de code
- [CODE_QUALITY_PLAN.md](CODE_QUALITY_PLAN.md) - Plan qualité
- [SECURITY_SETUP.md](SECURITY_SETUP.md) - Configuration sécurité

### Documentation Externe

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)

---

## Besoin d'Aide ?

- **Questions sur le code :** Ouvrir une issue avec le label `question`
- **Bugs :** Ouvrir une issue avec le label `bug`
- **Propositions :** Ouvrir une issue avec le label `enhancement`

---

## Checklist de Premier Commit

Pour votre première contribution :

- [ ] J'ai lu CODING_STANDARDS.md
- [ ] J'ai configuré mon environnement local
- [ ] Les tests passent localement
- [ ] J'ai testé les pre-commit hooks
- [ ] Je comprends le workflow Git
- [ ] Je sais comment créer une PR

---

**Merci de contribuer à MyApp !** 🎉

Votre temps et vos efforts pour maintenir un code de qualité sont grandement appréciés.
