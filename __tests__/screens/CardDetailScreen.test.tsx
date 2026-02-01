import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { CardDetailScreen } from '../../src/screens/CardDetailScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = {
  params: { cardId: 'card-123' },
} as any;

const mockGetCardById = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getCardById: (...args: any[]) => mockGetCardById(...args),
  },
}));

const mockCard = {
  id: 'card-123',
  deckId: 'deck-1',
  question: 'What is React?',
  answer: 'A JavaScript library',
  tags: ['react', 'javascript'],
  status: 'new' as const,
  stability: 0.5,
  difficulty: 2.5,
  interval: 0,
  nextDue: new Date().toISOString(),
  image: 'https://example.com/image.jpg',
  direction: 'both' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('CardDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetCardById.mockResolvedValue(mockCard);
  });

  it('should show loading state initially', () => {
    mockGetCardById.mockImplementation(() => new Promise(() => {}));

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Chargement...')).toBeTruthy();
  });

  it('should load card data on mount', async () => {
    render(<CardDetailScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetCardById).toHaveBeenCalledWith('card-123');
    });
  });

  it('should display card question', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
      expect(getByText('Question')).toBeTruthy();
    });
  });

  it('should show answer when card is pressed', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    fireEvent.press(getByText('What is React?'));

    await waitFor(() => {
      expect(getByText('A JavaScript library')).toBeTruthy();
      expect(getByText('Réponse')).toBeTruthy();
    });
  });

  it('should toggle back to question when pressed again', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    // Show answer
    fireEvent.press(getByText('What is React?'));

    await waitFor(() => {
      expect(getByText('A JavaScript library')).toBeTruthy();
    });

    // Show question again
    fireEvent.press(getByText('A JavaScript library'));

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });
  });

  it('should reverse card when reverse button is pressed', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    fireEvent.press(getByText('Afficher la carte dans l\'autre sens'));

    await waitFor(() => {
      // When reversed, the answer becomes the "question" shown initially
      expect(getByText('A JavaScript library')).toBeTruthy();
      expect(getByText('Réponse')).toBeTruthy();
    });
  });

  it('should show original question when revealing reversed card', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    // Reverse the card
    fireEvent.press(getByText('Afficher la carte dans l\'autre sens'));

    await waitFor(() => {
      expect(getByText('A JavaScript library')).toBeTruthy();
    });

    // Toggle to show "answer" (which is the original question when reversed)
    fireEvent.press(getByText('A JavaScript library'));

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
      expect(getByText('Question')).toBeTruthy();
    });
  });

  it('should display status badge for new card', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Nouvelle')).toBeTruthy();
    });
  });

  it('should display status badge for learning card', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, status: 'learning' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Apprentissage')).toBeTruthy();
    });
  });

  it('should display status badge for review card', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, status: 'review' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Révision')).toBeTruthy();
    });
  });

  it('should display status badge for leech card', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, status: 'leech' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Leech')).toBeTruthy();
    });
  });

  it('should display unknown status', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, status: 'unknown' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('unknown')).toBeTruthy();
    });
  });

  it('should display direction badge for recto', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, direction: 'recto' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Direction: Recto')).toBeTruthy();
    });
  });

  it('should display direction badge for verso', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, direction: 'verso' });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Direction: Verso')).toBeTruthy();
    });
  });

  it('should display direction badge for both', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Direction: Les deux')).toBeTruthy();
    });
  });

  it('should not display direction badge when not set', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, direction: undefined });

    const { queryByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(queryByText(/Direction:/)).toBeNull();
    });
  });

  it('should display tags', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Tags:')).toBeTruthy();
      expect(getByText('react')).toBeTruthy();
      expect(getByText('javascript')).toBeTruthy();
    });
  });

  it('should not display tags section when no tags', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, tags: [] });

    const { queryByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(queryByText('Tags:')).toBeNull();
    });
  });

  it('should navigate to EditCard when modify button is pressed', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Modifier')).toBeTruthy();
    });

    fireEvent.press(getByText('Modifier'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('EditCard', { cardId: 'card-123' });
  });

  it('should navigate back when back button is pressed', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Retour')).toBeTruthy();
    });

    fireEvent.press(getByText('Retour'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should display card not found state', async () => {
    mockGetCardById.mockResolvedValue(null);

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Carte non trouvée')).toBeTruthy();
    });
  });

  it('should handle card loading error', async () => {
    mockGetCardById.mockRejectedValueOnce(new Error('Load error'));

    render(<CardDetailScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de charger la carte');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should display instruction text for showing answer', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Appuyez sur la carte pour voir la réponse')).toBeTruthy();
    });
  });

  it('should display instruction text for showing question', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    fireEvent.press(getByText('What is React?'));

    await waitFor(() => {
      expect(getByText('Appuyez sur la carte pour voir la question')).toBeTruthy();
    });
  });

  it('should display card with image', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      // Image component is rendered, just verify the card loads properly
      expect(getByText('What is React?')).toBeTruthy();
    });
  });

  it('should display card without image', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, image: undefined });

    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });
  });

  it('should reset show answer when reversing card', async () => {
    const { getByText } = render(
      <CardDetailScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });

    // Show the answer
    fireEvent.press(getByText('What is React?'));

    await waitFor(() => {
      expect(getByText('A JavaScript library')).toBeTruthy();
    });

    // Reverse card - should reset to showing the "question" side (which is now the answer)
    fireEvent.press(getByText('Afficher la carte dans l\'autre sens'));

    await waitFor(() => {
      // Now shows answer as the visible content (question side after reversal)
      expect(getByText('A JavaScript library')).toBeTruthy();
      expect(getByText('Réponse')).toBeTruthy(); // Label should say "Réponse"
    });
  });
});
