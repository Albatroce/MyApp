import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert, Switch } from 'react-native';
import { DeckDetailScreen } from '../../src/screens/DeckDetailScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

const mockRoute = {
  params: { deckId: 'deck-123' },
} as any;

const mockGetDeckById = jest.fn();
const mockGetCardsByDeckId = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockDeleteCard = jest.fn();
const mockUpdateDeck = jest.fn();
const mockCreateSection = jest.fn();
const mockExportCardsToCSV = jest.fn();
const mockDuplicateCard = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getDeckById: (...args: any[]) => mockGetDeckById(...args),
    getCardsByDeckId: (...args: any[]) => mockGetCardsByDeckId(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
    deleteCard: (...args: any[]) => mockDeleteCard(...args),
    updateDeck: (...args: any[]) => mockUpdateDeck(...args),
    createSection: (...args: any[]) => mockCreateSection(...args),
    exportCardsToCSV: (...args: any[]) => mockExportCardsToCSV(...args),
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

const mockDeck = {
  id: 'deck-123',
  name: 'Test Deck',
  description: 'A test deck description',
  tags: ['tag1', 'tag2'],
  notificationsEnabled: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockCards = [
  {
    id: 'card-1',
    deckId: 'deck-123',
    question: 'Question 1',
    answer: 'Answer 1',
    tags: ['react'],
    status: 'new' as const,
    stability: 0.5,
    difficulty: 2.5,
    interval: 0,
    nextDue: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'card-2',
    deckId: 'deck-123',
    question: 'Question 2',
    answer: 'Answer 2',
    tags: [],
    status: 'review' as const,
    stability: 1.5,
    difficulty: 2.0,
    interval: 3,
    nextDue: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const mockSections = [
  { id: 'section-1', name: 'Section 1', deckId: 'deck-123' },
];

describe('DeckDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(Alert, 'prompt').mockImplementation(() => {});
    mockGetDeckById.mockResolvedValue(mockDeck);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
    mockDeleteCard.mockResolvedValue(true);
    mockUpdateDeck.mockResolvedValue(mockDeck);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'New Section' });
    mockExportCardsToCSV.mockResolvedValue('question,answer\nQ1,A1');
  });

  it('should render without crashing', () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByTestId('deck-detail-screen')).toBeTruthy();
  });

  it('should load deck data on mount', async () => {
    render(<DeckDetailScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetDeckById).toHaveBeenCalledWith('deck-123');
      expect(mockGetCardsByDeckId).toHaveBeenCalledWith('deck-123');
      expect(mockGetSectionsByDeckId).toHaveBeenCalledWith('deck-123');
    });
  });

  it('should display deck name', async () => {
    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Deck')).toBeTruthy();
    });
  });

  it('should display deck stats', async () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('deck-stats')).toBeTruthy();
    });
  });

  it('should display cards list', async () => {
    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Question 1')).toBeTruthy();
      expect(getByText('Question 2')).toBeTruthy();
    });
  });

  it('should navigate to CreateCard when create button is pressed', async () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-card-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('create-card-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CreateCard', { deckId: 'deck-123' });
  });

  it('should show delete confirmation when delete button is pressed', async () => {
    const { getAllByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Suppr')[0]).toBeTruthy();
    });

    fireEvent.press(getAllByText('Suppr')[0]);

    expect(Alert.alert).toHaveBeenCalledWith(
      'Supprimer la carte',
      expect.any(String),
      expect.any(Array)
    );
  });

  it('should navigate back when back button is pressed', async () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('back-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('back-button'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate to ImportCSV when import button is pressed', async () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('import-csv-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('import-csv-button'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('ImportCSV', { deckId: 'deck-123' });
  });

  it('should export deck to CSV', async () => {
    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Exporter (CSV)')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Exporter (CSV)'));
    });

    await waitFor(() => {
      expect(mockExportCardsToCSV).toHaveBeenCalledWith({ deckId: 'deck-123' });
    });
  });

  it('should handle deck not found', async () => {
    mockGetDeckById.mockResolvedValueOnce(null);

    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    // When deck is null, screen still renders but without deck data
    await waitFor(() => {
      expect(getByTestId('deck-detail-screen')).toBeTruthy();
    });
  });

  it('should display notification toggle', async () => {
    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Notifications')).toBeTruthy();
    });
  });

  it('should display empty state when no cards', async () => {
    mockGetCardsByDeckId.mockResolvedValueOnce([]);

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Aucune carte dans ce deck')).toBeTruthy();
    });
  });

  it('should show create section button', async () => {
    const { getByTestId } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-section-button')).toBeTruthy();
    });
  });
});

const mockCardsAllStatuses = [
  { id: 'c1', deckId: 'deck-123', question: 'Q New', answer: 'A', tags: ['tag1', 'tag2', 'tag3'], status: 'new' as const, stability: 0.5, difficulty: 2.5, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'c2', deckId: 'deck-123', question: 'Q Learning', answer: 'A', tags: [], status: 'learning' as const, stability: 0.5, difficulty: 2.5, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'c3', deckId: 'deck-123', question: 'Q Review', answer: 'A', tags: ['react'], status: 'review' as const, stability: 1.5, difficulty: 2.0, interval: 3, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'c4', deckId: 'deck-123', question: 'Q Leech', answer: 'A', tags: [], status: 'leech' as const, stability: 0.1, difficulty: 4.0, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

describe('DeckDetailScreen - expanded', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(Alert, 'prompt').mockImplementation(() => {});
    mockGetDeckById.mockResolvedValue(mockDeck);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
    mockDeleteCard.mockResolvedValue(true);
    mockUpdateDeck.mockResolvedValue(mockDeck);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'New Section' });
    mockExportCardsToCSV.mockResolvedValue('question,answer\nQ1,A1');
    mockDuplicateCard.mockResolvedValue({ id: 'dup-1', deckId: 'deck-123', question: 'Q New', answer: 'A' });
  });

  it('should display card status badges with correct labels', async () => {
    mockGetCardsByDeckId.mockResolvedValueOnce(mockCardsAllStatuses);

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Nouvelle')).toBeTruthy();
      expect(getByText('Apprentissage')).toBeTruthy();
      expect(getByText('Révision')).toBeTruthy();
    });
  });

  it('E04-7: should display Leech label for card with leech status', async () => {
    mockGetCardsByDeckId.mockResolvedValueOnce(mockCardsAllStatuses);

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Q Leech')).toBeTruthy();
      expect(getByText('Leech')).toBeTruthy();
    });
  });

  it('should show tag names on cards and "+N" for cards with more than 2 tags', async () => {
    mockGetCardsByDeckId.mockResolvedValueOnce(mockCardsAllStatuses);

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      // c1 has tags: ['tag1', 'tag2', 'tag3'] - first 2 shown, +1 for the rest
      expect(getByText('tag1')).toBeTruthy();
      expect(getByText('tag2')).toBeTruthy();
      expect(getByText('+1')).toBeTruthy();
      // c3 has tags: ['react'] - just the one tag shown
      expect(getByText('react')).toBeTruthy();
    });
  });

  it('E01-2: should show section creation modal when create section button is pressed', async () => {
    const { getByTestId, getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-section-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('create-section-button'));

    await waitFor(() => {
      expect(getByText('Créer une section')).toBeTruthy();
      expect(getByTestId('section-name-input')).toBeTruthy();
      expect(getByTestId('section-modal-cancel')).toBeTruthy();
      expect(getByTestId('section-modal-create')).toBeTruthy();
    });
  });

  it('E01-6: should delete card after confirming in Alert and reload data', async () => {
    const { getAllByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Suppr')[0]).toBeTruthy();
    });

    fireEvent.press(getAllByText('Suppr')[0]);

    expect(Alert.alert).toHaveBeenCalledWith(
      'Supprimer la carte',
      expect.any(String),
      expect.any(Array)
    );

    // Access the buttons array from the Alert.alert call and find the Supprimer button
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const deleteButton = alertCall[2].find((b: any) => b.text === 'Supprimer');

    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockDeleteCard).toHaveBeenCalledWith('card-1');
    // loadData is called again after deletion
    expect(mockGetDeckById).toHaveBeenCalledTimes(2);
    expect(mockGetCardsByDeckId).toHaveBeenCalledTimes(2);
  });

  it('should call duplicateCard when Dupliquer button is pressed', async () => {
    const { getAllByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Dupliquer')[0]).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getAllByText('Dupliquer')[0]);
    });

    await waitFor(() => {
      expect(mockDuplicateCard).toHaveBeenCalledWith('card-1');
    });
  });

  it('should show error Alert when duplicateCard fails', async () => {
    mockDuplicateCard.mockRejectedValueOnce(new Error('Duplication failed'));

    const { getAllByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Dupliquer')[0]).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getAllByText('Dupliquer')[0]);
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de dupliquer la carte');
    });
  });

  it('should call updateDeck with notificationsEnabled true when toggling on', async () => {
    const deckNotifOff = { ...mockDeck, notificationsEnabled: false };
    mockGetDeckById.mockResolvedValue(deckNotifOff);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
    mockUpdateDeck.mockResolvedValue({ ...deckNotifOff, notificationsEnabled: true });

    const { getByText, UNSAFE_getAllByType } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Notifications activées pour ce deck')).toBeTruthy();
    });

    const switchEl = UNSAFE_getAllByType(Switch)[0];
    await act(async () => {
      fireEvent(switchEl, 'valueChange', true);
    });

    await waitFor(() => {
      expect(mockUpdateDeck).toHaveBeenCalledWith('deck-123', { notificationsEnabled: true });
    });
  });

  it('should call updateDeck with notificationsEnabled false when toggling off', async () => {
    const deckNotifOn = { ...mockDeck, notificationsEnabled: true };
    mockGetDeckById.mockResolvedValue(deckNotifOn);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
    mockUpdateDeck.mockResolvedValue({ ...deckNotifOn, notificationsEnabled: false });

    const { getByText, UNSAFE_getAllByType } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Notifications activées pour ce deck')).toBeTruthy();
    });

    const switchEl = UNSAFE_getAllByType(Switch)[0];
    await act(async () => {
      fireEvent(switchEl, 'valueChange', false);
    });

    await waitFor(() => {
      expect(mockUpdateDeck).toHaveBeenCalledWith('deck-123', { notificationsEnabled: false });
    });
  });

  it('should show warning text when deck notifications are disabled', async () => {
    const deckNotifOff = { ...mockDeck, notificationsEnabled: false };
    mockGetDeckById.mockResolvedValueOnce(deckNotifOff);

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/Les cartes de ce deck ne seront pas comptées/)).toBeTruthy();
    });
  });

  it('should navigate to EditCard when Éditer button is pressed', async () => {
    const { getAllByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByText('Éditer')[0]).toBeTruthy();
    });

    fireEvent.press(getAllByText('Éditer')[0]);

    expect(mockNavigation.navigate).toHaveBeenCalledWith('EditCard', { cardId: 'card-1' });
  });

  it('should navigate to CardDetail when card content is pressed', async () => {
    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Question 1')).toBeTruthy();
    });

    fireEvent.press(getByText('Question 1'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CardDetail', { cardId: 'card-1' });
  });

  it('should show error Alert when exportCardsToCSV throws', async () => {
    mockExportCardsToCSV.mockRejectedValueOnce(new Error('Export failed'));

    const { getByText } = render(
      <DeckDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Exporter (CSV)')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Exporter (CSV)'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', "Impossible d'exporter les cartes");
    });
  });
});

describe('DeckDetailScreen - regression tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(Alert, 'prompt').mockImplementation(() => {});
    mockGetDeckById.mockResolvedValue(mockDeck);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
  });

  it('should register a focus listener on navigation to reload data', () => {
    render(<DeckDetailScreen navigation={mockNavigation} route={mockRoute} />);

    expect(mockNavigation.addListener).toHaveBeenCalledWith('focus', expect.any(Function));
  });

  it('should reload deck data when screen receives focus event', async () => {
    // Capture the focus callback
    let focusCallback: (() => void) | undefined;
    const mockAddListener = jest.fn((event: string, callback: () => void) => {
      if (event === 'focus') {
        focusCallback = callback;
      }
      return jest.fn(); // unsubscribe
    });
    const navWithListener = { ...mockNavigation, addListener: mockAddListener };

    render(<DeckDetailScreen navigation={navWithListener} route={mockRoute} />);

    // Wait for initial load
    await waitFor(() => {
      expect(mockGetDeckById).toHaveBeenCalledTimes(1);
      expect(mockGetCardsByDeckId).toHaveBeenCalledTimes(1);
    });

    // Simulate returning to the screen (focus event)
    // Now the data should have changed - a new card was created
    const updatedCards = [
      ...mockCards,
      {
        id: 'card-3',
        deckId: 'deck-123',
        question: 'Newly created card',
        answer: 'New answer',
        tags: [],
        status: 'new' as const,
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    mockGetCardsByDeckId.mockResolvedValue(updatedCards);

    await act(async () => {
      focusCallback!();
    });

    // Verify data was reloaded
    await waitFor(() => {
      expect(mockGetDeckById).toHaveBeenCalledTimes(2);
      expect(mockGetCardsByDeckId).toHaveBeenCalledTimes(2);
    });
  });

  it('should display newly created card after focus reload', async () => {
    let focusCallback: (() => void) | undefined;
    const mockAddListener = jest.fn((event: string, callback: () => void) => {
      if (event === 'focus') {
        focusCallback = callback;
      }
      return jest.fn();
    });
    const navWithListener = { ...mockNavigation, addListener: mockAddListener };

    // Initial render with no cards
    mockGetCardsByDeckId.mockResolvedValue([]);

    const { getByText, queryByText } = render(
      <DeckDetailScreen navigation={navWithListener} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Aucune carte dans ce deck')).toBeTruthy();
    });

    // After card creation, user returns - simulate focus with new data
    mockGetCardsByDeckId.mockResolvedValue([
      {
        id: 'card-new',
        deckId: 'deck-123',
        question: 'My new flashcard',
        answer: 'The answer',
        tags: [],
        status: 'new' as const,
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    await act(async () => {
      focusCallback!();
    });

    await waitFor(() => {
      expect(getByText('My new flashcard')).toBeTruthy();
      expect(queryByText('Aucune carte dans ce deck')).toBeNull();
    });
  });

  it('should update stats after focus reload with new cards', async () => {
    let focusCallback: (() => void) | undefined;
    const mockAddListener = jest.fn((event: string, callback: () => void) => {
      if (event === 'focus') {
        focusCallback = callback;
      }
      return jest.fn();
    });
    const navWithListener = { ...mockNavigation, addListener: mockAddListener };

    // Initial render with 0 cards
    mockGetCardsByDeckId.mockResolvedValue([]);

    const { getByTestId } = render(
      <DeckDetailScreen navigation={navWithListener} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('stats-total').props.children).toEqual(['Total cartes', ': ', 0]);
    });

    // After card creation, simulate focus with 1 new card
    mockGetCardsByDeckId.mockResolvedValue([
      {
        id: 'card-new',
        deckId: 'deck-123',
        question: 'Q',
        answer: 'A',
        tags: [],
        status: 'new' as const,
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    await act(async () => {
      focusCallback!();
    });

    await waitFor(() => {
      expect(getByTestId('stats-total').props.children).toEqual(['Total cartes', ': ', 1]);
      expect(getByTestId('stats-new').props.children).toEqual(['Nouvelles', ': ', 1]);
    });
  });

  it('should NOT use FlatList inside ScrollView (VirtualizedList regression)', () => {
    // This test ensures that DeckDetailScreen does not import or use FlatList
    // which would cause a "VirtualizedList should never be nested inside ScrollView" error
    require('../../src/screens/DeckDetailScreen');
    const sourceString = DeckDetailScreen.toString();

    // The component should not contain FlatList references
    // We verify by checking the module doesn't re-export or use FlatList
    expect(sourceString).not.toContain('FlatList');
  });
});
