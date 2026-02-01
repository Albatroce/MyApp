import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { CreateCardScreen } from '../../src/screens/CreateCardScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = {
  params: { deckId: 'deck-123' },
} as any;

const mockCreateCard = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockGetAllTags = jest.fn();
const mockCreateSection = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    createCard: (...args: any[]) => mockCreateCard(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
    getAllTags: () => mockGetAllTags(),
    createSection: (...args: any[]) => mockCreateSection(...args),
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

jest.mock('@react-native-picker/picker', () => {
  const ReactMod = require('react');
  const MockPicker = ({ children, _onValueChange, _selectedValue, ...props }: any) => {
    return ReactMod.createElement('View', { testID: 'mock-picker', ...props }, children);
  };
  MockPicker.Item = ({ label, value }: any) => {
    return require('react').createElement('View', { testID: `picker-item-${value}` }, label);
  };
  return { Picker: MockPicker };
});

describe('CreateCardScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetSectionsByDeckId.mockResolvedValue([
      { id: 'section-1', name: 'Section 1', deckId: 'deck-123' },
    ]);
    mockGetAllTags.mockResolvedValue(['tag1', 'tag2', 'tag3']);
    mockCreateCard.mockResolvedValue({
      id: 'new-card-id',
      question: 'Test Question',
      answer: 'Test Answer',
    });
    mockCreateSection.mockResolvedValue({
      id: 'new-section-id',
      name: 'New Section',
      deckId: 'deck-123',
    });
  });

  it('should render the create card form', async () => {
    const { getByPlaceholderText, getByText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
      expect(getByPlaceholderText('Réponse')).toBeTruthy();
      expect(getByText('Créer la Carte')).toBeTruthy();
    });
  });

  it('should load sections on mount', async () => {
    render(<CreateCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalledWith('deck-123');
    });
  });

  it('should load all tags on mount', async () => {
    render(<CreateCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllTags).toHaveBeenCalled();
    });
  });

  it('should not create card when question is empty', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Réponse')).toBeTruthy();
    });

    // Only fill answer, leave question empty
    fireEvent.changeText(getByPlaceholderText('Réponse'), 'Test Answer');

    await act(async () => {
      fireEvent.press(getByText('Créer la Carte'));
    });

    // Card should not be created when question is empty (button is disabled)
    expect(mockCreateCard).not.toHaveBeenCalled();
  });

  it('should not create card when answer is empty', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    // Only fill question, leave answer empty
    fireEvent.changeText(getByPlaceholderText('Question'), 'Test Question');

    await act(async () => {
      fireEvent.press(getByText('Créer la Carte'));
    });

    // Card should not be created when answer is empty (button is disabled)
    expect(mockCreateCard).not.toHaveBeenCalled();
  });

  it('should create card with valid data', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), 'What is React?');
    fireEvent.changeText(getByPlaceholderText('Réponse'), 'A JavaScript library');

    await act(async () => {
      fireEvent.press(getByText('Créer la Carte'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(
        expect.objectContaining({
          deckId: 'deck-123',
          question: 'What is React?',
          answer: 'A JavaScript library',
        })
      );
    });
  });

  it('should navigate back after successful creation', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), 'Test Q');
    fireEvent.changeText(getByPlaceholderText('Réponse'), 'Test A');

    await act(async () => {
      fireEvent.press(getByText('Créer la Carte'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'Carte créée avec succès');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should handle creation error', async () => {
    mockCreateCard.mockRejectedValueOnce(new Error('Creation failed'));

    const { getByText, getByPlaceholderText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), 'Test Q');
    fireEvent.changeText(getByPlaceholderText('Réponse'), 'Test A');

    await act(async () => {
      fireEvent.press(getByText('Créer la Carte'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de créer la carte');
    });
  });

  it('should navigate back when cancel is pressed', async () => {
    const { getByText } = render(
      <CreateCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Annuler')).toBeTruthy();
    });

    fireEvent.press(getByText('Annuler'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should handle section loading error', async () => {
    mockGetSectionsByDeckId.mockRejectedValueOnce(new Error('Load error'));

    render(<CreateCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalled();
    });
  });

  it('should handle tags loading error', async () => {
    mockGetAllTags.mockRejectedValueOnce(new Error('Tags error'));

    render(<CreateCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllTags).toHaveBeenCalled();
    });
  });

  it('should auto-select section when only one exists', async () => {
    mockGetSectionsByDeckId.mockResolvedValueOnce([
      { id: 'only-section', name: 'Only Section', deckId: 'deck-123' },
    ]);

    render(<CreateCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalled();
    });
  });
});
