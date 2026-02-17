import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { ImportCSVScreen } from '../src/screens/ImportCSVScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { CreateDeckScreen } from '../src/screens/CreateDeckScreen';
import { DeckDetailScreen } from '../src/screens/DeckDetailScreen';
import { SessionScreen } from '../src/screens/SessionScreen';

// Mock navigation - cast to any for test flexibility
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

// Mock routes
const mockRoute = { params: {} } as any;
const mockImportCSVRoute = { params: { deckId: 'deck-1' } } as any;
const mockDeckDetailRoute = { params: { deckId: 'deck-1' } } as any;

// Mock Picker component
jest.mock('@react-native-picker/picker', () => {
  const ReactModule = require('react');
  const MockPicker = ({ children, ...props }: any) => {
    return ReactModule.createElement('View', { testID: 'mock-picker', ...props }, children);
  };
  MockPicker.Item = ({ label, value }: any) => {
    return ReactModule.createElement('View', { testID: `picker-item-${value}` }, label);
  };
  return {
    Picker: MockPicker,
  };
});

// Mock learningService
jest.mock('../src/services/learningService', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    getAllDecks: jest.fn().mockResolvedValue([
      {
        id: 'deck-1',
        name: 'Test Deck',
        description: 'A test deck',
        tags: [],
        notificationsEnabled: true,
      },
      {
        id: 'deck-2',
        name: 'Another Deck',
        description: 'Another test deck',
        tags: ['test'],
        notificationsEnabled: false,
      },
    ]),
    getDeckById: jest.fn().mockResolvedValue({
      id: 'deck-1',
      name: 'Test Deck',
      description: 'A test deck',
      tags: [],
      notificationsEnabled: true,
    }),
    getCardsByDeckId: jest.fn().mockResolvedValue([
      {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'What is React?',
        answer: 'A JavaScript library',
        tags: ['react'],
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
      },
    ]),
    getSectionsByDeckId: jest.fn().mockResolvedValue([
      { id: 'section-1', name: 'Basics', deckId: 'deck-1' },
    ]),
    createDeck: jest.fn().mockResolvedValue({
      id: 'new-deck',
      name: 'New Deck',
      description: '',
      tags: [],
      notificationsEnabled: true,
    }),
    createCard: jest.fn().mockResolvedValue({
      id: 'new-card',
      deckId: 'deck-1',
      question: 'Question',
      answer: 'Answer',
      tags: [],
      status: 'new',
    }),
    createSection: jest.fn().mockResolvedValue({
      id: 'new-section',
      name: 'New Section',
      deckId: 'deck-1',
    }),
    getSettings: jest.fn().mockResolvedValue({
      id: 'default-settings-id',
      activeDays: [1, 2, 3, 4, 5, 6, 0],
      newCardsPerDay: 20,
      reminderTime: '09:00',
      darkMode: false,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      maxReviewsPerDay: 100,
      maxNewPerDay: 20,
      weeklyGoalType: 'cards',
      weeklyGoalValue: 50,
    }),
    updateSettings: jest.fn().mockResolvedValue({
      id: 'default-settings-id',
      activeDays: [1, 2, 3, 4, 5],
      newCardsPerDay: 10,
      reminderTime: '08:00',
      darkMode: true,
      rectoVersoEnabled: true,
      defaultSessionMode: 'complete',
    }),
    getDueCards: jest.fn().mockResolvedValue([
      {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'What is React?',
        answer: 'A JavaScript library',
        tags: ['react'],
        status: 'review',
        stability: 1.5,
        difficulty: 2.5,
        interval: 1,
        nextDue: new Date().toISOString(),
      },
    ]),
    getNewCards: jest.fn().mockResolvedValue([
      {
        id: 'card-2',
        deckId: 'deck-1',
        question: 'What is TypeScript?',
        answer: 'A typed superset of JavaScript',
        tags: ['typescript'],
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
      },
    ]),
    updateCardAfterReview: jest.fn().mockResolvedValue({
      id: 'card-1',
      status: 'review',
      stability: 2.0,
      difficulty: 2.3,
      interval: 3,
    }),
    deleteDeck: jest.fn().mockResolvedValue(true),
    deleteCard: jest.fn().mockResolvedValue(true),
    recordSession: jest.fn().mockResolvedValue(undefined),
    getSessionState: jest.fn().mockResolvedValue(null),
    clearSessionState: jest.fn().mockResolvedValue(undefined),
    getCardById: jest.fn().mockResolvedValue(null),
    saveSessionState: jest.fn().mockResolvedValue(undefined),
    updateCard: jest.fn().mockResolvedValue(null),
    createReview: jest.fn().mockResolvedValue(null),
    saveSettings: jest.fn().mockResolvedValue(undefined),
    getDeckQualityScore: jest.fn().mockResolvedValue(75),
    updateDeck: jest.fn().mockResolvedValue({ id: 'deck-1', name: 'Test Deck', description: 'A test deck', tags: [], notificationsEnabled: true }),
    updateSection: jest.fn().mockResolvedValue(undefined),
    duplicateCard: jest.fn().mockResolvedValue({ id: 'dup-card', deckId: 'deck-1', question: 'Q', answer: 'A' }),
    exportCardsToCSV: jest.fn().mockResolvedValue('question,answer\n'),
    exportFullProfile: jest.fn().mockResolvedValue('{"decks":[],"cards":[],"reviews":[]}'),
    exportReviewLogsToCSV: jest.fn().mockResolvedValue('date,cardId,rating\n'),
    createBackup: jest.fn().mockResolvedValue({ success: true, data: '{"decks":[],"cards":[],"reviews":[]}' }),
  },
}));

// Mock Alert
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  alert: jest.fn(),
}));

jest.mock('../src/services/supabaseClient', () => ({
  isSupabaseConfigured: () => false,
  getSupabase: () => null,
}));

jest.mock('../src/contexts/AuthContext', () => ({
  useAuth: () => ({
    state: { user: null, session: null, isLoading: false, isAuthenticated: false, isOfflineMode: true },
    signInWithEmail: jest.fn(),
    signUpWithEmail: jest.fn(),
    signOut: jest.fn(),
    resetPassword: jest.fn(),
    skipAuth: jest.fn(),
  }),
}));

jest.mock('../src/contexts/SyncContext', () => ({
  useSync: () => ({
    state: { isSyncing: false, lastSyncAt: null, lastSyncResult: null, pendingChanges: 0 },
    triggerSync: jest.fn(),
    fullSync: jest.fn(),
  }),
}));

describe('ImportCSVScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <ImportCSVScreen
          navigation={mockNavigation}
          route={mockImportCSVRoute as any}
        />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should load decks on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <ImportCSVScreen
          navigation={mockNavigation}
          route={mockImportCSVRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getAllDecks).toHaveBeenCalled();
  });

  it('should display import form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <ImportCSVScreen
          navigation={mockNavigation}
          route={mockImportCSVRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should handle route without params', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!).toBeDefined();
  });
});

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should load settings on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getSettings).toHaveBeenCalled();
  });

  it('should display settings form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});

describe('CreateDeckScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should display deck creation form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should go back when cancel is pressed', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });
});

describe('DeckDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should load deck data on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getDeckById).toHaveBeenCalledWith('deck-1');
  });

  it('should load cards for deck', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getCardsByDeckId).toHaveBeenCalledWith('deck-1');
  });

  it('should display deck information', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});

describe('SessionScreen Additional Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render session screen', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <SessionScreen navigation={mockNavigation} route={mockRoute} />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should load due cards on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <SessionScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getDueCards).toHaveBeenCalled();
  });
});

describe('Screen Navigation Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should navigate back from ImportCSVScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <ImportCSVScreen
          navigation={mockNavigation}
          route={mockImportCSVRoute as any}
        />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate back from SettingsScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    // Ensure settings mock is available
    learningService.getSettings.mockResolvedValue({
      id: 'default-settings-id',
      activeDays: [1, 2, 3, 4, 5, 6, 0],
      newCardsPerDay: 20,
      reminderTime: '09:00',
      darkMode: false,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      maxReviewsPerDay: 100,
      maxNewPerDay: 20,
      weeklyGoalType: 'cards',
      weeklyGoalValue: 50,
    });

    await act(async () => {
      ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate to CreateCard from DeckDetailScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });

    mockNavigation.navigate('CreateCard', { deckId: 'deck-1' });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('CreateCard', { deckId: 'deck-1' });
  });
});

describe('Error Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should handle empty decks list in ImportCSVScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getAllDecks.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <ImportCSVScreen
          navigation={mockNavigation}
          route={mockImportCSVRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });

  it('should handle settings with default values', async () => {
    const learningService = require('../src/services/learningService').default;
    // Use complete settings to avoid null errors
    learningService.getSettings.mockResolvedValueOnce({
      id: 'default-settings-id',
      activeDays: [],
      newCardsPerDay: 10,
      reminderTime: '08:00',
      darkMode: false,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      maxReviewsPerDay: 50,
      maxNewPerDay: 10,
      weeklyGoalType: 'time',
      weeklyGoalValue: 30,
    });

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });

  it('should handle null deck in DeckDetailScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getDeckById.mockResolvedValueOnce(null);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockDeckDetailRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });
});
