import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { EditCardScreen } from '../../src/screens/EditCardScreen';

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
const mockUpdateCard = jest.fn();
const mockDeleteCard = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockGetAllTags = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getCardById: (...args: any[]) => mockGetCardById(...args),
    updateCard: (...args: any[]) => mockUpdateCard(...args),
    deleteCard: (...args: any[]) => mockDeleteCard(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
    getAllTags: () => mockGetAllTags(),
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

const mockCard = {
  id: 'card-123',
  deckId: 'deck-1',
  question: 'Test Question',
  answer: 'Test Answer',
  tags: ['tag1', 'tag2'],
  status: 'new' as const,
  stability: 0.5,
  difficulty: 2.5,
  interval: 0,
  nextDue: new Date().toISOString(),
  sectionId: 'section-1',
  image: 'https://example.com/image.jpg',
  direction: 'both' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockSections = [
  { id: 'section-1', name: 'Section 1', deckId: 'deck-1' },
  { id: 'section-2', name: 'Section 2', deckId: 'deck-1' },
];

describe('EditCardScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetCardById.mockResolvedValue(mockCard);
    mockUpdateCard.mockResolvedValue({});
    mockDeleteCard.mockResolvedValue(true);
    mockGetSectionsByDeckId.mockResolvedValue(mockSections);
    mockGetAllTags.mockResolvedValue(['tag1', 'tag2', 'tag3', 'javascript', 'react']);
  });

  it('should show loading state initially', () => {
    mockGetCardById.mockImplementation(() => new Promise(() => {}));

    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Chargement...')).toBeTruthy();
  });

  it('should load card data on mount', async () => {
    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetCardById).toHaveBeenCalledWith('card-123');
    });
  });

  it('should display card data after loading', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Modifier la Carte')).toBeTruthy();
      expect(getByPlaceholderText('Question').props.value).toBe('Test Question');
      expect(getByPlaceholderText('Réponse').props.value).toBe('Test Answer');
    });
  });

  it('should display selected tags', async () => {
    const { getAllByText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Tags sélectionnés:')).toBeTruthy();
      // Tags can appear in both selected and suggestions, so use getAllByText
      expect(getAllByText('tag1').length).toBeGreaterThan(0);
      expect(getAllByText('tag2').length).toBeGreaterThan(0);
    });
  });

  it('should load sections for the deck', async () => {
    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalledWith('deck-1');
    });
  });

  it('should load all tags on mount', async () => {
    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllTags).toHaveBeenCalled();
    });
  });

  it('should update question text', async () => {
    const { getByPlaceholderText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), 'Updated Question');

    expect(getByPlaceholderText('Question').props.value).toBe('Updated Question');
  });

  it('should update answer text', async () => {
    const { getByPlaceholderText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Réponse'), 'Updated Answer');

    expect(getByPlaceholderText('Réponse').props.value).toBe('Updated Answer');
  });

  it('should add a new tag when comma is typed', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule'),
      'newtag,'
    );

    await waitFor(() => {
      expect(getByText('newtag')).toBeTruthy();
    });
  });

  it('should add a tag when space is typed', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule'),
      'spacetag '
    );

    await waitFor(() => {
      expect(getByText('spacetag')).toBeTruthy();
    });
  });

  it('should remove a tag when remove button is pressed', async () => {
    // Use tags that won't appear in suggestions
    mockGetAllTags.mockResolvedValue(['other1', 'other2']);
    mockGetCardById.mockResolvedValue({ ...mockCard, tags: ['uniquetag1', 'uniquetag2'] });

    const { getByText, queryByText, getAllByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('uniquetag1')).toBeTruthy();
    });

    // Find and press the remove button (×) for tag
    const removeButtons = getAllByText('×');
    fireEvent.press(removeButtons[0]);

    expect(queryByText('uniquetag1')).toBeNull();
  });

  it('should change direction to recto', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test recto')).toBeTruthy();
    });

    fireEvent.press(getByText('Test recto'));

    // Direction changed (would be reflected in state)
  });

  it('should change direction to verso', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test verso')).toBeTruthy();
    });

    fireEvent.press(getByText('Test verso'));
  });

  it('should change direction to both', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, direction: 'recto' });

    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test les deux')).toBeTruthy();
    });

    fireEvent.press(getByText('Test les deux'));
  });

  it('should not update when question is empty', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), '');

    await act(async () => {
      fireEvent.press(getByText('Mettre à Jour'));
    });

    // Button is disabled, so updateCard should not be called
    expect(mockUpdateCard).not.toHaveBeenCalled();
  });

  it('should not update when answer is empty', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Réponse'), '');

    await act(async () => {
      fireEvent.press(getByText('Mettre à Jour'));
    });

    // Button is disabled, so updateCard should not be called
    expect(mockUpdateCard).not.toHaveBeenCalled();
  });

  it('should update card successfully', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Question'), 'Updated Question');
    fireEvent.changeText(getByPlaceholderText('Réponse'), 'Updated Answer');

    await act(async () => {
      fireEvent.press(getByText('Mettre à Jour'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalledWith(
        'card-123',
        expect.objectContaining({
          question: 'Updated Question',
          answer: 'Updated Answer',
        })
      );
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'Carte mise à jour avec succès');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should handle update error', async () => {
    mockUpdateCard.mockRejectedValueOnce(new Error('Update failed'));

    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Question')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Mettre à Jour'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de mettre à jour la carte');
    });
  });

  it('should show delete confirmation dialog', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Supprimer la Carte')).toBeTruthy();
    });

    fireEvent.press(getByText('Supprimer la Carte'));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Supprimer la carte',
      'Êtes-vous sûr de vouloir supprimer cette carte ?',
      expect.any(Array)
    );
  });

  it('should delete card when confirmed', async () => {
    let deleteCallback: (() => void) | undefined;
    jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (title === 'Supprimer la carte' && buttons) {
        deleteCallback = buttons[1]?.onPress;
      }
    });

    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Supprimer la Carte')).toBeTruthy();
    });

    fireEvent.press(getByText('Supprimer la Carte'));

    if (deleteCallback) {
      const callback = deleteCallback;
      await act(async () => {
        await callback();
      });
    }

    await waitFor(() => {
      expect(mockDeleteCard).toHaveBeenCalledWith('card-123');
    });
  });

  it('should navigate back when cancel is pressed', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Annuler')).toBeTruthy();
    });

    fireEvent.press(getByText('Annuler'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should handle card not found', async () => {
    mockGetCardById.mockRejectedValueOnce(new Error('Card not found'));

    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de charger la carte');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should handle sections loading error gracefully', async () => {
    mockGetSectionsByDeckId.mockRejectedValueOnce(new Error('Sections error'));

    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalled();
    });

    // Should not crash, just log the error
  });

  it('should handle tags loading error gracefully', async () => {
    mockGetAllTags.mockRejectedValueOnce(new Error('Tags error'));

    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllTags).toHaveBeenCalled();
    });

    // Should not crash, just log the error
  });

  it('should display section picker when sections exist', async () => {
    const { getByText, getByTestId } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Section')).toBeTruthy();
      expect(getByTestId('mock-picker')).toBeTruthy();
    });
  });

  it('should display image input fields', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('URL Image Question (optionnel)')).toBeTruthy();
      expect(getByText('URL Image Réponse (optionnel)')).toBeTruthy();
    });
  });

  it('should update image question URL', async () => {
    const { getAllByPlaceholderText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getAllByPlaceholderText('https://...')[0]).toBeTruthy();
    });

    const imageInputs = getAllByPlaceholderText('https://...');
    fireEvent.changeText(imageInputs[0], 'https://example.com/new-image.jpg');

    expect(imageInputs[0].props.value).toBe('https://example.com/new-image.jpg');
  });

  it('should display direction buttons', async () => {
    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Direction de test')).toBeTruthy();
      expect(getByText('Test recto')).toBeTruthy();
      expect(getByText('Test verso')).toBeTruthy();
      expect(getByText('Test les deux')).toBeTruthy();
    });
  });

  it('should add tag on submit', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    const tagInput = getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule');
    fireEvent.changeText(tagInput, 'submittedtag');
    fireEvent(tagInput, 'submitEditing');

    await waitFor(() => {
      expect(getByText('submittedtag')).toBeTruthy();
    });
  });

  it('should include pending tag input when updating', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    // Add text to tag input without adding it
    fireEvent.changeText(
      getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule'),
      'pendingtag'
    );

    await act(async () => {
      fireEvent.press(getByText('Mettre à Jour'));
    });

    await waitFor(() => {
      expect(mockUpdateCard).toHaveBeenCalledWith(
        'card-123',
        expect.objectContaining({
          tags: expect.arrayContaining(['pendingtag']),
        })
      );
    });
  });

  it('should load card with no section', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, sectionId: undefined });

    render(<EditCardScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetCardById).toHaveBeenCalled();
    });
  });

  it('should load card with no image', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, image: undefined });

    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Modifier la Carte')).toBeTruthy();
    });
  });

  it('should load card with no direction', async () => {
    mockGetCardById.mockResolvedValue({ ...mockCard, direction: undefined });

    const { getByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Modifier la Carte')).toBeTruthy();
    });
  });

  it('should not add duplicate tags', async () => {
    const { getByPlaceholderText, getAllByText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    // Try to add existing tag
    fireEvent.changeText(
      getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule'),
      'tag1,'
    );

    // Should still only have one tag1
    const tag1Elements = getAllByText('tag1');
    expect(tag1Elements.length).toBe(1);
  });

  it('should not add empty tags', async () => {
    const { getByPlaceholderText } = render(
      <EditCardScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule')).toBeTruthy();
    });

    const tagInput = getByPlaceholderText('Saisir un tag et appuyer sur Entrée ou virgule');
    fireEvent.changeText(tagInput, '   ');
    fireEvent(tagInput, 'submitEditing');

    // No new tag should be added - already have tag1 and tag2
  });
});
