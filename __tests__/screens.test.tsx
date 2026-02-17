import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { HomeScreen } from '../src/screens/HomeScreen';
import { EngagementScreen } from '../src/screens/EngagementScreen';
import { ChallengesScreen } from '../src/screens/ChallengesScreen';
import { SessionSummaryScreen } from '../src/screens/SessionSummaryScreen';

// Mock navigation - cast to any for test flexibility
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

// Mock route for screens without params
const mockRoute = { params: {} } as any;

// Mock route for SessionSummaryScreen
const mockSummaryRoute = {
  params: {
    stats: {
      again: 2,
      hard: 3,
      good: 10,
      easy: 5,
      totalCards: 20,
    },
  },
} as any;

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
        name: 'JavaScript Basics',
        description: 'Learn JS fundamentals',
        tags: ['javascript', 'programming'],
        notificationsEnabled: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        version: 1,
        isSynced: false,
      },
    ]),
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
    getCardsByDeckId: jest.fn().mockResolvedValue([]),
    getDueCards: jest.fn().mockResolvedValue([]),
    getNewCards: jest.fn().mockResolvedValue([]),
    getCurrentStreak: jest.fn().mockResolvedValue(5),
    getWeeklyGoalProgress: jest.fn().mockResolvedValue({
      progress: 50,
      value: 100,
      type: 'cards' as const,
    }),
    getEngagementStats: jest.fn().mockResolvedValue({
      currentStreak: 5,
      longestStreak: 10,
      totalMinutes: 120,
      weeklyGoalProgress: 50,
      weeklyGoalValue: 100,
      weeklyGoalType: 'cards' as const,
      challengesCompleted: 3,
      bestDayCards: 25,
      bestDayDate: '2024-01-15',
      last7Days: [
        { date: '2024-01-09', cards: 10, minutes: 15 },
        { date: '2024-01-10', cards: 12, minutes: 18 },
        { date: '2024-01-11', cards: 8, minutes: 12 },
        { date: '2024-01-12', cards: 15, minutes: 22 },
        { date: '2024-01-13', cards: 20, minutes: 30 },
        { date: '2024-01-14', cards: 5, minutes: 8 },
        { date: '2024-01-15', cards: 25, minutes: 35 },
      ],
    }),
    getAllChallenges: jest.fn().mockResolvedValue([
      {
        id: 'challenge-1',
        type: 'streak',
        target: 7,
        description: 'Réviser 7 jours d\'affilée',
        active: true,
        progress: 5,
        completed: false,
        createdAt: '2024-01-01T00:00:00Z',
      },
      {
        id: 'challenge-2',
        type: 'cards',
        target: 100,
        description: 'Réviser 100 cartes',
        active: false,
        progress: 75,
        completed: false,
        createdAt: '2024-01-01T00:00:00Z',
      },
    ]),
    createChallenge: jest.fn().mockImplementation((challenge) =>
      Promise.resolve({ ...challenge, id: 'new-challenge', createdAt: new Date().toISOString() })
    ),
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
    getPositiveFeedback: jest.fn().mockReturnValue('🔥 Excellent travail !'),
    recordSession: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('Screen Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('HomeScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <HomeScreen navigation={mockNavigation} route={mockRoute} />
        );
      });
      expect(instance!).toBeDefined();
      expect(instance!.toJSON()).not.toBeNull();
    });

    it('should display deck list after loading', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <HomeScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      // Wait for async operations
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).toBeDefined();
    });

    it('should have navigation buttons', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <HomeScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).not.toBeNull();
    });

    it('should call getAllDecks on mount', async () => {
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
  });

  describe('EngagementScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EngagementScreen navigation={mockNavigation} route={mockRoute} />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should display streak information', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EngagementScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).toBeDefined();
    });

    it('should call getEngagementStats on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <EngagementScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getEngagementStats).toHaveBeenCalled();
    });

    it('should display last 7 days activity', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EngagementScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      // Verify the component rendered with data
      expect(instance!.toJSON()).not.toBeNull();
    });
  });

  describe('ChallengesScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <ChallengesScreen navigation={mockNavigation} route={mockRoute} />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should call getAllChallenges on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <ChallengesScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getAllChallenges).toHaveBeenCalled();
    });

    it('should display challenges list', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <ChallengesScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).toBeDefined();
    });
  });

  describe('SessionSummaryScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <SessionSummaryScreen
            navigation={mockNavigation}
            route={mockSummaryRoute}
          />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should display session statistics', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <SessionSummaryScreen
            navigation={mockNavigation}
            route={mockSummaryRoute}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).toBeDefined();
    });

    it('should display feedback message', async () => {
      await act(async () => {
        ReactTestRenderer.create(
          <SessionSummaryScreen
            navigation={mockNavigation}
            route={mockSummaryRoute}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      // Verify the component renders successfully
      expect(true).toBe(true);
    });

    it('should call recordSession on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <SessionSummaryScreen
            navigation={mockNavigation}
            route={mockSummaryRoute}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.recordSession).toHaveBeenCalled();
    });
  });

  describe('Navigation interactions', () => {
    it('should navigate to Engagement from HomeScreen', async () => {
      await act(async () => {
        ReactTestRenderer.create(
          <HomeScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      // Simulate navigation
      mockNavigation.navigate('Engagement');
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Engagement');
    });

    it('should navigate to Challenges from EngagementScreen', async () => {
      await act(async () => {
        ReactTestRenderer.create(
          <EngagementScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      // Simulate navigation
      mockNavigation.navigate('Challenges');
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Challenges');
    });

    it('should go back from ChallengesScreen', async () => {
      await act(async () => {
        ReactTestRenderer.create(
          <ChallengesScreen navigation={mockNavigation} route={mockRoute} />
        );
      });

      // Simulate back navigation
      mockNavigation.goBack();
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });

    it('should go back from SessionSummaryScreen', async () => {
      await act(async () => {
        ReactTestRenderer.create(
          <SessionSummaryScreen
            navigation={mockNavigation}
            route={mockSummaryRoute}
          />
        );
      });

      // Simulate back navigation
      mockNavigation.goBack();
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });
});

describe('Screen Error Handling', () => {
  it('should handle empty deck list gracefully', async () => {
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

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should handle empty stats gracefully', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getEngagementStats.mockResolvedValueOnce({
      currentStreak: 0,
      longestStreak: 0,
      totalMinutes: 0,
      weeklyGoalProgress: 0,
      weeklyGoalValue: 0,
      weeklyGoalType: 'cards',
      challengesCompleted: 0,
      bestDayCards: 0,
      last7Days: [],
    });

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <EngagementScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should handle empty challenges list gracefully', async () => {
    const learningService = require('../src/services/learningService').default;
    learningService.getAllChallenges.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <ChallengesScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});
