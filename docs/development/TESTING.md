# 🧪 Guide des Tests - MyApp

Ce document définit les bonnes pratiques de tests pour le projet MyApp et explique comment utiliser les garde-fous mis en place.

---

## 📋 Table des Matières

- [Principes Fondamentaux](#principes-fondamentaux)
- [Structure des Tests](#structure-des-tests)
- [Types de Tests](#types-de-tests)
- [Patterns Recommandés](#patterns-recommandés)
- [Anti-Patterns à Éviter](#anti-patterns-à-éviter)
- [Outils et Scripts](#outils-et-scripts)
- [Garde-fous Automatiques](#garde-fous-automatiques)
- [Coverage Requirements](#coverage-requirements)
- [CI/CD Integration](#cicd-integration)

---

## Principes Fondamentaux

### Les 3 Règles d'Or

1. **Chaque test doit avoir au moins une assertion**
2. **Tester le comportement, pas l'implémentation**
3. **Un test = une fonctionnalité = un cas**

### Le Pattern AAA

Chaque test doit suivre le pattern **Arrange-Act-Assert** :

```typescript
it('should calculate total with discount', () => {
  // ARRANGE - Préparer les données
  const items = [{ price: 100 }, { price: 50 }];
  const discountRate = 0.1;

  // ACT - Exécuter le code testé
  const total = calculateTotal(items, discountRate);

  // ASSERT - Vérifier le résultat
  expect(total).toBe(135); // 150 - 10% = 135
});
```

### Nommage des Tests

```typescript
// ✅ BON - Décrit le comportement attendu
it('should return empty array when no cards match criteria', () => {});
it('should throw ValidationError when email is invalid', () => {});
it('should increment streak when user reviews cards daily', () => {});

// ❌ MAUVAIS - Trop vague ou technique
it('should work', () => {});
it('test function', () => {});
it('handles error', () => {});
```

---

## Structure des Tests

### Organisation des Fichiers

```
MyApp/
├── __tests__/
│   ├── examples/                    # Exemples de tests (référence)
│   │   └── test-patterns.example.ts
│   ├── integration.test.tsx         # Tests d'intégration
│   ├── streakLevels.test.ts        # Tests unitaires
│   └── ...
├── src/
│   ├── services/
│   │   ├── learningService.ts
│   │   └── learningService.test.ts  # Tests à côté du code
│   └── utils/
│       ├── scheduler.ts
│       └── scheduler.test.ts
```

### Structure d'un Fichier de Test

```typescript
/**
 * @file Tests for LearningService
 * @description Unit tests for deck and card management
 */

import { learningService } from '../learningService';
import { createTestCard, createTestDeck } from './helpers/testBuilders';

// Mocks
jest.mock('../database');

describe('LearningService', () => {
  // Setup/Teardown
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup if needed
  });

  // Group related tests
  describe('createDeck', () => {
    it('should create deck with valid data', async () => {
      // Test implementation
    });

    it('should throw error when name is empty', async () => {
      // Test implementation
    });
  });

  describe('getCardsDueForReview', () => {
    it('should return cards due today', async () => {
      // Test implementation
    });

    it('should return empty array when no cards due', async () => {
      // Test implementation
    });
  });
});
```

---

## Types de Tests

### 1. Tests Unitaires (80% des tests)

Testent une seule fonction ou méthode en isolation.

```typescript
describe('calculateNextReview', () => {
  it('should set next review to tomorrow for new card', () => {
    const card = createTestCard({ repetitions: 0 });
    const result = calculateNextReview(card, 'good');

    expect(result.interval).toBe(1);
    expect(result.repetitions).toBe(1);
  });
});
```

### 2. Tests d'Intégration (15% des tests)

Testent plusieurs modules ensemble.

```typescript
describe('Card Review Flow', () => {
  it('should update card and deck stats after review', async () => {
    // Create deck and card
    const deck = await learningService.createDeck('Test Deck');
    const card = await learningService.createCard(deck.id, 'Q?', 'A');

    // Review card
    await learningService.reviewCard(card.id, 'good');

    // Verify both card and deck are updated
    const updatedCard = await learningService.getCard(card.id);
    const updatedDeck = await learningService.getDeck(deck.id);

    expect(updatedCard.repetitions).toBe(1);
    expect(updatedDeck.totalReviews).toBe(1);
  });
});
```

### 3. Tests de Composants (5% des tests)

Testent les composants React Native.

```typescript
import { render, fireEvent } from '@testing-library/react-native';

describe('DeckCard Component', () => {
  it('should display deck name and card count', () => {
    const deck = { name: 'JavaScript', cardCount: 50 };
    const { getByText } = render(<DeckCard deck={deck} />);

    expect(getByText('JavaScript')).toBeTruthy();
    expect(getByText('50 cards')).toBeTruthy();
  });

  it('should call onPress when tapped', () => {
    const mockOnPress = jest.fn();
    const { getByTestId } = render(<DeckCard deck={testDeck} onPress={mockOnPress} />);

    fireEvent.press(getByTestId('deck-card'));

    expect(mockOnPress).toHaveBeenCalledWith(testDeck.id);
  });
});
```

---

## Patterns Recommandés

### 1. Test Data Builders

```typescript
// __tests__/helpers/testBuilders.ts

export const createTestCard = (overrides: Partial<Card> = {}): Card => ({
  id: `card-${Date.now()}`,
  question: 'Default question?',
  answer: 'Default answer',
  deckId: 'test-deck-id',
  difficulty: 0.3,
  interval: 1,
  repetitions: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date(),
  createdAt: new Date(),
  ...overrides,
});

export const createTestDeck = (overrides: Partial<Deck> = {}): Deck => ({
  id: `deck-${Date.now()}`,
  name: 'Test Deck',
  description: '',
  cardCount: 0,
  createdAt: new Date(),
  ...overrides,
});

// Usage
const card = createTestCard({ difficulty: 0.8 });
const deck = createTestDeck({ name: 'Advanced JS' });
```

### 2. Parameterized Tests

```typescript
describe('isValidEmail', () => {
  const validCases = ['test@example.com', 'user.name@domain.org', 'user+tag@example.co.uk'];

  const invalidCases = ['invalid', '@no-local.com', 'no@tld', ''];

  test.each(validCases)('should accept valid email: %s', email => {
    expect(isValidEmail(email)).toBe(true);
  });

  test.each(invalidCases)('should reject invalid email: %s', email => {
    expect(isValidEmail(email)).toBe(false);
  });
});
```

### 3. Async Testing

```typescript
describe('AsyncService', () => {
  // ✅ Using async/await
  it('should fetch data successfully', async () => {
    const result = await fetchData();
    expect(result).toHaveLength(3);
  });

  // ✅ Testing rejected promises
  it('should handle errors', async () => {
    await expect(fetchInvalidData()).rejects.toThrow('Not found');
  });

  // ✅ Using fake timers
  it('should timeout after 5 seconds', async () => {
    jest.useFakeTimers();

    const promise = fetchWithTimeout(5000);
    jest.advanceTimersByTime(5000);

    await expect(promise).rejects.toThrow('Timeout');

    jest.useRealTimers();
  });
});
```

### 4. Mock Best Practices

```typescript
// ✅ BON - Mock au niveau du module
jest.mock('../services/database');

// ✅ BON - Mock spécifique par test
it('should handle database error', async () => {
  jest.spyOn(database, 'query').mockRejectedValueOnce(new Error('DB Error'));

  await expect(service.getData()).rejects.toThrow('DB Error');
});

// ✅ BON - Vérifier les appels mock
it('should call API with correct params', async () => {
  const mockFetch = jest.spyOn(api, 'fetch');

  await service.getUser('123');

  expect(mockFetch).toHaveBeenCalledWith('/users/123');
  expect(mockFetch).toHaveBeenCalledTimes(1);
});
```

---

## Anti-Patterns à Éviter

### ❌ Tests Vides

```typescript
// ❌ INTERDIT - Détecté par check-test-quality
it('should work', () => {});

it('should handle error', () => {
  // TODO: implement
});
```

### ❌ Assertions Triviales

```typescript
// ❌ INTERDIT - Détecté par check-test-quality
it('should be true', () => {
  expect(true).toBe(true);
});

it('should exist', () => {
  const result = something();
  expect(result).toBeDefined(); // Trop vague!
});
```

### ❌ Tester l'Implémentation

```typescript
// ❌ MAUVAIS - Teste l'implémentation
it('should call private method', () => {
  const spy = jest.spyOn(service, '_privateMethod');
  service.publicMethod();
  expect(spy).toHaveBeenCalled();
});

// ✅ BON - Teste le comportement
it('should return processed result', () => {
  const result = service.publicMethod();
  expect(result).toEqual(expectedOutput);
});
```

### ❌ Tests Trop Longs

```typescript
// ❌ MAUVAIS - Trop d'assertions, difficile à maintenir
it('should handle everything', () => {
  expect(user.name).toBe('John');
  expect(user.email).toBe('john@example.com');
  expect(user.age).toBe(30);
  expect(user.address.city).toBe('Paris');
  expect(user.roles).toContain('admin');
  // ... 20 assertions de plus
});

// ✅ BON - Diviser en tests spécifiques
it('should set correct user name', () => {
  expect(user.name).toBe('John');
});

it('should set correct user email', () => {
  expect(user.email).toBe('john@example.com');
});
```

### ❌ Dépendances Entre Tests

```typescript
// ❌ MAUVAIS - Le test 2 dépend du test 1
let createdId: string;

it('should create item', async () => {
  const item = await service.create({ name: 'test' });
  createdId = item.id; // État partagé!
});

it('should get item', async () => {
  const item = await service.get(createdId); // Dépend du test précédent!
  expect(item.name).toBe('test');
});

// ✅ BON - Tests indépendants
it('should create and retrieve item', async () => {
  const created = await service.create({ name: 'test' });
  const retrieved = await service.get(created.id);
  expect(retrieved.name).toBe('test');
});
```

---

## Outils et Scripts

### Scripts Disponibles

```bash
# Lancer tous les tests
npm test

# Lancer les tests en mode watch (développement)
npm run test:watch

# Lancer les tests avec coverage
npm run test:coverage

# Vérifier les thresholds de coverage
npm run test:coverage:threshold

# Vérifier la qualité des tests (pas de tests vides)
npm run check-test-quality

# Tests pour CI (silencieux, rapide)
npm run test:ci
```

### Utilisation Quotidienne

```bash
# Pendant le développement
npm run test:watch

# Avant de commit
npm run test:coverage

# Vérification complète
npm run check-test-quality && npm run test:coverage:threshold
```

---

## Garde-fous Automatiques

### 1. Script check-test-quality.js

Détecte automatiquement :

- ❌ Tests vides (sans assertions)
- ❌ Assertions triviales (`expect(true).toBe(true)`)
- ⏭️ Tests skippés (`.skip`)
- 📝 TODOs dans les tests
- 📉 Fichiers avec faible densité d'assertions

**Exécution :**

```bash
npm run check-test-quality
```

**Sortie exemple :**

```
📊 Test Quality Check

📁 Files analyzed: 10
🧪 Total tests found: 45

❌ Empty tests (no assertions): 2
   __tests__/example.test.ts:15 - "should work"
   __tests__/example.test.ts:23 - "should handle error"

⚠️  Trivial assertions: 1
   __tests__/trivial.test.ts:10

✅ Test quality checks passed!
```

### 2. Coverage Thresholds

Configurés dans `jest.config.js` :

| Scope                  | Statements | Branches | Functions | Lines |
| ---------------------- | ---------- | -------- | --------- | ----- |
| **Global**             | 70%        | 70%      | 70%       | 70%   |
| **learningService.ts** | 80%        | 75%      | 80%       | 80%   |
| **scheduler.ts**       | 90%        | 85%      | 90%       | 90%   |

**Si le coverage est insuffisant, les tests échouent !**

### 3. CI/CD Checks

Le pipeline CI vérifie automatiquement :

1. ✅ Qualité des tests (pas de tests vides)
2. ✅ Tous les tests passent
3. ✅ Coverage thresholds atteints
4. ✅ Upload du rapport de coverage

---

## Coverage Requirements

### Objectifs par Type de Code

| Type de Code         | Coverage Minimum | Priorité     |
| -------------------- | ---------------- | ------------ |
| **Services métier**  | 80%              | 🔴 Critique  |
| **Utils/Helpers**    | 90%              | 🔴 Critique  |
| **Composants UI**    | 60%              | 🟡 Important |
| **Types/Interfaces** | N/A              | -            |
| **Index files**      | N/A              | -            |

### Fichiers Exclus du Coverage

```javascript
// jest.config.js
collectCoverageFrom: [
  'src/**/*.{ts,tsx}',
  '!src/**/*.d.ts', // Types
  '!src/**/*.test.{ts,tsx}', // Tests
  '!src/**/index.{ts,tsx}', // Index files
  '!src/types/**', // Type definitions
];
```

### Comment Améliorer le Coverage

1. **Identifier les zones non couvertes**

   ```bash
   npm run test:coverage
   # Ouvrir coverage/index.html dans un navigateur
   ```

2. **Prioriser les fichiers critiques**

   - Services avec logique métier
   - Fonctions utilitaires utilisées partout
   - Code avec beaucoup de branches (if/else)

3. **Écrire des tests pour les edge cases**
   - Valeurs limites (0, null, undefined)
   - Erreurs et exceptions
   - Chemins alternatifs (else branches)

---

## CI/CD Integration

### Pipeline de Tests

```yaml
# .github/workflows/ci.yml
test:
  runs-on: ubuntu-latest
  steps:
    - name: Check test quality
      run: npm run check-test-quality

    - name: Run tests with coverage
      run: npm run test:ci

    - name: Verify coverage thresholds
      run: npm run test:coverage:threshold

    - name: Upload coverage report
      uses: codecov/codecov-action@v4
```

### Règles de Merge

Une PR ne peut être mergée que si :

- ✅ Tous les tests passent
- ✅ Coverage global ≥ 70%
- ✅ Pas de tests vides détectés
- ✅ Fichiers critiques respectent leur threshold

---

## Checklist Avant Commit

### Pour chaque nouveau test :

- [ ] Le test a au moins une assertion significative
- [ ] Le test suit le pattern AAA (Arrange-Act-Assert)
- [ ] Le nom du test décrit le comportement attendu
- [ ] Le test est indépendant des autres tests
- [ ] Les mocks sont correctement nettoyés (clearMocks)

### Pour chaque PR :

- [ ] `npm run check-test-quality` passe
- [ ] `npm run test:coverage` passe
- [ ] Le coverage n'a pas diminué
- [ ] Les nouveaux fichiers ont des tests

---

## Ressources

### Exemples de Tests

- [**tests**/examples/test-patterns.example.ts](__tests__/examples/test-patterns.example.ts)

### Documentation Externe

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [Testing Library Cheat Sheet](https://testing-library.com/docs/react-native-testing-library/cheatsheet)

### Standards Associés

- [CODING_STANDARDS.md](CODING_STANDARDS.md) - Standards généraux
- [CONTRIBUTING.md](../CONTRIBUTING.md) - Guide de contribution

---

**Dernière mise à jour :** 2026-01-30
**Maintenu par :** L'équipe de développement MyApp
