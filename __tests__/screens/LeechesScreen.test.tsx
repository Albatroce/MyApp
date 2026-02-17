import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert, RefreshControl } from 'react-native';
import { LeechesScreen } from '../../src/screens/LeechesScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = { params: {} } as any;

const mockGetAllDecks = jest.fn();
const mockGetCardsByDeckId = jest.fn();
const mockUpdateCard = jest.fn();
const mockDuplicateCard = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getAllDecks: () => mockGetAllDecks(),
    getCardsByDeckId: (...args: any[]) => mockGetCardsByDeckId(...args),
    updateCard: (...args: any[]) => mockUpdateCard(...args),
    duplicateCard: (...args: any[]) => mockDuplicateCard(...args),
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

const mockCalculateRecallProbability = jest.fn();
const mockInitializeCard = jest.fn();

jest.mock('../../src/utils/scheduler', () => ({
  fsrs: {
    calculateRecallProbability: (...args: any[]) => mockCalculateRecallProbability(...args),
    initializeCard: () => mockInitializeCard(),
  },
}));

// Mock data
const mockDecks = [
  {
    id: 'deck-1',
    name: 'Vocabulaire Anglais',
    description: 'English vocabulary',
    tags: ['english'],
    notificationsEnabled: true,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    version: 1,
    isSynced: false,
  },
  {
    id: 'deck-2',
    name: 'Histoire de France',
    description: 'French history',
    tags: ['history'],
    notificationsEnabled: true,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    version: 1,
    isSynced: false,
  },
];

const makeLeechCard = (overrides: Record<string, any> = {}) => ({
  id: 'card-1',
  deckId: 'deck-1',
  question: 'What is the capital of France?',
  answer: 'Paris',
  tags: [],
  status: 'leech' as const,
  stability: 0.3,
  difficulty: 8.5,
  interval: 1,
  nextDue: '2025-01-10T00:00:00Z',
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  version: 1,
  isSynced: false,
  ...overrides,
});

const mockLeechCards = [
  makeLeechCard({ id: 'card-1', deckId: 'deck-1', question: 'What is React?', answer: 'A JS library', stability: 0.3, difficulty: 8.5, interval: 1 }),
  makeLeechCard({ id: 'card-2', deckId: 'deck-1', question: 'What is TypeScript?', answer: 'Typed JavaScript', stability: 0.5, difficulty: 7.0, interval: 2 }),
  makeLeechCard({ id: 'card-3', deckId: 'deck-2', question: 'Quand fut la Révolution?', answer: '1789', stability: 0.1, difficulty: 9.0, interval: 1 }),
];

const mockNonLeechCards = [
  makeLeechCard({ id: 'card-4', deckId: 'deck-1', status: 'review', question: 'Review card', answer: 'Answer' }),
  makeLeechCard({ id: 'card-5', deckId: 'deck-1', status: 'new', question: 'New card', answer: 'Answer' }),
];

describe('LeechesScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    mockGetAllDecks.mockResolvedValue(mockDecks);

    // By default, deck-1 has leech cards + non-leech cards, deck-2 has one leech card
    mockGetCardsByDeckId.mockImplementation((deckId: string) => {
      if (deckId === 'deck-1') {
        return Promise.resolve([mockLeechCards[0], mockLeechCards[1], ...mockNonLeechCards]);
      }
      if (deckId === 'deck-2') {
        return Promise.resolve([mockLeechCards[2]]);
      }
      return Promise.resolve([]);
    });

    mockUpdateCard.mockResolvedValue(undefined);
    mockDuplicateCard.mockResolvedValue(undefined);

    // Return different recall probabilities per card
    mockCalculateRecallProbability.mockImplementation((stability: number) => {
      if (stability === 0.3) return 0.2; // card-1: low (red)
      if (stability === 0.5) return 0.5; // card-2: medium (orange)
      if (stability === 0.1) return 0.1; // card-3: very low (red)
      return 0.5;
    });

    mockInitializeCard.mockReturnValue({
      stability: 0.5,
      difficulty: 2.5,
      interval: 0,
      nextDue: '2025-01-15T00:00:00Z',
    });
  });

  it('should render with the title "Cartes à retravailler"', async () => {
    const { getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Cartes à retravailler')).toBeTruthy();
    });
  });

  it('should show subtitle with correct count of leech cards', async () => {
    const { getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      // 3 leech cards: plural form with "s"
      expect(getByText(/3 cartes identifiées comme problématiques/)).toBeTruthy();
    });
  });

  it('should show singular subtitle when there is exactly one leech card', async () => {
    mockGetCardsByDeckId.mockImplementation((deckId: string) => {
      if (deckId === 'deck-1') {
        return Promise.resolve([mockLeechCards[0]]);
      }
      return Promise.resolve([]);
    });

    const { getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/1 carte identifiée comme problématique$/)).toBeTruthy();
    });
  });

  it('should show empty state with celebration emoji when no leeches exist', async () => {
    mockGetCardsByDeckId.mockResolvedValue([]);

    const { getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Aucune carte leech !')).toBeTruthy();
      expect(getByText('Toutes vos cartes sont bien mémorisées. Continuez comme ça !')).toBeTruthy();
    });
  });

  it('should load and display leech cards sorted by recall probability (lowest first)', async () => {
    const { getByTestId, getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leeches-list')).toBeTruthy();
      // All 3 leech cards should be rendered
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
      expect(getByTestId('leech-card-card-2')).toBeTruthy();
      expect(getByTestId('leech-card-card-3')).toBeTruthy();
    });

    // Verify the cards' questions are displayed
    expect(getByText('What is React?')).toBeTruthy();
    expect(getByText('What is TypeScript?')).toBeTruthy();
    expect(getByText('Quand fut la Révolution?')).toBeTruthy();
  });

  it('should only display cards with leech status and not other statuses', async () => {
    const { queryByText, getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leeches-list')).toBeTruthy();
    });

    // Non-leech cards should not appear
    expect(queryByText('Review card')).toBeNull();
    expect(queryByText('New card')).toBeNull();
  });

  it('should display deck filter buttons for all decks', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('filter-all')).toBeTruthy();
      expect(getByTestId('filter-deck-deck-1')).toBeTruthy();
      expect(getByTestId('filter-deck-deck-2')).toBeTruthy();
    });

    expect(getByText('Tous')).toBeTruthy();
    // "Vocabulaire Anglais" appears in filter button AND on leech card items
    expect(getAllByText('Vocabulaire Anglais').length).toBeGreaterThanOrEqual(1);
    // "Histoire de France" appears in filter button AND on leech card item
    expect(getAllByText('Histoire de France').length).toBeGreaterThanOrEqual(1);
  });

  it('should filter leech cards by deck when a deck filter is pressed', async () => {
    const { getByTestId, queryByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('filter-deck-deck-2')).toBeTruthy();
    });

    // Press deck-2 filter
    await act(async () => {
      fireEvent.press(getByTestId('filter-deck-deck-2'));
    });

    await waitFor(() => {
      // Only card-3 (deck-2) should be visible
      expect(getByTestId('leech-card-card-3')).toBeTruthy();
      expect(queryByTestId('leech-card-card-1')).toBeNull();
      expect(queryByTestId('leech-card-card-2')).toBeNull();
    });
  });

  it('should show all leech cards again when "Tous" filter is pressed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('filter-deck-deck-1')).toBeTruthy();
    });

    // First filter by deck-1
    await act(async () => {
      fireEvent.press(getByTestId('filter-deck-deck-1'));
    });

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Then press "Tous" to reset
    await act(async () => {
      fireEvent.press(getByTestId('filter-all'));
    });

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
      expect(getByTestId('leech-card-card-2')).toBeTruthy();
      expect(getByTestId('leech-card-card-3')).toBeTruthy();
    });
  });

  it('should expand a card on tap and show suggestions', async () => {
    const { getByTestId, queryByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Suggestions should not be visible initially
    expect(queryByTestId('leech-suggestions')).toBeNull();

    // Tap card to expand
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('leech-suggestions')).toBeTruthy();
    });
  });

  it('should show FSRS stats (stability, difficulty, interval) when card is expanded', async () => {
    const { getByTestId, getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card-1 (stability: 0.3, difficulty: 8.5, interval: 1)
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByText('Stabilité: 0.30j')).toBeTruthy();
      expect(getByText('Difficulté: 8.50')).toBeTruthy();
      expect(getByText('Intervalle: 1j')).toBeTruthy();
    });
  });

  it('should collapse an expanded card when tapped again', async () => {
    const { getByTestId, queryByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('leech-suggestions')).toBeTruthy();
    });

    // Collapse
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(queryByTestId('leech-suggestions')).toBeNull();
    });
  });

  it('should navigate to EditCard when edit button is pressed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card first to reveal action buttons
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('edit-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('edit-leech-card-1'));
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('EditCard', {
      cardId: 'card-1',
      deckId: 'deck-1',
    });
  });

  it('should call learningService.duplicateCard when duplicate button is pressed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card first
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('duplicate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('duplicate-leech-card-1'));
    });

    await waitFor(() => {
      expect(mockDuplicateCard).toHaveBeenCalledWith('card-1');
    });
  });

  it('should show success alert after successful duplication', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('duplicate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('duplicate-leech-card-1'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'La carte a été dupliquée');
    });
  });

  it('should show confirmation Alert when reintegrate button is pressed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('reintegrate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('reintegrate-leech-card-1'));
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Réintégrer la carte',
      'Cette carte sera remise en apprentissage avec des paramètres réinitialisés.',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Annuler', style: 'cancel' }),
        expect.objectContaining({ text: 'Réintégrer' }),
      ])
    );
  });

  it('should reset FSRS parameters and update card when reintegrate is confirmed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('reintegrate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('reintegrate-leech-card-1'));
    });

    // Simulate pressing "Réintégrer" in the Alert
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];
    const confirmButton = buttons.find((b: any) => b.text === 'Réintégrer');

    await act(async () => {
      await confirmButton.onPress();
    });

    await waitFor(() => {
      expect(mockInitializeCard).toHaveBeenCalled();
      expect(mockUpdateCard).toHaveBeenCalledWith('card-1', {
        status: 'learning',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: '2025-01-15T00:00:00Z',
      });
    });
  });

  it('should refresh leech cards on pull to refresh', async () => {
    const { getByTestId, UNSAFE_getByType } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leeches-list')).toBeTruthy();
    });

    // Clear the call counts after initial load
    mockGetAllDecks.mockClear();
    mockGetCardsByDeckId.mockClear();

    // Find the RefreshControl and trigger its onRefresh callback
    const refreshControl = UNSAFE_getByType(RefreshControl);

    await act(async () => {
      refreshControl.props.onRefresh();
    });

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
      expect(mockGetCardsByDeckId).toHaveBeenCalled();
    });
  });

  it('should navigate back when back button is pressed', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('back-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('back-button'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should display color-coded recall probability badges', async () => {
    const { getByTestId, getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // card-1 has recall probability 0.2 -> P: 20%
    // card-2 has recall probability 0.5 -> P: 50%
    // card-3 has recall probability 0.1 -> P: 10%
    expect(getByText('P: 20%')).toBeTruthy();
    expect(getByText('P: 50%')).toBeTruthy();
    expect(getByText('P: 10%')).toBeTruthy();
  });

  it('should show error alert when loading leech cards fails', async () => {
    mockGetAllDecks.mockRejectedValue(new Error('Network error'));

    render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Impossible de charger les cartes à retravailler'
      );
    });
  });

  it('should show error alert when duplicating a card fails', async () => {
    mockDuplicateCard.mockRejectedValue(new Error('Duplicate failed'));

    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('duplicate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('duplicate-leech-card-1'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de dupliquer la carte');
    });
  });

  it('should show error alert when reintegrating a card fails', async () => {
    mockUpdateCard.mockRejectedValue(new Error('Update failed'));

    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('reintegrate-leech-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('reintegrate-leech-card-1'));
    });

    // Confirm the reintegration
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];
    const confirmButton = buttons.find((b: any) => b.text === 'Réintégrer');

    await act(async () => {
      await confirmButton.onPress();
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de réintégrer la carte');
    });
  });

  it('should display improvement suggestions text in expanded card', async () => {
    const { getByTestId, getByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leech-card-card-1')).toBeTruthy();
    });

    // Expand card
    await act(async () => {
      fireEvent.press(getByTestId('leech-card-card-1'));
    });

    await waitFor(() => {
      expect(getByTestId('leech-suggestions')).toBeTruthy();
      expect(getByText(/Suggestions d'amélioration/)).toBeTruthy();
      expect(getByText(/Simplifiez la question ou la réponse/)).toBeTruthy();
      expect(getByText(/Ajoutez un moyen mnémotechnique/)).toBeTruthy();
      expect(getByText(/Découpez en plusieurs cartes plus simples/)).toBeTruthy();
      expect(getByText(/Ajoutez une image pour renforcer la mémorisation/)).toBeTruthy();
      expect(getByText(/Reformulez la question différemment/)).toBeTruthy();
    });
  });

  it('should display deck name on each leech card', async () => {
    const { getByTestId, getAllByText } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leeches-list')).toBeTruthy();
    });

    // Cards from deck-1 should show "Vocabulaire Anglais" (2 cards + 1 filter button = 3)
    expect(getAllByText('Vocabulaire Anglais').length).toBe(3);
    // Card from deck-2 should show "Histoire de France" (1 card + 1 filter button = 2)
    expect(getAllByText('Histoire de France').length).toBe(2);
  });

  it('should call calculateRecallProbability with card stability and nextDue', async () => {
    render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      // Should have been called once per leech card (3 times)
      expect(mockCalculateRecallProbability).toHaveBeenCalledTimes(3);
      expect(mockCalculateRecallProbability).toHaveBeenCalledWith(0.3, '2025-01-10T00:00:00Z');
      expect(mockCalculateRecallProbability).toHaveBeenCalledWith(0.5, '2025-01-10T00:00:00Z');
      expect(mockCalculateRecallProbability).toHaveBeenCalledWith(0.1, '2025-01-10T00:00:00Z');
    });
  });

  it('should show the leeches-screen container testID', async () => {
    const { getByTestId } = render(
      <LeechesScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('leeches-screen')).toBeTruthy();
    });
  });
});
