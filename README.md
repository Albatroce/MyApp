# MyApp - Spaced Repetition Learning App

A React Native flashcard application implementing the FSRS (Free Spaced Repetition Scheduler) algorithm for optimized learning.

## Quick Start

```bash
# Install dependencies
npm install

# Start Metro bundler
npm start

# Run on Android (new terminal)
npm run android

# Run on iOS (new terminal, macOS only)
npm run ios
```

## For AI Assistants

**Read [CLAUDE.md](CLAUDE.md) first** - Contains complete project context for LLMs.

## Documentation

| Guide                                                    | Description                    |
| -------------------------------------------------------- | ------------------------------ |
| [Getting Started](docs/getting-started/QUICK_START.md)   | Run the app                    |
| [Environment Setup](docs/getting-started/ENVIRONMENT.md) | Configure your dev environment |
| [Coding Standards](docs/development/CODING_STANDARDS.md) | Code style guidelines          |
| [Testing Guide](docs/development/TESTING.md)             | How to write tests             |
| [Contributing](docs/development/CONTRIBUTING.md)         | Contribution guidelines        |
| [Architecture](docs/architecture/OVERVIEW.md)            | Technical overview             |
| [Product Vision](docs/architecture/PRODUCT_VISION.md)    | Feature requirements           |

## Project Structure

```
src/
├── components/     # Reusable UI components
├── screens/        # Screen components
├── services/       # Business logic (learningService, database)
├── utils/          # Utilities (scheduler, logger)
└── types/          # TypeScript definitions
```

## Key Features

- **FSRS Algorithm**: Adaptive spaced repetition for optimal memory retention
- **Deck Management**: Create and organize flashcard decks
- **Review Sessions**: Smart card selection based on recall probability
- **Progress Tracking**: Streaks, challenges, and engagement stats
- **Offline First**: All data stored locally with AsyncStorage

## Development Commands

```bash
npm test              # Run tests
npm run lint          # Check linting
npm run lint:fix      # Auto-fix lint issues
npm run type-check    # TypeScript validation
```

## Tech Stack

- React Native 0.83
- TypeScript 5.8
- React Navigation 7
- AsyncStorage
- Jest

## License

MIT
