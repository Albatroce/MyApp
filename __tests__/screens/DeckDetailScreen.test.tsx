import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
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
      expect(getByText('Exporter les Cartes (CSV)')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Exporter les Cartes (CSV)'));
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
