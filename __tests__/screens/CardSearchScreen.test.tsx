import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { CardSearchScreen } from '../../src/screens/CardSearchScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = { params: {} } as any;

const mockGetAllDecks = jest.fn();
const mockGetAllTags = jest.fn();
const mockGetCardsByDeckId = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockGetSavedFilters = jest.fn();
const mockSaveSearchFilter = jest.fn();
const mockDeleteSavedFilter = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getAllDecks: () => mockGetAllDecks(),
    getAllTags: () => mockGetAllTags(),
    getCardsByDeckId: (...args: any[]) => mockGetCardsByDeckId(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
    getSavedFilters: () => mockGetSavedFilters(),
    saveSearchFilter: (...args: any[]) => mockSaveSearchFilter(...args),
    deleteSavedFilter: (...args: any[]) => mockDeleteSavedFilter(...args),
  },
}));

jest.mock('../../src/utils/scheduler', () => ({
  fsrs: {
    calculateRecallProbability: jest.fn().mockReturnValue(0.85),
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

const mockDecks = [
  {
    id: 'deck-1',
    name: 'Vocabulaire Anglais',
    description: 'English vocabulary',
    tags: ['anglais'],
    notificationsEnabled: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
  {
    id: 'deck-2',
    name: 'Histoire de France',
    description: 'French history',
    tags: ['histoire'],
    notificationsEnabled: true,
    createdAt: '2025-01-02T00:00:00.000Z',
    updatedAt: '2025-01-02T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
];

const mockSections = [
  {
    id: 'section-1',
    deckId: 'deck-1',
    name: 'Verbes',
    createdAt: '2025-01-01T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
  {
    id: 'section-2',
    deckId: 'deck-1',
    name: 'Noms',
    createdAt: '2025-01-01T00:00:00.000Z',
    version: 1,
    isSynced: false,
  },
];

const makeCard = (overrides: Record<string, any> = {}) => ({
  id: 'card-1',
  deckId: 'deck-1',
  sectionId: undefined,
  question: 'What is hello?',
  answer: 'Bonjour',
  tags: ['greetings'],
  status: 'new' as const,
  stability: 0.5,
  difficulty: 2.5,
  interval: 0,
  nextDue: '2025-01-01T00:00:00.000Z',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  version: 1,
  isSynced: false,
  ...overrides,
});

const mockCardsDeck1 = [
  makeCard({
    id: 'card-1',
    deckId: 'deck-1',
    sectionId: 'section-1',
    question: 'What is hello?',
    answer: 'Bonjour',
    tags: ['greetings', 'basics'],
    status: 'new',
  }),
  makeCard({
    id: 'card-2',
    deckId: 'deck-1',
    sectionId: 'section-2',
    question: 'What is goodbye?',
    answer: 'Au revoir',
    tags: ['greetings'],
    status: 'learning',
  }),
  makeCard({
    id: 'card-3',
    deckId: 'deck-1',
    question: 'What is cat?',
    answer: 'Chat',
    tags: ['animals'],
    status: 'review',
  }),
];

const mockCardsDeck2 = [
  makeCard({
    id: 'card-4',
    deckId: 'deck-2',
    question: 'Quand a eu lieu la Revolution?',
    answer: '1789',
    tags: ['dates', 'revolution'],
    status: 'review',
  }),
  makeCard({
    id: 'card-5',
    deckId: 'deck-2',
    question: 'Qui etait Napoleon?',
    answer: 'Empereur des Francais',
    tags: ['personnages'],
    status: 'leech',
  }),
];

const allMockTags = ['greetings', 'basics', 'animals', 'dates', 'revolution', 'personnages'];

describe('CardSearchScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockGetAllTags.mockResolvedValue(allMockTags);
    mockGetCardsByDeckId.mockImplementation((deckId: string) => {
      if (deckId === 'deck-1') {
        return Promise.resolve(mockCardsDeck1);
      }
      if (deckId === 'deck-2') {
        return Promise.resolve(mockCardsDeck2);
      }
      return Promise.resolve([]);
    });
    mockGetSectionsByDeckId.mockImplementation((deckId: string) => {
      if (deckId === 'deck-1') {
        return Promise.resolve(mockSections);
      }
      return Promise.resolve([]);
    });
    mockGetSavedFilters.mockResolvedValue([]);
    mockSaveSearchFilter.mockResolvedValue(undefined);
    mockDeleteSavedFilter.mockResolvedValue(undefined);
  });

  it('should render with title "Rechercher" and search input', async () => {
    const { getByText, getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Rechercher')).toBeTruthy();
      expect(getByTestId('search-input')).toBeTruthy();
    });
  });

  it('should load all decks and tags on mount', async () => {
    render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
      expect(mockGetAllTags).toHaveBeenCalled();
    });
  });

  it('should load cards for each deck on mount', async () => {
    render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(mockGetCardsByDeckId).toHaveBeenCalledWith('deck-1');
      expect(mockGetCardsByDeckId).toHaveBeenCalledWith('deck-2');
    });
  });

  it('should display results count after loading', async () => {
    const { getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });
  });

  it('should filter cards by question text when searching', async () => {
    const { getByTestId, getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'hello');
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should filter cards by answer text when searching', async () => {
    const { getByTestId, getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'Bonjour');
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should filter cards by tag text when searching', async () => {
    const { getByTestId, getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'animals');
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should toggle filter panel when toggle-filters is pressed', async () => {
    const { getByTestId, queryByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('toggle-filters')).toBeTruthy();
    });

    // Filter panel should not be visible initially
    expect(queryByTestId('filter-panel')).toBeNull();

    // Press toggle to show filters
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await waitFor(() => {
      expect(getByTestId('filter-panel')).toBeTruthy();
    });

    // Press toggle again to hide filters
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await waitFor(() => {
      expect(queryByTestId('filter-panel')).toBeNull();
    });
  });

  it('should display deck filter chips when filter panel is open', async () => {
    const { getByTestId, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('toggle-filters')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await waitFor(() => {
      expect(getAllByText('Vocabulaire Anglais')[0]).toBeTruthy();
      expect(getAllByText('Histoire de France')[0]).toBeTruthy();
    });
  });

  it('should filter cards when a deck filter chip is selected', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Open the filter panel
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Select deck-1
    await act(async () => {
      fireEvent.press(getAllByText('Vocabulaire Anglais')[0]);
    });

    await waitFor(() => {
      expect(getByText(/3 carte/)).toBeTruthy();
    });
  });

  it('should show section filter only when a deck is selected', async () => {
    const { getByTestId, getByText, getAllByText, queryByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('toggle-filters')).toBeTruthy();
    });

    // Open the filter panel
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Section label should not be visible when no deck is selected
    expect(queryByText('Section')).toBeNull();

    // Select a deck that has sections
    await act(async () => {
      fireEvent.press(getAllByText('Vocabulaire Anglais')[0]);
    });

    // Section filter should now be visible
    await waitFor(() => {
      expect(getByText('Section')).toBeTruthy();
      expect(getByText('Verbes')).toBeTruthy();
      expect(getByText('Noms')).toBeTruthy();
    });
  });

  it('should filter cards by status when a status chip is selected', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Open the filter panel
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Select the "Nouvelle" (new) status filter
    await act(async () => {
      fireEvent.press(getAllByText('Nouvelle')[0]);
    });

    await waitFor(() => {
      // Only card-1 has status 'new'
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should filter by leech status', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await act(async () => {
      fireEvent.press(getAllByText('Leech')[0]);
    });

    await waitFor(() => {
      // Only card-5 has status 'leech'
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should apply tag filter with AND logic', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Open the filter panel
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Select tag "greetings" - card-1 and card-2 have this tag
    await act(async () => {
      fireEvent.press(getAllByText('greetings')[0]);
    });

    await waitFor(() => {
      expect(getByText(/2 carte/)).toBeTruthy();
    });

    // Also select tag "basics" - only card-1 has both "greetings" AND "basics"
    await act(async () => {
      fireEvent.press(getAllByText('basics')[0]);
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should show clear-filters button when filters are active and clear them on press', async () => {
    const { getByTestId, getByText, getAllByText, queryByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Open the filter panel
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Clear filters button should not be visible when no filters are active
    expect(queryByTestId('clear-filters')).toBeNull();

    // Select a status filter
    await act(async () => {
      fireEvent.press(getAllByText('Nouvelle')[0]);
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });

    // Clear filters button should now be visible
    expect(getByTestId('clear-filters')).toBeTruthy();

    // Press clear filters
    await act(async () => {
      fireEvent.press(getByTestId('clear-filters'));
    });

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });
  });

  it('should show empty state when no cards match the search', async () => {
    const { getByTestId, getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'zzzznonexistent');
    });

    await waitFor(() => {
      expect(getByText(/0 carte/)).toBeTruthy();
      expect(getByText(/Aucune carte trouv/)).toBeTruthy();
      expect(getByText(/Essayez de modifier vos crit/)).toBeTruthy();
    });
  });

  it('should navigate to CardDetail when a card is tapped', async () => {
    const { getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('search-result-card-1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('search-result-card-1'));
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('CardDetail', { cardId: 'card-1' });
  });

  it('should navigate back when back button is pressed', async () => {
    const { getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('back-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('back-button'));
    });

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should pre-filter by deckId when provided via route params', async () => {
    const routeWithDeckId = { params: { deckId: 'deck-1' } } as any;

    const { getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={routeWithDeckId} />
    );

    await waitFor(() => {
      // Only deck-1 cards should be shown (3 cards)
      expect(getByText(/3 carte/)).toBeTruthy();
    });
  });

  it('should display card question, answer, deck name, and status badge in search results', async () => {
    const { getByText, getAllByText, getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('search-result-card-1')).toBeTruthy();
    });

    // Verify card content is displayed
    expect(getByText('What is hello?')).toBeTruthy();
    expect(getByText('Bonjour')).toBeTruthy();
    expect(getAllByText('Vocabulaire Anglais')[0]).toBeTruthy();
    expect(getAllByText('Nouvelle')[0]).toBeTruthy();
  });

  it('should display tags on cards in search results', async () => {
    const { getByTestId, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('search-result-card-1')).toBeTruthy();
    });

    // card-1 has tags ['greetings', 'basics']
    expect(getAllByText('greetings')[0]).toBeTruthy();
    expect(getAllByText('basics')[0]).toBeTruthy();
  });

  it('should display singular result count for one card', async () => {
    const { getByTestId, getByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Search for something that returns only 1 result
    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'hello');
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });
  });

  it('should combine text search with filters', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/5 carte/)).toBeTruthy();
    });

    // Open filters
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    // Select "Apprentissage" (learning) status
    await act(async () => {
      fireEvent.press(getAllByText('Apprentissage')[0]);
    });

    await waitFor(() => {
      // Only card-2 has status 'learning'
      expect(getByText(/1 carte/)).toBeTruthy();
    });

    // Now also search text - searching for "goodbye" should still match card-2
    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'goodbye');
    });

    await waitFor(() => {
      expect(getByText(/1 carte/)).toBeTruthy();
    });

    // Search for text that does not match card-2 should yield 0
    await act(async () => {
      fireEvent.changeText(getByTestId('search-input'), 'hello');
    });

    await waitFor(() => {
      expect(getByText(/0 carte/)).toBeTruthy();
    });
  });

  it('should show filter count on toggle button when filters are active', async () => {
    const { getByTestId, getByText, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('toggle-filters')).toBeTruthy();
    });

    // Initially no active filters
    expect(getByText(/Filtres/)).toBeTruthy();

    // Open filters and select a status
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await act(async () => {
      fireEvent.press(getAllByText('Nouvelle')[0]);
    });

    // The filter toggle text should now show the count
    await waitFor(() => {
      expect(getByText(/Filtres \(1\)/)).toBeTruthy();
    });
  });

  it('should display status labels in French for all statuses', async () => {
    const { getByTestId, getAllByText } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('toggle-filters')).toBeTruthy();
    });

    // Open filter panel to see status chips
    await act(async () => {
      fireEvent.press(getByTestId('toggle-filters'));
    });

    await waitFor(() => {
      expect(getAllByText('Nouvelle')[0]).toBeTruthy();
      expect(getAllByText('Apprentissage')[0]).toBeTruthy();
      expect(getAllByText('Leech')[0]).toBeTruthy();
    });

    // "Revision" appears both as a status chip label and as a status badge on cards
    // so we just check it exists
    expect(getAllByText(/R.vision/)[0]).toBeTruthy();
  });

  it('should handle empty decks gracefully', async () => {
    mockGetAllDecks.mockResolvedValue([]);
    mockGetAllTags.mockResolvedValue([]);

    const { getByText, getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Rechercher')).toBeTruthy();
      expect(getByTestId('search-input')).toBeTruthy();
      expect(getByText(/0 carte/)).toBeTruthy();
    });
  });

  it('should handle data loading error gracefully', async () => {
    mockGetAllDecks.mockRejectedValue(new Error('Network error'));

    const { getByText, getByTestId } = render(
      <CardSearchScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Rechercher')).toBeTruthy();
      expect(getByTestId('search-input')).toBeTruthy();
    });

    // Screen should still render without crashing
    expect(getByText(/0 carte/)).toBeTruthy();
  });
});
