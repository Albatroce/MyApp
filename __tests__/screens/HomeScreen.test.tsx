import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { HomeScreen } from '../../src/screens/HomeScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn((event, callback) => {
    // Store callback for testing focus events
    if (event === 'focus') {
      mockFocusCallback = callback;
    }
    return jest.fn(); // Return unsubscribe function
  }),
} as any;

const mockRoute = { params: {} } as any;

let mockFocusCallback: (() => void) | null = null;

const mockGetAllDecks = jest.fn();
const mockGetCurrentStreak = jest.fn();
const mockGetWeeklyGoalProgress = jest.fn();
const mockGetSettings = jest.fn();
const mockDeleteDeck = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getAllDecks: () => mockGetAllDecks(),
    getCurrentStreak: () => mockGetCurrentStreak(),
    getWeeklyGoalProgress: () => mockGetWeeklyGoalProgress(),
    getSettings: () => mockGetSettings(),
    deleteDeck: (...args: any[]) => mockDeleteDeck(...args),
  },
}));

jest.mock('../../src/contexts/AuthContext', () => ({
  useAuth: () => ({
    state: { user: null, session: null, isLoading: false, isAuthenticated: false, isOfflineMode: true },
    signInWithEmail: jest.fn(),
    signUpWithEmail: jest.fn(),
    signOut: jest.fn(),
    resetPassword: jest.fn(),
    skipAuth: jest.fn(),
  }),
}));

jest.mock('../../src/contexts/SyncContext', () => ({
  useSync: () => ({
    state: { isSyncing: false, lastSyncAt: null, lastSyncResult: null, pendingChanges: 0 },
    triggerSync: jest.fn(),
    fullSync: jest.fn(),
  }),
}));

jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

jest.mock('../../src/utils/streakLevels', () => ({
  getStreakLevel: (streak: number) => {
    if (streak === 0) return { emoji: '🌱', verbatim: 'Commencez votre streak!', color: '#808080' };
    if (streak < 7) return { emoji: '🔥', verbatim: 'Bon début!', color: '#FF6B35' };
    return { emoji: '⭐', verbatim: 'Excellent!', color: '#FFD700' };
  },
}));

const mockDecks = [
  { id: 'deck-1', name: 'Deck 1', description: 'Description 1', tags: ['tag1', 'tag2'] },
  { id: 'deck-2', name: 'Deck 2', description: '', tags: [] },
];

const mockSettings = {
  maxReviewsPerDay: 20,
  maxNewPerDay: 10,
  defaultSessionMode: 'complete',
  activeDays: [1, 2, 3, 4, 5],
};

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockGetCurrentStreak.mockResolvedValue(5);
    mockGetWeeklyGoalProgress.mockResolvedValue({ progress: 25, value: 50, type: 'cards' });
    mockGetSettings.mockResolvedValue(mockSettings);
    mockDeleteDeck.mockResolvedValue(true);
    mockFocusCallback = null;
  });

  it('should render the home screen', async () => {
    const { getByTestId, getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
      expect(getByText('Mes Decks')).toBeTruthy();
    });
  });

  it('should load decks on mount', async () => {
    render(<HomeScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should load engagement stats on mount', async () => {
    render(<HomeScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetCurrentStreak).toHaveBeenCalled();
      expect(mockGetWeeklyGoalProgress).toHaveBeenCalled();
    });
  });

  it('should display decks list', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Deck 1')).toBeTruthy();
      expect(getByText('Deck 2')).toBeTruthy();
    });
  });

  it('should display deck description', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Description 1')).toBeTruthy();
      expect(getByText('Aucune description')).toBeTruthy();
    });
  });

  it('should display deck tags', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Tags: tag1, tag2')).toBeTruthy();
      expect(getByText('Tags: Aucun')).toBeTruthy();
    });
  });

  it('should display empty state when no decks', async () => {
    mockGetAllDecks.mockResolvedValue([]);

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('empty-decks-message')).toBeTruthy();
    });
  });

  it('should navigate to DeckDetail when deck is pressed', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Deck 1')).toBeTruthy();
    });

    fireEvent.press(getByText('Deck 1'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('DeckDetail', { deckId: 'deck-1' });
  });

  it('should show delete confirmation when delete is pressed', async () => {
    const { getAllByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Suppr')[0]).toBeTruthy();
    });

    fireEvent.press(getAllByText('Suppr')[0]);

    expect(Alert.alert).toHaveBeenCalledWith(
      'Supprimer le deck',
      'Êtes-vous sûr de vouloir supprimer "Deck 1" ?',
      expect.any(Array)
    );
  });

  it('should delete deck when confirmed', async () => {
    let deleteCallback: (() => void) | undefined;
    jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (title === 'Supprimer le deck' && buttons) {
        deleteCallback = buttons[1]?.onPress;
      }
    });

    const { getAllByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Suppr')[0]).toBeTruthy();
    });

    fireEvent.press(getAllByText('Suppr')[0]);

    if (deleteCallback) {
      const callback = deleteCallback;
      await act(async () => {
        await callback();
      });
    }

    await waitFor(() => {
      expect(mockDeleteDeck).toHaveBeenCalledWith('deck-1');
    });
  });

  it('should navigate to CreateDeck', async () => {
    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-deck-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('create-deck-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CreateDeck');
  });

  it('should navigate to Session with complete mode', async () => {
    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('start-session-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('start-session-button'));
    });

    await waitFor(() => {
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Session', {
        mode: 'complete',
        maxCards: undefined,
      });
    });
  });

  it('should navigate to Session with timeboxed mode', async () => {
    mockGetSettings.mockResolvedValue({ ...mockSettings, defaultSessionMode: 'timeboxed' });

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('start-session-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('start-session-button'));
    });

    await waitFor(() => {
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Session', {
        mode: 'timeboxed',
        maxCards: 10,
      });
    });
  });

  it('should navigate to Settings', async () => {
    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('settings-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('settings-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('Settings');
  });

  it('should navigate to Engagement', async () => {
    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('engagement-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('engagement-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('Engagement');
  });

  it('should display streak section', async () => {
    const { getByTestId, getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('streak-section')).toBeTruthy();
      expect(getByTestId('streak-count')).toBeTruthy();
      expect(getByText('5 jours')).toBeTruthy();
    });
  });

  it('should display singular "jour" for streak of 1', async () => {
    mockGetCurrentStreak.mockResolvedValue(1);

    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('1 jour')).toBeTruthy();
    });
  });

  it('should display streak emoji and verbatim', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('🔥')).toBeTruthy();
      expect(getByText('Bon début!')).toBeTruthy();
    });
  });

  it('should display weekly goal progress', async () => {
    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Objectif hebdo: 25 / 50 cartes')).toBeTruthy();
    });
  });

  it('should display weekly goal progress for time type', async () => {
    mockGetWeeklyGoalProgress.mockResolvedValue({ progress: 30, value: 60, type: 'time' });

    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Objectif hebdo: 30 / 60 min')).toBeTruthy();
    });
  });

  it('should display message when close to weekly goal (80%+)', async () => {
    mockGetWeeklyGoalProgress.mockResolvedValue({ progress: 45, value: 50, type: 'cards' });

    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/Tu es à 90% de ton objectif hebdo/)).toBeTruthy();
    });
  });

  it('should not display weekly goal when value is 0', async () => {
    mockGetWeeklyGoalProgress.mockResolvedValue({ progress: 0, value: 0, type: 'cards' });

    const { queryByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(queryByText(/Objectif hebdo/)).toBeNull();
    });
  });

  it('should refresh data on focus', async () => {
    render(<HomeScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalledTimes(1);
    });

    // Simulate focus event
    if (mockFocusCallback) {
      await act(async () => {
        mockFocusCallback!();
      });
    }

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalledTimes(2);
    });
  });

  it('should handle streak loading with non-number value', async () => {
    mockGetCurrentStreak.mockResolvedValue(null);

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
    });
  });

  it('should handle weekly progress with invalid data', async () => {
    mockGetWeeklyGoalProgress.mockResolvedValue(null);

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
    });
  });

  it('should handle engagement stats error', async () => {
    mockGetCurrentStreak.mockRejectedValueOnce(new Error('Stats error'));

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
    });
  });

  it('should handle settings loading error in engagement stats', async () => {
    mockGetSettings.mockRejectedValue(new Error('Settings error'));

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
    });
  });

  it('should log next active day when today is not active', async () => {
    // Set today to Sunday (0) which is not in activeDays [1,2,3,4,5]
    const mockDate = new Date('2024-01-07T12:00:00'); // Sunday
    jest.spyOn(global, 'Date').mockImplementation(() => mockDate as unknown as Date);

    render(<HomeScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSettings).toHaveBeenCalled();
    });

    jest.restoreAllMocks();
  });

  it('should handle empty active days', async () => {
    mockGetSettings.mockResolvedValue({ ...mockSettings, activeDays: [] });

    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('home-screen')).toBeTruthy();
    });
  });

  it('should display zero streak', async () => {
    mockGetCurrentStreak.mockResolvedValue(0);

    const { getByText } = render(
      <HomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('0 jour')).toBeTruthy();
      expect(getByText('🌱')).toBeTruthy();
    });
  });
});
