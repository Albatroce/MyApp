# MyApp - Context for AI Assistants

This document provides comprehensive context about the MyApp project for AI assistants (Claude, GPT, etc.). Read this first to understand the codebase.

## Project Overview

**MyApp** is a React Native flashcard/spaced repetition learning app implementing the FSRS algorithm.

| Attribute        | Value                        |
| ---------------- | ---------------------------- |
| Platform         | React Native 0.83            |
| Language         | TypeScript 5.8               |
| State Management | React Context + AsyncStorage |
| Navigation       | React Navigation             |
| Testing          | Jest                         |
| Target           | iOS + Android                |

## Architecture Summary

```
src/
├── components/       # Reusable UI components
├── screens/          # Screen components (15 screens)
│   ├── HomeScreen.tsx
│   ├── DeckDetailScreen.tsx
│   ├── SessionScreen.tsx
│   ├── CreateDeckScreen.tsx
│   ├── CreateCardScreen.tsx
│   ├── EditCardScreen.tsx
│   ├── SettingsScreen.tsx
│   ├── EngagementScreen.tsx
│   ├── ChallengesScreen.tsx
│   └── ...
├── services/         # Business logic
│   ├── learningService.ts  # Main service (decks, cards, reviews)
│   └── database.ts         # AsyncStorage-based persistence
├── utils/
│   ├── scheduler.ts        # FSRS algorithm implementation
│   └── logger.ts           # Centralized logging
└── types/
    └── Learning.ts         # TypeScript types (Deck, Card, Review, etc.)
```

## Key Domain Concepts

### Data Model

```typescript
Deck {
  id, name, description, tags[], notificationsEnabled,
  createdAt, updatedAt, version, isSynced
}

Card {
  id, deckId, sectionId?, question, answer, image?, tags[],
  status: 'new' | 'learning' | 'review' | 'leech',
  stability, difficulty, interval, nextDue,  // FSRS parameters
  createdAt, updatedAt, version, isSynced
}

Review {
  id, cardId, date, rating: 'again' | 'hard' | 'good' | 'easy',
  confidence?, timeSpent?, version, isSynced
}
```

### FSRS Algorithm (scheduler.ts)

The app uses Free Spaced Repetition Scheduler:

- `initializeCard()` - Sets initial stability=0.5, difficulty=2.5
- `calculateRecallProbability(stability, lastReviewDate)` - P = e^(-t/S)
- `updateParameters(stability, difficulty, rating)` - Updates S and D after review
- `getNextDueDate(interval)` - Calculates next review date
- `isDue(nextDue)` - Checks if card is due for review

### Main Service (learningService.ts)

Singleton service exposing:

- `getAllDecks()`, `getDeckById()`, `createDeck()`, `updateDeck()`, `deleteDeck()`
- `getCardsByDeckId()`, `createCard()`, `updateCard()`, `deleteCard()`
- `getDueCards()` - Gets cards due for review, sorted by recall probability
- `getNewCards(limit?)` - Gets new cards respecting daily quota
- `getSettings()`, `saveSettings()`
- `getEngagementStats()` - Returns streak, progress, challenges data

## Development Commands

```bash
# Run app
npm start                    # Start Metro bundler
npm run android              # Run on Android
npm run ios                  # Run on iOS

# Quality
npm test                     # Run Jest tests
npm run lint                 # ESLint check
npm run lint:fix             # ESLint auto-fix
npm run type-check           # TypeScript check

# Coverage
npm run test:coverage        # Tests with coverage report
```

## Testing

- **Framework**: Jest with react-native preset
- **Location**: `__tests__/` and `*.test.ts` files
- **Coverage threshold**: 70% global, 80% for learningService, 90% for scheduler
- **Key test files**:
  - `src/services/learningService.test.ts` - Service unit tests
  - `src/utils/scheduler.test.ts` - FSRS algorithm tests
  - `__tests__/black-screen-regression.test.ts` - Critical config tests

## Code Quality Rules

1. **No `@ts-ignore`** - Fix type issues properly
2. **No `console.log`** - Use `logger.debug/info/warn/error`
3. **No hardcoded strings** - Use constants
4. **Always handle errors** - Wrap async calls in try/catch
5. **Pre-commit hooks** - Husky runs lint + type-check before commit

## Database (AsyncStorage)

The app uses AsyncStorage (not SQLite). The database.ts provides:

- `executeSql(sql, params)` - SQL-like interface over AsyncStorage
- `getAll(sql, params)` - Returns array of results
- `getFirst(sql, params)` - Returns first result or null

Tables: `decks`, `cards`, `sections`, `reviews`, `settings`, `challenges`

## Navigation Structure

```
App
├── HomeScreen (deck list)
│   ├── CreateDeckScreen
│   ├── DeckDetailScreen
│   │   ├── CreateCardScreen
│   │   ├── EditCardScreen
│   │   └── SessionScreen → SessionSummaryScreen
│   ├── EngagementScreen
│   │   └── ChallengesScreen
│   └── SettingsScreen
```

## Common Tasks for AI Assistants

### Adding a new screen

1. Create `src/screens/NewScreen.tsx`
2. Add to navigation in `App.tsx`
3. Add TypeScript types if needed
4. Write tests in `__tests__/`

### Adding a new service method

1. Add method to `src/services/learningService.ts`
2. Add corresponding database queries
3. Update types in `src/types/Learning.ts` if needed
4. Write unit tests with mocked database

### Fixing a bug

1. Write a failing test first
2. Fix the code
3. Verify test passes
4. Run `npm test` to ensure no regressions

## Documentation Index

| Document                                                                     | Purpose              |
| ---------------------------------------------------------------------------- | -------------------- |
| [docs/getting-started/QUICK_START.md](docs/getting-started/QUICK_START.md)   | How to run the app   |
| [docs/development/CODING_STANDARDS.md](docs/development/CODING_STANDARDS.md) | Code style rules     |
| [docs/development/TESTING.md](docs/development/TESTING.md)                   | Testing guide        |
| [docs/architecture/PRODUCT_VISION.md](docs/architecture/PRODUCT_VISION.md)   | Product requirements |

## Important Files to Know

| File                              | Purpose                        |
| --------------------------------- | ------------------------------ |
| `App.tsx`                         | Root component with navigation |
| `src/services/learningService.ts` | Main business logic            |
| `src/services/database.ts`        | Data persistence layer         |
| `src/utils/scheduler.ts`          | FSRS spaced repetition         |
| `src/types/Learning.ts`           | TypeScript interfaces          |
| `jest.config.js`                  | Test configuration             |
| `.eslintrc.json`                  | Linting rules                  |

## Known Issues / TODOs

- Some methods in learningService have `// TODO` placeholders (streak calculation, session recording)
- HomeScreen uses deprecated `SafeAreaView` (should use `react-native-safe-area-context`)
- ~47 `console.log` statements to migrate to logger

## Questions?

If you need more context about a specific area:

1. Read the relevant source file
2. Check existing tests for usage examples
3. Refer to `documentation/product_vision.md` for feature requirements
