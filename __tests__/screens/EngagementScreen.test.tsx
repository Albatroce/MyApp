import React from 'react';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { EngagementScreen } from '../../src/screens/EngagementScreen';

// --- Mocks ---

const mockGetEngagementStats = jest.fn();
const mockGetGlobalRetentionRate = jest.fn();
const mockGetReviewLoadForecast = jest.fn();
const mockGetRatingDistribution = jest.fn();
const mockGetReviewsByTimeOfDay = jest.fn();
const mockGetStatsByTag = jest.fn();
const mockGetCardsToReinforce = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getEngagementStats: () => mockGetEngagementStats(),
    getGlobalRetentionRate: () => mockGetGlobalRetentionRate(),
    getReviewLoadForecast: (...args: any[]) => mockGetReviewLoadForecast(...args),
    getRatingDistribution: () => mockGetRatingDistribution(),
    getReviewsByTimeOfDay: () => mockGetReviewsByTimeOfDay(),
    getStatsByTag: () => mockGetStatsByTag(),
    getCardsToReinforce: (...args: any[]) => mockGetCardsToReinforce(...args),
  },
}));

jest.mock('../../src/utils/streakLevels', () => ({
  getStreakLevel: jest.fn((streak: number) => ({
    level: streak > 0 ? 3 : 1,
    minDays: 0,
    maxDays: null,
    emoji: streak > 0 ? '🔥' : '❄️',
    color: streak > 0 ? '#ff9500' : '#999',
    verbatim: streak > 0 ? 'En feu !' : 'Commencez !',
  })),
}));

jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

// --- Mock data ---

const mockStats = {
  currentStreak: 5,
  longestStreak: 10,
  weeklyGoalProgress: 75,
  weeklyGoalValue: 20,
  weeklyGoalType: 'cards' as const,
  totalMinutes: 120,
  challengesCompleted: 3,
  bestDayCards: 25,
  bestDayDate: '2026-01-15',
  last7Days: [
    { date: '2026-02-03', cards: 10, minutes: 15 },
    { date: '2026-02-04', cards: 8, minutes: 12 },
    { date: '2026-02-05', cards: 15, minutes: 20 },
    { date: '2026-02-06', cards: 0, minutes: 0 },
    { date: '2026-02-07', cards: 12, minutes: 18 },
    { date: '2026-02-08', cards: 20, minutes: 25 },
    { date: '2026-02-09', cards: 5, minutes: 8 },
  ],
};

const mockRetentionData = {
  rate: 78,
  totalReviews: 150,
};

const mockForecastData = [
  { date: '2026-02-09', dueCards: 15 },
  { date: '2026-02-10', dueCards: 12 },
  { date: '2026-02-11', dueCards: 18 },
  { date: '2026-02-12', dueCards: 25 },
  { date: '2026-02-13', dueCards: 8 },
];

// --- Navigation mock ---

let focusCallback: (() => void) | null = null;
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  addListener: jest.fn((event: string, callback: () => void) => {
    if (event === 'focus') {
      focusCallback = callback;
    }
    return jest.fn(); // unsubscribe function
  }),
} as any;

const mockRoute = { params: {} } as any;

// --- Helper ---

const renderScreen = () =>
  render(<EngagementScreen navigation={mockNavigation} route={mockRoute} />);

// --- Tests ---

describe('EngagementScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    focusCallback = null;
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetEngagementStats.mockResolvedValue(mockStats);
    mockGetGlobalRetentionRate.mockResolvedValue(mockRetentionData);
    mockGetReviewLoadForecast.mockResolvedValue(mockForecastData);
    mockGetRatingDistribution.mockResolvedValue({ again: 5, hard: 10, good: 30, easy: 15 });
    mockGetReviewsByTimeOfDay.mockResolvedValue({ morning: 10, afternoon: 20, evening: 15, night: 5 });
    mockGetStatsByTag.mockResolvedValue([]);
    mockGetCardsToReinforce.mockResolvedValue([]);
  });

  // 1. Renders loading state initially
  it('should render loading state initially', () => {
    mockGetEngagementStats.mockImplementation(() => new Promise(() => {}));
    mockGetGlobalRetentionRate.mockImplementation(() => new Promise(() => {}));
    mockGetReviewLoadForecast.mockImplementation(() => new Promise(() => {}));
    mockGetRatingDistribution.mockImplementation(() => new Promise(() => {}));
    mockGetReviewsByTimeOfDay.mockImplementation(() => new Promise(() => {}));
    mockGetStatsByTag.mockImplementation(() => new Promise(() => {}));
    mockGetCardsToReinforce.mockImplementation(() => new Promise(() => {}));

    const { getByText } = renderScreen();

    expect(getByText('Chargement...')).toBeTruthy();
  });

  // 2. Shows engagement stats after loading
  it('should show engagement stats after loading', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Mon engagement')).toBeTruthy();
      expect(getByText(/5 jours/)).toBeTruthy();
    });
  });

  // 3. Shows empty state when stats are null (error case)
  it('should show empty state when stats are null', async () => {
    mockGetEngagementStats.mockResolvedValue(null);

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Aucune statistique disponible')).toBeTruthy();
      expect(getByText('Retour')).toBeTruthy();
    });
  });

  // 4. Displays streak value and emoji
  it('should display streak value and emoji', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText(/🔥 Streak actuel/)).toBeTruthy();
      expect(getByText('5 jours')).toBeTruthy();
      expect(getByText('En feu !')).toBeTruthy();
    });
  });

  // 5. Displays longest streak
  it('should display longest streak', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Meilleur streak: 10 jours')).toBeTruthy();
    });
  });

  // 6. Shows weekly goal progress bar when weeklyGoalValue > 0
  it('should show weekly goal progress bar when weeklyGoalValue > 0', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Objectif hebdomadaire')).toBeTruthy();
      expect(getByText(/75%/)).toBeTruthy();
    });
  });

  // 7. Hides weekly goal when weeklyGoalValue === 0
  it('should hide weekly goal when weeklyGoalValue is 0', async () => {
    mockGetEngagementStats.mockResolvedValue({
      ...mockStats,
      weeklyGoalValue: 0,
    });

    const { queryByText } = renderScreen();

    await waitFor(() => {
      expect(queryByText('Objectif hebdomadaire')).toBeNull();
    });
  });

  // 8. Shows retention card (E06-3) with rate and review count
  it('should show retention card with rate and review count', async () => {
    const { getByTestId, getByText } = renderScreen();

    await waitFor(() => {
      expect(getByTestId('retention-card')).toBeTruthy();
      expect(getByText('78%')).toBeTruthy();
      expect(getByText(/150 révisions analysées/)).toBeTruthy();
    });
  });

  // 9. Colors retention green when >= 70
  it('should color retention green when rate >= 70', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 78, totalReviews: 100 });

    const { getByText } = renderScreen();

    await waitFor(() => {
      const rateText = getByText('78%');
      expect(rateText.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#34c759' })])
      );
    });
  });

  // 10. Colors retention orange when >= 50 and < 70
  it('should color retention orange when rate >= 50 and < 70', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 55, totalReviews: 100 });

    const { getByText } = renderScreen();

    await waitFor(() => {
      const rateText = getByText('55%');
      expect(rateText.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#ff9500' })])
      );
    });
  });

  // 11. Colors retention red when < 50
  it('should color retention red when rate < 50', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 30, totalReviews: 100 });

    const { getByText } = renderScreen();

    await waitFor(() => {
      const rateText = getByText('30%');
      expect(rateText.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#ff3b30' })])
      );
    });
  });

  // 12. Hides retention card when totalReviews === 0
  it('should hide retention card when totalReviews is 0', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 0, totalReviews: 0 });

    const { queryByTestId } = renderScreen();

    await waitFor(() => {
      expect(queryByTestId('retention-card')).toBeNull();
    });
  });

  // 13. Shows forecast card (E06-5) with day labels
  it('should show forecast card with day labels', async () => {
    const { getByTestId, getAllByText } = renderScreen();

    await waitFor(() => {
      expect(getByTestId('forecast-card')).toBeTruthy();
      expect(getAllByText('cartes').length).toBeGreaterThan(0);
    });
  });

  // 14. Shows "Aujourd'hui" for first forecast day
  it('should show "Aujourd\'hui" for first forecast day', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText("Aujourd'hui")).toBeTruthy();
    });
  });

  // 15. Shows "Demain" for second forecast day
  it('should show "Demain" for second forecast day', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Demain')).toBeTruthy();
    });
  });

  // 16. Shows global stats: totalMinutes, weekly average, challengesCompleted
  it('should show global stats', async () => {
    const { getByText } = renderScreen();

    // Weekly average = (10+8+15+0+12+20+5) / 7 = 70/7 = 10.0
    await waitFor(() => {
      expect(getByText('Statistiques globales')).toBeTruthy();
      expect(getByText('120 min')).toBeTruthy();
      expect(getByText('10.0 cartes')).toBeTruthy();
      expect(getByText('3')).toBeTruthy();
    });
  });

  // 17. Shows best performance day
  it('should show best performance day', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText(/Meilleure performance/)).toBeTruthy();
      expect(getByText(/25 cartes/)).toBeTruthy();
    });
  });

  // 18. Shows 7-day heatmap cells
  it('should show 7-day heatmap cells', async () => {
    const { getByText, getAllByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('7 derniers jours')).toBeTruthy();
      // Check that card counts from last7Days are displayed in heatmap
      // Some values may appear multiple times in the screen (stats + heatmap)
      expect(getAllByText('10').length).toBeGreaterThan(0);
      expect(getAllByText('8').length).toBeGreaterThan(0);
      expect(getAllByText('15').length).toBeGreaterThan(0);
      expect(getAllByText('0').length).toBeGreaterThan(0);
      expect(getAllByText('12').length).toBeGreaterThan(0);
      expect(getAllByText('20').length).toBeGreaterThan(0);
    });
  });

  // 19. Navigates to Challenges
  it('should navigate to Challenges when button is pressed', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Voir les défis')).toBeTruthy();
    });

    fireEvent.press(getByText('Voir les défis'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('Challenges');
  });

  // 20. Navigates to Leeches
  it('should navigate to Leeches when button is pressed', async () => {
    const { getByTestId } = renderScreen();

    await waitFor(() => {
      expect(getByTestId('leeches-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('leeches-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('Leeches');
  });

  // 21. Navigates to CardSearch
  it('should navigate to CardSearch when button is pressed', async () => {
    const { getByTestId } = renderScreen();

    await waitFor(() => {
      expect(getByTestId('search-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('search-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CardSearch', {});
  });

  // 22. Goes back on back button
  it('should go back when back button is pressed', async () => {
    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Retour')).toBeTruthy();
    });

    fireEvent.press(getByText('Retour'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  // 22b. Goes back on empty state back button
  it('should go back when back button is pressed in empty state', async () => {
    mockGetEngagementStats.mockResolvedValue(null);

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Aucune statistique disponible')).toBeTruthy();
    });

    fireEvent.press(getByText('Retour'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  // 23. Reloads data on focus event
  it('should reload data on focus event', async () => {
    renderScreen();

    await waitFor(() => {
      expect(mockGetEngagementStats).toHaveBeenCalledTimes(1);
    });

    expect(mockNavigation.addListener).toHaveBeenCalledWith('focus', expect.any(Function));
    expect(focusCallback).not.toBeNull();

    // Reset mocks to track subsequent calls
    mockGetEngagementStats.mockClear();
    mockGetGlobalRetentionRate.mockClear();
    mockGetReviewLoadForecast.mockClear();
    mockGetRatingDistribution.mockClear();
    mockGetReviewsByTimeOfDay.mockClear();
    mockGetStatsByTag.mockClear();
    mockGetCardsToReinforce.mockClear();

    // Provide new resolved values for reload
    mockGetEngagementStats.mockResolvedValue({
      ...mockStats,
      currentStreak: 6,
    });
    mockGetGlobalRetentionRate.mockResolvedValue(mockRetentionData);
    mockGetReviewLoadForecast.mockResolvedValue(mockForecastData);
    mockGetRatingDistribution.mockResolvedValue({ again: 5, hard: 10, good: 30, easy: 15 });
    mockGetReviewsByTimeOfDay.mockResolvedValue({ morning: 10, afternoon: 20, evening: 15, night: 5 });
    mockGetStatsByTag.mockResolvedValue([]);
    mockGetCardsToReinforce.mockResolvedValue([]);

    // Trigger focus event
    await act(async () => {
      focusCallback!();
    });

    await waitFor(() => {
      expect(mockGetEngagementStats).toHaveBeenCalledTimes(1);
      expect(mockGetGlobalRetentionRate).toHaveBeenCalledTimes(1);
      expect(mockGetReviewLoadForecast).toHaveBeenCalledTimes(1);
    });
  });

  // 24. Handles error loading stats (shows Alert)
  it('should show alert when loading stats fails', async () => {
    mockGetEngagementStats.mockRejectedValue(new Error('Network error'));

    renderScreen();

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Impossible de charger les statistiques'
      );
    });
  });

  // Additional edge case tests

  it('should display singular "jour" for streak of 1', async () => {
    mockGetEngagementStats.mockResolvedValue({
      ...mockStats,
      currentStreak: 1,
    });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('1 jour')).toBeTruthy();
    });
  });

  it('should hide best performance when bestDayCards is 0', async () => {
    mockGetEngagementStats.mockResolvedValue({
      ...mockStats,
      bestDayCards: 0,
    });

    const { queryByText } = renderScreen();

    await waitFor(() => {
      expect(queryByText(/Meilleure performance/)).toBeNull();
    });
  });

  it('should hide forecast card when forecast is empty', async () => {
    mockGetReviewLoadForecast.mockResolvedValue([]);

    const { queryByTestId } = renderScreen();

    await waitFor(() => {
      expect(queryByTestId('forecast-card')).toBeNull();
    });
  });

  it('should hide retention card when retentionData is null', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue(null);

    const { queryByTestId } = renderScreen();

    await waitFor(() => {
      expect(queryByTestId('retention-card')).toBeNull();
    });
  });

  it('should call getReviewLoadForecast with 7 days', async () => {
    renderScreen();

    await waitFor(() => {
      expect(mockGetReviewLoadForecast).toHaveBeenCalledWith(7);
    });
  });

  it('should display weekly goal with time type correctly', async () => {
    mockGetEngagementStats.mockResolvedValue({
      ...mockStats,
      weeklyGoalType: 'time' as const,
      weeklyGoalValue: 60,
    });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText(/min\)/)).toBeTruthy();
    });
  });

  it('should show retention rate at exactly 70 as green', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 70, totalReviews: 50 });

    const { getByText } = renderScreen();

    await waitFor(() => {
      const rateText = getByText('70%');
      expect(rateText.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#34c759' })])
      );
    });
  });

  it('should show retention rate at exactly 50 as orange', async () => {
    mockGetGlobalRetentionRate.mockResolvedValue({ rate: 50, totalReviews: 50 });

    const { getByText } = renderScreen();

    await waitFor(() => {
      const rateText = getByText('50%');
      expect(rateText.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#ff9500' })])
      );
    });
  });
});
