# Standards de Code - MyApp

Ce document définit les standards de qualité de code pour le projet MyApp.

## 📋 Table des Matières

- [Principes Généraux](#principes-généraux)
- [TypeScript](#typescript)
- [React & React Native](#react--react-native)
- [Logging](#logging)
- [Error Handling](#error-handling)
- [Tests](#tests)
- [Git Commits](#git-commits)
- [Outils Automatiques](#outils-automatiques)

---

## Principes Généraux

### ✅ À FAIRE

- Écrire du code simple et lisible
- Suivre le principe DRY (Don't Repeat Yourself)
- Une fonction = une responsabilité
- Nommer variables et fonctions de manière explicite
- Commenter uniquement le "pourquoi", pas le "quoi"
- Limiter la complexité cyclomatique (< 12)

### ❌ NE PAS FAIRE

- Laisser du code mort ou commenté
- Utiliser des nombres magiques sans constantes
- Créer des fonctions de plus de 150 lignes
- Imbriquer plus de 4 niveaux de profondeur
- Utiliser `any` sauf cas exceptionnels documentés

---

## TypeScript

### Règles Strictes

#### 1. @ts-ignore et @ts-nocheck INTERDITS

```typescript
// ❌ MAUVAIS
// @ts-ignore
const result = unsafeFunction();

// @ts-nocheck
function myFunction() { ... }

// ✅ BON - Corriger le problème de types
const result = unsafeFunction() as ExpectedType;
// ou
interface ProperType { ... }
const result: ProperType = unsafeFunction();
```

**Exception:** Si absolument nécessaire, ajouter une description de 20+ caractères

```typescript
// ✅ ACCEPTABLE (si vraiment nécessaire)
// @ts-ignore: react-native-config types are incorrect for this platform-specific API
const config = Config.SPECIAL_API_KEY;
```

#### 2. Typage Explicite

```typescript
// ❌ MAUVAIS
function calculateTotal(items: any) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

// ✅ BON
interface CartItem {
  id: string;
  price: number;
  quantity: number;
}

function calculateTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
```

#### 3. Interfaces vs Types

```typescript
// ✅ Utiliser interface pour les objets
interface User {
  id: string;
  name: string;
  email: string;
}

// ✅ Utiliser type pour les unions/intersections
type Status = 'pending' | 'active' | 'inactive';
type UserWithStatus = User & { status: Status };
```

#### 4. Éviter `any`

```typescript
// ❌ MAUVAIS
function handleData(data: any) { ... }

// ✅ BON
function handleData(data: unknown) {
  if (isValidData(data)) {
    // data est maintenant typé
    processData(data);
  }
}

// ✅ ou définir un type générique
function handleData<T extends BaseType>(data: T) { ... }
```

---

## React & React Native

### Composants

#### 1. Structure de Composant

```typescript
// ✅ BON
interface Props {
  title: string;
  onPress: () => void;
  isActive?: boolean;
}

export const MyComponent: React.FC<Props> = ({ title, onPress, isActive = false }) => {
  // Hooks
  const [state, setState] = useState(initialValue);

  // Callbacks
  const handlePress = useCallback(() => {
    onPress();
  }, [onPress]);

  // Effects
  useEffect(() => {
    // effet
  }, [dependencies]);

  // Render helpers
  const renderContent = () => { ... };

  // Render
  return (
    <View>
      {renderContent()}
    </View>
  );
};
```

#### 2. Hooks - Règles

```typescript
// ✅ BON - useCallback pour fonctions passées aux enfants
const handleSubmit = useCallback(async () => {
  await submitData(formData);
}, [formData]);

// ✅ BON - useMemo pour calculs coûteux
const sortedItems = useMemo(() => {
  return items.sort((a, b) => a.priority - b.priority);
}, [items]);

// ❌ MAUVAIS - useMemo inutile pour calculs simples
const doubled = useMemo(() => value * 2, [value]);

// ✅ BON - Pas de useMemo nécessaire
const doubled = value * 2;
```

#### 3. Styles

```typescript
// ✅ BON - StyleSheet au lieu d'inline styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});

// ❌ MAUVAIS
<View style={{ flex: 1, padding: 16 }}>
```

---

## Logging

### Utiliser le Logger Professionnel

```typescript
import { logger, dbLogger } from '@/utils/logger';

// ❌ INTERDIT
console.log('User logged in');
console.debug('Debug info');
console.info('Info message');

// ✅ BON
logger.info('User logged in', { userId: user.id });
logger.debug('Processing data', { count: data.length });

// ✅ BON - Logger contextuel
dbLogger.info('Database initialized');
dbLogger.error('Query failed', error);
```

### Niveaux de Log

| Niveau  | Utilisation                   | Production   |
| ------- | ----------------------------- | ------------ |
| `debug` | Informations de développement | ❌ Désactivé |
| `info`  | Événements importants         | ❌ Désactivé |
| `warn`  | Avertissements non-bloquants  | ✅ Activé    |
| `error` | Erreurs nécessitant attention | ✅ Activé    |

### Exemples

```typescript
// ✅ Debug - développement uniquement
logger.debug('Fetching user data', { userId });

// ✅ Info - événements applicatifs
logger.info('User logged in', { userId, timestamp });

// ✅ Warn - situations anormales non-critiques
logger.warn('API response slow', { duration: 3000 });

// ✅ Error - erreurs à investiguer
logger.error('Failed to save data', error, 'DatabaseService');
```

---

## Error Handling

### 1. Toujours Gérer les Erreurs

```typescript
// ❌ MAUVAIS
try {
  await saveData(data);
} catch (error) {
  // Erreur ignorée
}

// ❌ MAUVAIS
try {
  await saveData(data);
} catch (_error) {
  // Underscore mais pas de logging
}

// ✅ BON
try {
  await saveData(data);
} catch (error) {
  logger.error('Failed to save data', error);
  // Informer l'utilisateur
  Alert.alert('Erreur', 'Impossible de sauvegarder les données');
}
```

### 2. Error Boundaries

```typescript
// ✅ Utiliser ErrorBoundary pour les erreurs React
class ErrorBoundary extends React.Component<Props, State> {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error('React error boundary caught error', { error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return <ErrorScreen error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

### 3. Validation des Inputs

```typescript
import { z } from 'zod';

// ✅ BON - Valider avec Zod
const CardSchema = z.object({
  question: z.string().min(5).max(500),
  answer: z.string().min(1).max(2000),
  tags: z.array(z.string()).max(10).optional(),
});

async function createCard(data: unknown) {
  try {
    const validData = CardSchema.parse(data);
    return await db.createCard(validData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      logger.warn('Invalid card data', { errors: error.errors });
      throw new ValidationError('Données de carte invalides');
    }
    throw error;
  }
}
```

---

## Tests

### 1. Organisation

```
src/
  utils/
    scheduler.ts
    scheduler.test.ts  // ✅ À côté du fichier
```

### 2. Nomenclature

```typescript
describe('SchedulerUtils', () => {
  describe('calculateNextReview', () => {
    it('should return tomorrow for new cards', () => {
      // Test
    });

    it('should handle edge case with zero interval', () => {
      // Test
    });
  });
});
```

### 3. Couverture

- **Objectif:** 70% minimum
- Tous les services critiques doivent avoir des tests
- Les utils doivent être testés à 100%

---

## Git Commits

### Format des Messages

```bash
# Format: <type>: <description>

# Types:
feat: nouvelle fonctionnalité
fix: correction de bug
refactor: refactoring sans changement fonctionnel
style: formatage, missing semi colons, etc.
test: ajout ou modification de tests
docs: documentation
chore: tâches de maintenance
perf: amélioration de performance
```

### Exemples

```bash
# ✅ BON
feat: add dark mode toggle to settings
fix: correct streak calculation for daylight saving
refactor: split SettingsScreen into smaller components
test: add unit tests for FSRS scheduler
docs: update README with setup instructions

# ❌ MAUVAIS
Update files
Fixed stuff
WIP
asdfgh
```

### Commits Atomiques

```bash
# ✅ BON - Un commit par changement logique
git commit -m "feat: add user profile screen"
git commit -m "test: add tests for user profile"
git commit -m "docs: document user profile component"

# ❌ MAUVAIS - Tout en un commit
git commit -m "add profile screen, tests, and docs"
```

---

## Outils Automatiques

### Pre-commit Hooks

Les hooks Husky s'exécutent automatiquement avant chaque commit :

- ESLint avec auto-fix
- Prettier formatting
- TypeScript type checking

```bash
# Bypass (UNIQUEMENT en cas d'urgence)
git commit --no-verify -m "message"
```

### Scripts de Vérification

```bash
# Vérifier la qualité du code
npm run check-quality

# Vérifier les @ts-ignore
npm run check-ts-ignore

# Vérifier les TODOs
npm run check-todos

# Lint strict (0 warnings)
npm run lint:strict

# Type check strict
npm run type-check:strict
```

### CI/CD

Les pull requests sont automatiquement vérifiées :

- ✅ ESLint sans warnings
- ✅ TypeScript sans erreurs
- ✅ Tests passent
- ✅ Couverture de tests ≥ 70%
- ✅ Pas de @ts-nocheck
- ✅ Pas de console.log

---

## Checklist Avant Commit

Avant de commiter, vérifier :

- [ ] Pas de `console.log` (sauf `console.warn/error`)
- [ ] Pas de `@ts-ignore` (ou avec description 20+ chars)
- [ ] Pas de `@ts-nocheck`
- [ ] Tous les TODOs implémentés ou ticketés
- [ ] Imports triés et organisés
- [ ] Pas de code mort ou commenté
- [ ] Tests ajoutés pour nouveau code
- [ ] ESLint passe sans warnings
- [ ] TypeScript passe sans erreurs
- [ ] Variables et fonctions bien nommées
- [ ] Documentation ajoutée si nécessaire

---

## Questions Fréquentes

### Q: Puis-je utiliser `any` ?

**R:** Non, sauf cas exceptionnel documenté. Utiliser `unknown` et type guards.

### Q: Comment désactiver une règle ESLint ?

**R:** Dans le fichier uniquement si justifié :

```typescript
/* eslint-disable-next-line rule-name -- Raison détaillée ici */
const code = dangerousOperation();
```

### Q: Que faire si le pre-commit hook échoue ?

**R:** Corriger les erreurs. Ne jamais utiliser `--no-verify` sauf urgence absolue.

### Q: Comment gérer un package sans types ?

**R:**

1. Chercher `@types/package-name`
2. Si absent, créer `types/package-name.d.ts`
3. Si temporaire, utiliser `@ts-ignore` avec description

---

## Ressources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Best Practices](https://react.dev/learn)
- [ESLint Rules](https://eslint.org/docs/rules/)
- [Code Quality Plan](../CODE_QUALITY_PLAN.md)

---

**Dernière mise à jour:** 2026-01-29
**Maintenu par:** L'équipe de développement MyApp
