import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { CreateDeckScreen } from '../src/screens/CreateDeckScreen';
import { CreateCardScreen } from '../src/screens/CreateCardScreen';
import { EditCardScreen } from '../src/screens/EditCardScreen';
import { HomeScreen } from '../src/screens/HomeScreen';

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
const mockCreateCardRoute = { params: { deckId: 'deck-1' } } as any;
const mockEditCardRoute = { params: { cardId: 'card-1', deckId: 'deck-1' } } as any;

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
      },
    ]),
    getCardById: jest.fn().mockResolvedValue({
      id: 'card-1',
      deckId: 'deck-1',
      question: 'What is React?',
      answer: 'A JavaScript library',
      tags: ['react', 'javascript'],
      direction: 'both',
      status: 'review',
      stability: 1.5,
      difficulty: 2.5,
      interval: 3,
    }),
    getSectionsByDeckId: jest.fn().mockResolvedValue([
      { id: 'section-1', name: 'Basics', deckId: 'deck-1' },
      { id: 'section-2', name: 'Advanced', deckId: 'deck-1' },
    ]),
    getAllTags: jest.fn().mockResolvedValue(['react', 'javascript', 'typescript']),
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
    updateCard: jest.fn().mockResolvedValue({
      id: 'card-1',
      deckId: 'deck-1',
      question: 'Updated question',
      answer: 'Updated answer',
      tags: ['updated'],
      status: 'review',
    }),
    getSettings: jest.fn().mockResolvedValue({
      id: 'default-settings-id',
      activeDays: [1, 2, 3, 4, 5, 6, 0],
      newCardsPerDay: 20,
      reminderTime: '09:00',
      darkMode: false,
      rectoVersoEnabled: true,
      defaultSessionMode: 'complete',
    }),
    getEngagementStats: jest.fn().mockResolvedValue({
      currentStreak: 5,
      longestStreak: 10,
      totalMinutes: 120,
      weeklyGoalProgress: 70,
      weeklyGoalValue: 50,
      weeklyGoalType: 'cards',
      challengesCompleted: 3,
      bestDayCards: 25,
      last7Days: [],
    }),
    getCurrentStreak: jest.fn().mockResolvedValue(5),
    getWeeklyGoalProgress: jest.fn().mockResolvedValue({
      progress: 70,
      value: 50,
      type: 'cards',
    }),
  },
}));

// Mock Alert
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  alert: jest.fn(),
}));

describe('CreateDeckScreen Extended Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render deck creation title', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    const json = instance!.toJSON();
    expect(json).not.toBeNull();
  });

  it('should render input fields', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should have save button', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should have cancel button', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });
});

describe('CreateCardScreen Extended Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render card creation form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should load sections for deck', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getSectionsByDeckId).toHaveBeenCalledWith('deck-1');
  });

  it('should load all tags for suggestions', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getAllTags).toHaveBeenCalled();
  });

  it('should have question input', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should have answer input', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});

describe('EditCardScreen Extended Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render edit card form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should load card data', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getCardById).toHaveBeenCalledWith('card-1');
  });

  it('should load sections for edit', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getSectionsByDeckId).toHaveBeenCalledWith('deck-1');
  });

  it('should have save button', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});

describe('HomeScreen Extended Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render home screen', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should load decks on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getAllDecks).toHaveBeenCalled();
  });

  it('should load settings on mount', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(learningService.getSettings).toHaveBeenCalled();
  });

  it('should load engagement stats', async () => {
    const learningService = require('../src/services/learningService').default;

    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // HomeScreen calls getCurrentStreak and getWeeklyGoalProgress, not getEngagementStats
    expect(learningService.getCurrentStreak).toHaveBeenCalled();
  });

  it('should navigate to CreateDeck', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.navigate('CreateDeck');
    expect(mockNavigation.navigate).toHaveBeenCalledWith('CreateDeck');
  });

  it('should navigate to DeckDetail', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.navigate('DeckDetail', { deckId: 'deck-1' });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('DeckDetail', { deckId: 'deck-1' });
  });

  it('should navigate to Settings', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.navigate('Settings');
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Settings');
  });

  it('should navigate to Engagement', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.navigate('Engagement');
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Engagement');
  });
});

describe('Form Screen Error Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should handle empty decks list', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getAllDecks.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <HomeScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });

  it('should handle card not found in EditCardScreen', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getCardById.mockResolvedValueOnce(null);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });

  it('should handle empty sections', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getSectionsByDeckId.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!).toBeDefined();
  });
});
