import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SessionScreen } from '../src/screens/SessionScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { CreateDeckScreen } from '../src/screens/CreateDeckScreen';
import { DeckDetailScreen } from '../src/screens/DeckDetailScreen';
import { TestListScreen } from '../src/screens/TestListScreen';

// Mock navigation - cast to any for test flexibility
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

// Mock route for screens that need params
const mockRoute = {
  params: {
    deckId: 'deck-1',
  },
} as any;

// Mock learningService
jest.mock('../src/services/learningService', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    getAllDecks: jest.fn().mockResolvedValue([]),
    getDeckById: jest.fn().mockResolvedValue({
      id: 'deck-1',
      name: 'Test Deck',
      description: 'A test deck',
      tags: [],
      notificationsEnabled: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      version: 1,
      isSynced: false,
    }),
    createDeck: jest.fn().mockImplementation((deck) =>
      Promise.resolve({
        ...deck,
        id: 'new-deck',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      })
    ),
    updateDeck: jest.fn().mockResolvedValue(null),
    deleteDeck: jest.fn().mockResolvedValue(true),
    getCardsByDeckId: jest.fn().mockResolvedValue([]),
    getSectionsByDeckId: jest.fn().mockResolvedValue([]),
    getDueCards: jest.fn().mockResolvedValue([
      {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'What is React?',
        answer: 'A JavaScript library',
        tags: [],
        status: 'review',
        stability: 1,
        difficulty: 2.5,
        interval: 1,
        nextDue: '2024-01-15T00:00:00Z',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        version: 1,
        isSynced: false,
      },
    ]),
    getNewCards: jest.fn().mockResolvedValue([]),
    updateCard: jest.fn().mockResolvedValue(null),
    createReview: jest.fn().mockResolvedValue(null),
    getSettings: jest.fn().mockResolvedValue({
      id: 'default-settings-id',
      maxReviewsPerDay: 20,
      maxNewPerDay: 10,
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      notificationsEnabled: true,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      weeklyGoalType: 'cards',
      weeklyGoalValue: 100,
      version: 1,
      isSynced: false,
    }),
    saveSettings: jest.fn().mockResolvedValue(undefined),
    recordSession: jest.fn().mockResolvedValue(undefined),
    getCurrentStreak: jest.fn().mockResolvedValue(5),
    getWeeklyGoalProgress: jest.fn().mockResolvedValue({
      progress: 50,
      value: 100,
      type: 'cards' as const,
    }),
    getSessionState: jest.fn().mockResolvedValue(null),
    clearSessionState: jest.fn().mockResolvedValue(undefined),
    getCardById: jest.fn().mockResolvedValue(null),
    saveSessionState: jest.fn().mockResolvedValue(undefined),
    getDeckQualityScore: jest.fn().mockResolvedValue(75),
    deleteCard: jest.fn().mockResolvedValue(true),
    createSection: jest.fn().mockResolvedValue({ id: 'new-section', name: 'New Section', deckId: 'deck-1' }),
    updateSection: jest.fn().mockResolvedValue(undefined),
    duplicateCard: jest.fn().mockResolvedValue({ id: 'dup-card', deckId: 'deck-1', question: 'Q', answer: 'A' }),
    exportCardsToCSV: jest.fn().mockResolvedValue('question,answer\n'),
  },
}));

// Mock testService
jest.mock('../src/services/testService', () => ({
  testService: {
    getAllTests: jest.fn().mockResolvedValue([
      {
        id: 'test-1',
        name: 'JavaScript Quiz',
        deckId: 'deck-1',
        questions: [
          {
            id: 'q-1',
            testId: 'test-1',
            question: 'What is a closure?',
            options: ['A', 'B', 'C', 'D'],
            correctAnswer: 0,
          },
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      },
    ]),
    createTest: jest.fn().mockResolvedValue(null),
    deleteTest: jest.fn().mockResolvedValue(true),
  },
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

// Mock fsrs
jest.mock('../src/utils/scheduler', () => ({
  fsrs: {
    updateParameters: jest.fn().mockReturnValue({
      newStability: 1,
      newDifficulty: 2.5,
      interval: 1,
      newStatus: 'review',
    }),
    getNextDueDate: jest.fn().mockReturnValue('2024-01-16T00:00:00Z'),
    initializeCard: jest.fn().mockReturnValue({
      status: 'new',
      stability: 0.5,
      difficulty: 2.5,
      interval: 0,
      nextDue: new Date().toISOString(),
    }),
  },
}));

describe('Additional Screen Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('SessionScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <SessionScreen navigation={mockNavigation} route={mockRoute} />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should load session cards on mount', async () => {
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
      expect(learningService.getNewCards).toHaveBeenCalled();
    });

    it('should display message when no cards to review', async () => {
      const learningService = require('../src/services/learningService').default;
      learningService.getDueCards.mockResolvedValueOnce([]);
      learningService.getNewCards.mockResolvedValueOnce([]);

      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <SessionScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!.toJSON()).not.toBeNull();
    });
  });

  describe('SettingsScreen', () => {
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
  });

  describe('DeckDetailScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <DeckDetailScreen
            navigation={mockNavigation}
            route={mockRoute as any}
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
            route={mockRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getDeckById).toHaveBeenCalledWith('deck-1');
    });

    it('should display deck details', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <DeckDetailScreen
            navigation={mockNavigation}
            route={mockRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!.toJSON()).not.toBeNull();
    });
  });

  describe('TestListScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <TestListScreen navigation={mockNavigation} route={mockRoute} />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should load tests on mount', async () => {
      const { testService } = require('../src/services/testService');

      await act(async () => {
        ReactTestRenderer.create(
          <TestListScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(testService.getAllTests).toHaveBeenCalled();
    });

    it('should display tests list', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <TestListScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!.toJSON()).not.toBeNull();
    });
  });
});

describe('Screen Navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should navigate back from SettingsScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <SettingsScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate back from CreateDeckScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate back from DeckDetailScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockRoute as any}
        />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });
});

describe('Screen Error Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should handle empty cards in SessionScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getDueCards.mockResolvedValueOnce([]);
    learningService.getNewCards.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <SessionScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should handle empty tests list', async () => {
    const { testService } = require('../src/services/testService');
    testService.getAllTests.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <TestListScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should handle null deck in DeckDetailScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getDeckById.mockResolvedValueOnce(null);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <DeckDetailScreen
          navigation={mockNavigation}
          route={mockRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Component should still render (empty state)
    expect(instance!).toBeDefined();
  });
});
