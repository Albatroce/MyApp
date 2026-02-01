# Tests d'acceptation et de non-régression

Ce dossier contient les tests d'acceptation automatisés basés sur le backlog du projet.

## Structure

- `e01-creation-organisation.spec.ts` - Tests E01 : Création & organisation des contenus
- `e02-creation-edition-cartes.spec.ts` - Tests E02 : Création & édition des cartes
- `e03-session-revision.spec.ts` - Tests E03 : Session de révision
- `e04-scheduler-fsrs.spec.ts` - Tests E04 : Scheduler FSRS
- `e05-feedback-erreurs.spec.ts` - Tests E05 : Feedback & erreurs
- `e06-analytics-memoire.spec.ts` - Tests E06 : Analytics mémoire & performance
- `helpers/` - Helpers et mocks pour les tests

## Exécution des tests

### Tous les tests

```bash
npm run test:acceptance
```

### Tests avec interface UI

```bash
npm run test:acceptance:ui
```

### Tests en mode debug

```bash
npm run test:acceptance:debug
```

### Tests sur un navigateur spécifique

```bash
npx playwright test --project=chromium
```

### Tests unitaires + tests d'acceptation

```bash
npm run test:all
```

## Intégration dans la pipeline CI/CD

Les tests sont automatiquement exécutés :

- Avant chaque build Android (`prebuild:android`)
- Avant chaque build iOS (`prebuild:ios`)
- Dans la pipeline GitHub Actions (`.github/workflows/ci.yml`)

## Architecture des tests

Les tests utilisent un mock de base de données (`helpers/mock-database.ts`) pour tester la logique métier sans dépendre de `react-native-sqlite-storage` qui nécessite un environnement mobile natif.

Les tests couvrent :

- ✅ Création et gestion des decks
- ✅ Création et édition des cartes
- ✅ Sessions de révision
- ✅ Logique FSRS (scheduler)
- ✅ Feedback et gestion des erreurs
- ✅ Analytics et calculs de performance

## Notes

- Les tests sont exécutés en série (`fullyParallel: false`) pour éviter les conflits avec le mock DB partagé
- Pour les tests E2E complets sur mobile, considérer l'utilisation de Detox ou Maestro
- Les tests Playwright testent la logique métier, pas l'interface utilisateur mobile native
