import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { SessionSummaryScreen } from '../../src/screens/SessionSummaryScreen';

const mockRecordSession = jest.fn();
const mockGetAllChallenges = jest.fn();
const mockGetCurrentStreak = jest.fn();
const mockGetWeeklyGoalProgress = jest.fn();
const mockUpdateChallengeProgress = jest.fn();
const mockGetCardById = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    recordSession: (...args: any[]) => mockRecordSession(...args),
    getAllChallenges: () => mockGetAllChallenges(),
    getCurrentStreak: () => mockGetCurrentStreak(),
    getWeeklyGoalProgress: () => mockGetWeeklyGoalProgress(),
    updateChallengeProgress: (...args: any[]) => mockUpdateChallengeProgress(...args),
    getCardById: (...args: any[]) => mockGetCardById(...args),
  },
}));

jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  replace: jest.fn(),
} as any;

const createMockRoute = (statsOverrides: Record<string, any> = {}) => ({
  params: {
    stats: {
      again: 2,
      hard: 3,
      good: 8,
      easy: 5,
      totalCards: 18,
      timeSpent: 720,
      failedCardIds: [],
      ...statsOverrides,
    },
  },
  key: 'session-summary-key',
  name: 'SessionSummary' as const,
});

const mockFailedCards = [
  {
    id: 'card-fail-1',
    deckId: 'deck-1',
    question: 'What is TypeScript?',
    answer: 'A typed superset of JavaScript',
    tags: [],
    status: 'learning' as const,
    stability: 0.5,
    difficulty: 3.0,
    interval: 1,
    nextDue: '2026-02-10T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-02-09T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
  {
    id: 'card-fail-2',
    deckId: 'deck-1',
    question: 'What is JSX?',
    answer: 'A syntax extension for JavaScript',
    tags: [],
    status: 'learning' as const,
    stability: 0.3,
    difficulty: 3.5,
    interval: 1,
    nextDue: '2026-02-10T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-02-09T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
];

describe('SessionSummaryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRecordSession.mockResolvedValue(undefined);
    mockGetAllChallenges.mockResolvedValue([]);
    mockGetCurrentStreak.mockResolvedValue(3);
    mockGetWeeklyGoalProgress.mockResolvedValue({ type: 'cards', progress: 10 });
    mockUpdateChallengeProgress.mockResolvedValue(undefined);
    mockGetCardById.mockImplementation((id: string) => {
      const card = mockFailedCards.find(c => c.id === id);
      return Promise.resolve(card || null);
    });
  });

  // 1. Renders without crashing
  it('should render without crashing', async () => {
    const route = createMockRoute();

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );
  });

  // 2. Displays correct stats (totalCards, success rate)
  it('should display correct totalCards and success rate', async () => {
    const route = createMockRoute({ good: 8, easy: 5, totalCards: 18 });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // totalCards = 18
      expect(getByText('18')).toBeTruthy();

      // success rate = ((8 + 5) / 18) * 100 = 72.2%
      expect(getByText('72.2%')).toBeTruthy();
    });
  });

  // 3. Shows time spent when > 0
  it('should show time spent when timeSpent is greater than 0', async () => {
    const route = createMockRoute({ timeSpent: 720 }); // 720 seconds = 12 min

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('12 min')).toBeTruthy();
      expect(getByText('Temps pass\u00e9 :')).toBeTruthy();
    });
  });

  // 4. Hides time spent when 0
  it('should hide time spent when timeSpent is 0', async () => {
    const route = createMockRoute({ timeSpent: 0 });

    const { queryByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(queryByText('Temps pass\u00e9 :')).toBeNull();
    });
  });

  // 5. Shows correct rating distribution (again, hard, good, easy counts)
  it('should show correct rating distribution counts', async () => {
    const route = createMockRoute({ again: 2, hard: 3, good: 8, easy: 5 });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // Check rating labels exist
      expect(getByText('Again')).toBeTruthy();
      expect(getByText('Hard')).toBeTruthy();
      expect(getByText('Good')).toBeTruthy();
      expect(getByText('Easy')).toBeTruthy();

      // Check rating counts: again=2, hard=3, good=8, easy=5
      expect(getByText('2')).toBeTruthy();
      expect(getByText('3')).toBeTruthy();
      expect(getByText('8')).toBeTruthy();
      expect(getByText('5')).toBeTruthy();
    });
  });

  // 6. Calculates correct success rate
  it('should calculate correct success rate for various inputs', async () => {
    // Case: 3 good + 7 easy out of 20 = 50.0%
    const route = createMockRoute({ good: 3, easy: 7, totalCards: 20 });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('50.0%')).toBeTruthy();
    });
  });

  // 7. Shows "Voir les erreurs" button when failedCardIds present
  it('should show "Voir les erreurs" button when failedCardIds are present', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { getByTestId, getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      const errorsButton = getByTestId('show-errors-button');
      expect(errorsButton).toBeTruthy();
      expect(getByText('Voir les erreurs (2)')).toBeTruthy();
    });
  });

  // 8. Hides "Voir les erreurs" button when no failed cards
  it('should hide "Voir les erreurs" button when no failedCardIds', async () => {
    const route = createMockRoute({ failedCardIds: [] });

    const { queryByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(queryByTestId('show-errors-button')).toBeNull();
    });
  });

  // 9. Toggles error list visibility on button press
  it('should toggle error list visibility on button press', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { queryByTestId, getByTestId, getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // Initially, errors list is not shown
    await waitFor(() => {
      expect(queryByTestId('errors-list')).toBeNull();
    });

    // Press button to show errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    // Button text should change to "Masquer les erreurs"
    await waitFor(() => {
      expect(getByText('Masquer les erreurs')).toBeTruthy();
    });

    // Press button again to hide errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(getByText('Voir les erreurs (2)')).toBeTruthy();
    });
  });

  // 10. Loads failed cards when showing errors
  it('should load failed cards when showing errors', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { getByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // Press to show errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(mockGetCardById).toHaveBeenCalledWith('card-fail-1');
      expect(mockGetCardById).toHaveBeenCalledWith('card-fail-2');
    });

    // Errors list should be visible with loaded cards
    await waitFor(() => {
      expect(getByTestId('errors-list')).toBeTruthy();
    });
  });

  // 11. Navigates to CardDetail when error card pressed
  it('should navigate to CardDetail when error card is pressed', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { getByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // Show errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(getByTestId('error-card-card-fail-1')).toBeTruthy();
    });

    // Press on first failed card
    await act(async () => {
      fireEvent.press(getByTestId('error-card-card-fail-1'));
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CardDetail', {
      cardId: 'card-fail-1',
    });
  });

  // 12. Shows correct failed card question/answer
  it('should show correct failed card question and answer', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { getByTestId, getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // Show errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(getByText('What is TypeScript?')).toBeTruthy();
      expect(getByText('A typed superset of JavaScript')).toBeTruthy();
      expect(getByText('What is JSX?')).toBeTruthy();
      expect(getByText('A syntax extension for JavaScript')).toBeTruthy();
    });
  });

  // 13. Records session on mount via learningService.recordSession
  it('should record session on mount via learningService.recordSession', async () => {
    const route = createMockRoute({ totalCards: 18, timeSpent: 720 });

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(mockRecordSession).toHaveBeenCalledWith(18, 720, 5);
    });
  });

  // 14. Updates active challenges on mount
  it('should update active challenges on mount', async () => {
    const mockChallenges = [
      {
        id: 'challenge-1',
        type: 'streak',
        target: 7,
        description: '7-day streak',
        active: true,
        progress: 2,
        completed: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'challenge-2',
        type: 'cards',
        target: 50,
        description: 'Review 50 cards',
        active: true,
        progress: 10,
        completed: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'challenge-3',
        type: 'streak',
        target: 3,
        description: '3-day streak',
        active: true,
        progress: 3,
        completed: true, // Already completed, should be filtered out
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'challenge-4',
        type: 'time',
        target: 60,
        description: '60 min total',
        active: false, // Inactive, should be filtered out
        progress: 0,
        completed: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    mockGetAllChallenges.mockResolvedValue(mockChallenges);
    mockGetCurrentStreak.mockResolvedValue(5);
    mockGetWeeklyGoalProgress.mockResolvedValue({ type: 'cards', progress: 25 });

    const route = createMockRoute();

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(mockGetAllChallenges).toHaveBeenCalled();
    });

    // Streak challenge should fetch current streak and update
    await waitFor(() => {
      expect(mockGetCurrentStreak).toHaveBeenCalled();
      expect(mockUpdateChallengeProgress).toHaveBeenCalledWith('challenge-1', 5);
    });

    // Cards challenge should fetch weekly goal progress and update
    await waitFor(() => {
      expect(mockGetWeeklyGoalProgress).toHaveBeenCalled();
      expect(mockUpdateChallengeProgress).toHaveBeenCalledWith('challenge-2', 25);
    });

    // Completed challenge (challenge-3) should NOT be updated
    expect(mockUpdateChallengeProgress).not.toHaveBeenCalledWith(
      'challenge-3',
      expect.anything()
    );

    // Inactive challenge (challenge-4) should NOT be updated
    expect(mockUpdateChallengeProgress).not.toHaveBeenCalledWith(
      'challenge-4',
      expect.anything()
    );
  });

  // 15. Navigates to Home when "Retour" button pressed
  it('should navigate to Home when "Retour" button is pressed', async () => {
    const route = createMockRoute();

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText("Retour \u00e0 l'accueil")).toBeTruthy();
    });

    const retourButton = getByText("Retour \u00e0 l'accueil");

    await act(async () => {
      fireEvent.press(retourButton);
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('Home');
  });

  // 16. Handles empty stats (0 cards)
  it('should handle empty stats with 0 cards', async () => {
    const route = createMockRoute({
      again: 0,
      hard: 0,
      good: 0,
      easy: 0,
      totalCards: 0,
      timeSpent: 0,
      failedCardIds: [],
    });

    const { getByText, queryByText, queryByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // Success rate should be 0.0% when totalCards is 0
      expect(getByText('0.0%')).toBeTruthy();

      // Title should still render
      expect(getByText('Session termin\u00e9e !')).toBeTruthy();

      // Time spent should be hidden
      expect(queryByText('Temps pass\u00e9 :')).toBeNull();

      // No errors button
      expect(queryByTestId('show-errors-button')).toBeNull();
    });
  });

  // 17. Shows correct pluralization in success text
  it('should show correct pluralization when goodPlusEasy is 1 (singular)', async () => {
    const route = createMockRoute({
      again: 1,
      hard: 0,
      good: 1,
      easy: 0,
      totalCards: 2,
    });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // goodPlusEasy = 1 => singular: "1 carte r\u00e9ussie sur 2"
      expect(getByText('1 carte r\u00e9ussie sur 2')).toBeTruthy();
    });
  });

  it('should show correct pluralization when goodPlusEasy is more than 1 (plural)', async () => {
    const route = createMockRoute({
      again: 2,
      hard: 3,
      good: 8,
      easy: 5,
      totalCards: 18,
    });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // goodPlusEasy = 13 => plural: "13 cartes r\u00e9ussies sur 18"
      expect(getByText('13 cartes r\u00e9ussies sur 18')).toBeTruthy();
    });
  });

  it('should show correct pluralization when goodPlusEasy is 0 (plural)', async () => {
    const route = createMockRoute({
      again: 3,
      hard: 2,
      good: 0,
      easy: 0,
      totalCards: 5,
    });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // goodPlusEasy = 0 => singular in French: "0 carte réussie sur 5"
      expect(getByText('0 carte r\u00e9ussie sur 5')).toBeTruthy();
    });
  });

  // 18. Handles error in recordSession gracefully
  it('should handle error in recordSession gracefully', async () => {
    const { uiLogger } = require('../../src/utils/logger');
    mockRecordSession.mockRejectedValue(new Error('Network error'));

    const route = createMockRoute();

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(mockRecordSession).toHaveBeenCalled();
      expect(uiLogger.error).toHaveBeenCalledWith(
        'Error recording session:',
        expect.any(Error)
      );
    });
  });

  // Additional edge case: handles error in getAllChallenges gracefully
  it('should handle error in getAllChallenges gracefully', async () => {
    const { uiLogger } = require('../../src/utils/logger');
    mockRecordSession.mockResolvedValue(undefined);
    mockGetAllChallenges.mockRejectedValue(new Error('Challenge fetch failed'));

    const route = createMockRoute();

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(uiLogger.error).toHaveBeenCalledWith(
        'Error recording session:',
        expect.any(Error)
      );
    });
  });

  // Additional: time display rounding
  it('should display correctly rounded time in minutes', async () => {
    // 150 seconds = 2.5 min => Math.round = 3 min (actually 2.5 rounds to 2 in JS)
    // Wait -- Math.round(150/60) = Math.round(2.5) = 3 in JS (banker's rounding not used)
    // Actually in JS, Math.round(2.5) = 3
    const route = createMockRoute({ timeSpent: 150 });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('3 min')).toBeTruthy();
    });
  });

  // Additional: timeSpent defaults to 0 when not provided
  it('should handle missing timeSpent by defaulting to 0', async () => {
    const route = {
      params: {
        stats: {
          again: 1,
          hard: 1,
          good: 1,
          easy: 1,
          totalCards: 4,
          // timeSpent not provided, defaults to 0
        },
      },
      key: 'session-summary-key',
      name: 'SessionSummary' as const,
    };

    const { queryByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      // Time spent row should not be shown
      expect(queryByText('Temps pass\u00e9 :')).toBeNull();
    });
  });

  // Additional: failedCardIds defaults to empty when not provided
  it('should handle missing failedCardIds by defaulting to empty array', async () => {
    const route = {
      params: {
        stats: {
          again: 1,
          hard: 1,
          good: 1,
          easy: 1,
          totalCards: 4,
          timeSpent: 60,
          // failedCardIds not provided, defaults to []
        },
      },
      key: 'session-summary-key',
      name: 'SessionSummary' as const,
    };

    const { queryByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(queryByTestId('show-errors-button')).toBeNull();
    });
  });

  // Additional: challenge of type 'cards' with non-matching weekly progress type
  it('should not update cards challenge when weekly progress type does not match', async () => {
    const mockChallenges = [
      {
        id: 'challenge-cards',
        type: 'cards',
        target: 50,
        description: 'Review 50 cards',
        active: true,
        progress: 10,
        completed: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    mockGetAllChallenges.mockResolvedValue(mockChallenges);
    mockGetWeeklyGoalProgress.mockResolvedValue({ type: 'time', progress: 30 });

    const route = createMockRoute();

    render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(mockGetWeeklyGoalProgress).toHaveBeenCalled();
    });

    // Progress should remain 10 (original) since weekly type is 'time', not 'cards'
    await waitFor(() => {
      expect(mockUpdateChallengeProgress).toHaveBeenCalledWith('challenge-cards', 10);
    });
  });

  // Additional: error loading failed cards
  it('should handle error when loading failed cards gracefully', async () => {
    const { uiLogger } = require('../../src/utils/logger');
    mockGetCardById.mockRejectedValue(new Error('Card fetch failed'));

    const route = createMockRoute({
      failedCardIds: ['card-fail-1'],
    });

    const { getByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // Press to show errors (this triggers loadFailedCards)
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(uiLogger.error).toHaveBeenCalledWith(
        'Error loading failed cards:',
        expect.any(Error)
      );
    });
  });

  // Additional: renders screen title
  it('should display the session completion title', async () => {
    const route = createMockRoute();

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('Session termin\u00e9e !')).toBeTruthy();
      expect(getByText('R\u00e9sum\u00e9 de la session')).toBeTruthy();
    });
  });

  // Additional: renders "Cartes r\u00e9vis\u00e9es" label
  it('should display the "Cartes r\u00e9vis\u00e9es" label', async () => {
    const route = createMockRoute();

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('Cartes r\u00e9vis\u00e9es :')).toBeTruthy();
      expect(getByText('Taux de succ\u00e8s :')).toBeTruthy();
    });
  });

  // Additional: does not load cards a second time when toggling errors off and on again
  it('should not reload failed cards when toggling errors off and on again', async () => {
    const route = createMockRoute({
      failedCardIds: ['card-fail-1', 'card-fail-2'],
    });

    const { getByTestId } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    // First toggle: show errors (triggers load)
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    await waitFor(() => {
      expect(mockGetCardById).toHaveBeenCalledTimes(2);
    });

    // Second toggle: hide errors
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    // Third toggle: show errors again (should NOT reload since cards are already loaded)
    await act(async () => {
      fireEvent.press(getByTestId('show-errors-button'));
    });

    // getCardById should still only have been called 2 times (not 4)
    expect(mockGetCardById).toHaveBeenCalledTimes(2);
  });

  // Additional: 100% success rate
  it('should show 100.0% success rate when all cards are good or easy', async () => {
    const route = createMockRoute({
      again: 0,
      hard: 0,
      good: 6,
      easy: 4,
      totalCards: 10,
    });

    const { getByText } = render(
      <SessionSummaryScreen navigation={mockNavigation} route={route as any} />
    );

    await waitFor(() => {
      expect(getByText('100.0%')).toBeTruthy();
      expect(getByText('10 cartes r\u00e9ussies sur 10')).toBeTruthy();
    });
  });
});
