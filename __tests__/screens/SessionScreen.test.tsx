import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { SessionScreen } from '../../src/screens/SessionScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  replace: jest.fn(),
} as any;

const mockRoute = { params: {} } as any;

const mockGetDueCards = jest.fn();
const mockGetNewCards = jest.fn();
const mockUpdateCardAfterReview = jest.fn();
const mockRecordSession = jest.fn();
const mockGetSettings = jest.fn();
const mockUpdateCard = jest.fn();
const mockCreateReview = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getDueCards: () => mockGetDueCards(),
    getNewCards: () => mockGetNewCards(),
    updateCardAfterReview: (...args: any[]) => mockUpdateCardAfterReview(...args),
    recordSession: (...args: any[]) => mockRecordSession(...args),
    getSettings: () => mockGetSettings(),
    updateCard: (...args: any[]) => mockUpdateCard(...args),
    createReview: (...args: any[]) => mockCreateReview(...args),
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

const mockDueCards = [
  {
    id: 'card-1',
    deckId: 'deck-1',
    question: 'What is React?',
    answer: 'A JavaScript library',
    status: 'review',
    stability: 1.5,
    difficulty: 2.5,
    interval: 1,
    nextDue: new Date().toISOString(),
    tags: [],
  },
  {
    id: 'card-2',
    deckId: 'deck-1',
    question: 'What is TypeScript?',
    answer: 'A typed superset of JavaScript',
    status: 'review',
    stability: 2.0,
    difficulty: 2.0,
    interval: 2,
    nextDue: new Date().toISOString(),
    tags: [],
  },
];

const mockNewCards = [
  {
    id: 'card-3',
    deckId: 'deck-1',
    question: 'What is Node.js?',
    answer: 'A JavaScript runtime',
    status: 'new',
    stability: 0.5,
    difficulty: 2.5,
    interval: 0,
    nextDue: new Date().toISOString(),
    tags: [],
  },
];

describe('SessionScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSettings.mockResolvedValue({
      maxReviewsPerDay: 20,
      maxNewPerDay: 10,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      weeklyGoalType: 'cards',
      weeklyGoalValue: 50,
      activeDays: [1, 2, 3, 4, 5],
      theme: 'light',
    });
    mockGetDueCards.mockResolvedValue(mockDueCards);
    mockGetNewCards.mockResolvedValue(mockNewCards);
    mockUpdateCardAfterReview.mockResolvedValue({});
    mockUpdateCard.mockResolvedValue({});
    mockCreateReview.mockResolvedValue({ id: 'review-1' });
  });

  it('should render empty state when no cards loaded yet', () => {
    // Initially cards is empty array
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Component shows empty state while waiting for cards
    expect(getByTestId('session-screen-empty')).toBeTruthy();
  });

  it('should load due and new cards on mount', async () => {
    render(<SessionScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetDueCards).toHaveBeenCalled();
      expect(mockGetNewCards).toHaveBeenCalled();
    });
  });

  it('should display first card after loading', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('card-question')).toBeTruthy();
    });
  });

  it('should show reveal answer button', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });
  });

  it('should reveal answer when button is pressed', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('card-answer')).toBeTruthy();
      expect(getByTestId('rating-buttons')).toBeTruthy();
    });
  });

  it('should show rating buttons after revealing answer', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-again')).toBeTruthy();
      expect(getByTestId('rating-hard')).toBeTruthy();
      expect(getByTestId('rating-good')).toBeTruthy();
      expect(getByTestId('rating-easy')).toBeTruthy();
    });
  });

  it('should handle "again" rating', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-again')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('rating-again'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalledWith(
        'card-1',
        expect.objectContaining({
          stability: expect.any(Number),
          difficulty: expect.any(Number),
        })
      );
      expect(mockCreateReview).toHaveBeenCalledWith(
        expect.objectContaining({
          cardId: 'card-1',
          rating: 'again',
        })
      );
    });
  });

  it('should handle "hard" rating', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-hard')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('rating-hard'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalled();
      expect(mockCreateReview).toHaveBeenCalledWith(
        expect.objectContaining({
          cardId: 'card-1',
          rating: 'hard',
        })
      );
    });
  });

  it('should handle "good" rating', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-good')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('rating-good'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalled();
      expect(mockCreateReview).toHaveBeenCalledWith(
        expect.objectContaining({
          cardId: 'card-1',
          rating: 'good',
        })
      );
    });
  });

  it('should handle "easy" rating', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-easy')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('rating-easy'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalled();
      expect(mockCreateReview).toHaveBeenCalledWith(
        expect.objectContaining({
          cardId: 'card-1',
          rating: 'easy',
        })
      );
    });
  });

  it('should display progress indicator', async () => {
    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('session-progress')).toBeTruthy();
    });
  });

  it('should show no cards message when no cards available', async () => {
    mockGetDueCards.mockResolvedValueOnce([]);
    mockGetNewCards.mockResolvedValueOnce([]);

    const { getByText } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Aucune carte à réviser')).toBeTruthy();
    });
  });

  it('should navigate to summary after all cards reviewed', async () => {
    mockGetDueCards.mockResolvedValueOnce([mockDueCards[0]]);
    mockGetNewCards.mockResolvedValueOnce([]);

    const { getByTestId } = render(
      <SessionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('reveal-answer-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('reveal-answer-button'));

    await waitFor(() => {
      expect(getByTestId('rating-good')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('rating-good'));
    });

    await waitFor(() => {
      expect(mockNavigation.navigate).toHaveBeenCalledWith(
        'SessionSummary',
        expect.objectContaining({
          stats: expect.any(Object),
        })
      );
    });
  });
});
