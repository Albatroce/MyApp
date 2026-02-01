# Architecture Overview

## Technology Stack

| Layer            | Technology           |
| ---------------- | -------------------- |
| **Runtime**      | React Native 0.83.1  |
| **Language**     | TypeScript 5.8.3     |
| **UI Framework** | React 19.2.0         |
| **Navigation**   | React Navigation 7.x |
| **Storage**      | AsyncStorage         |
| **Testing**      | Jest                 |

## Project Structure

```
MyApp/
├── App.tsx                 # Root component, navigation setup
├── index.js                # Entry point
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── Card.tsx
│   │   ├── DeckCard.tsx
│   │   ├── StreakDisplay.tsx
│   │   └── ...
│   ├── screens/            # Screen components
│   │   ├── HomeScreen.tsx
│   │   ├── DeckDetailScreen.tsx
│   │   ├── SessionScreen.tsx
│   │   └── ... (15 screens total)
│   ├── services/           # Business logic layer
│   │   ├── learningService.ts
│   │   └── database.ts
│   ├── utils/              # Utility functions
│   │   ├── scheduler.ts    # FSRS algorithm
│   │   └── logger.ts
│   └── types/              # TypeScript definitions
│       └── Learning.ts
├── __tests__/              # Test files
├── android/                # Android native code
├── ios/                    # iOS native code
└── docs/                   # Documentation
```

## Data Flow

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│   Screens   │ ──► │ learningService  │ ──► │  database   │
│  (UI Layer) │ ◄── │ (Business Logic) │ ◄── │ (Storage)   │
└─────────────┘     └──────────────────┘     └─────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │   scheduler  │
                    │ (FSRS Algo)  │
                    └──────────────┘
```

## Key Modules

### learningService.ts

Central singleton managing all data operations:

```typescript
// Deck operations
getAllDecks(): Promise<Deck[]>
getDeckById(id: string): Promise<Deck | null>
createDeck(deck: Omit<Deck, ...>): Promise<Deck>
updateDeck(id: string, updates: Partial<Deck>): Promise<Deck | null>
deleteDeck(id: string): Promise<boolean>

// Card operations
getCardsByDeckId(deckId: string): Promise<Card[]>
createCard(card: Omit<Card, ...>): Promise<Card>
getDueCards(): Promise<Card[]>  // Sorted by recall probability
getNewCards(limit?: number): Promise<Card[]>

// Review operations
createReview(review: Omit<Review, ...>): Promise<Review>

// Settings
getSettings(): Promise<Settings>
saveSettings(settings: Partial<Settings>): Promise<void>

// Stats
getEngagementStats(): Promise<EngagementStats>
```

### scheduler.ts (FSRS)

Implements Free Spaced Repetition Scheduler:

```typescript
fsrs.initializeCard()
// Returns: { status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: now }

fsrs.calculateRecallProbability(stability: number, lastReviewDate: string)
// Returns: 0.0-1.0 (probability of recall)

fsrs.updateParameters(stability, difficulty, rating, currentInterval)
// Returns: { newStability, newDifficulty, interval, newStatus }

fsrs.getNextDueDate(interval: number)
// Returns: ISO date string

fsrs.isDue(nextDue: string)
// Returns: boolean
```

### database.ts

AsyncStorage wrapper with SQL-like interface:

```typescript
database.executeSql(sql: string, params: any[]): Promise<any>
database.getAll(sql: string, params: any[]): Promise<any[]>
database.getFirst(sql: string, params: any[]): Promise<any | null>
```

**Tables:** decks, cards, sections, reviews, settings, challenges

## Navigation Structure

```
NavigationContainer
└── NativeStackNavigator
    ├── Home (HomeScreen)
    ├── DeckDetail (DeckDetailScreen)
    ├── CreateDeck (CreateDeckScreen)
    ├── CreateCard (CreateCardScreen)
    ├── EditCard (EditCardScreen)
    ├── CardDetail (CardDetailScreen)
    ├── Session (SessionScreen)
    ├── SessionSummary (SessionSummaryScreen)
    ├── Engagement (EngagementScreen)
    ├── Challenges (ChallengesScreen)
    ├── Settings (SettingsScreen)
    └── ...
```

## Type Definitions

Core types in `src/types/Learning.ts`:

```typescript
interface Deck {
  id: string;
  name: string;
  description?: string;
  tags: string[];
  notificationsEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

interface Card {
  id: string;
  deckId: string;
  sectionId?: string;
  question: string;
  answer: string;
  image?: string;
  tags: string[];
  status: 'new' | 'learning' | 'review' | 'leech';
  stability: number;
  difficulty: number;
  interval: number;
  nextDue: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  isSynced: boolean;
}

type Rating = 'again' | 'hard' | 'good' | 'easy';

interface Review {
  id: string;
  cardId: string;
  date: string;
  rating: Rating;
  confidence?: number;
  timeSpent?: number;
  version: number;
  isSynced: boolean;
}

interface Settings {
  id: string;
  maxReviewsPerDay: number;
  maxNewPerDay: number;
  activeDays: number[]; // 0=Sunday, 6=Saturday
  notificationsEnabled: boolean;
  rectoVersoEnabled: boolean;
  defaultSessionMode: 'complete' | 'quick';
  version: number;
  isSynced: boolean;
}
```

## State Management

The app uses a simple state management approach:

1. **Local state** with `useState` for UI state
2. **Service calls** for data operations (learningService)
3. **AsyncStorage** for persistence

No Redux/MobX - all state flows through learningService.

## Error Handling

Pattern used throughout the codebase:

```typescript
try {
  const result = await learningService.someMethod();
  // handle success
} catch (error) {
  logger.error('Operation failed', error);
  // show user-friendly error
}
```
