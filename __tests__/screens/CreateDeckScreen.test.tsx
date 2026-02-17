import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { CreateDeckScreen } from '../../src/screens/CreateDeckScreen';

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = { params: {} } as any;

// Mock learningService
const mockCreateDeck = jest.fn();
const mockGetAllDecks = jest.fn();
jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    createDeck: (...args: any[]) => mockCreateDeck(...args),
    getAllDecks: () => mockGetAllDecks(),
  },
}));

// Mock logger
jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

describe('CreateDeckScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue([]);
    mockCreateDeck.mockResolvedValue({
      id: 'new-deck-id',
      name: 'Test Deck',
      description: 'Test Description',
      tags: ['tag1', 'tag2'],
    });
  });

  it('should render all input fields', () => {
    const { getByTestId, getByPlaceholderText } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByTestId('deck-name-input')).toBeTruthy();
    expect(getByTestId('deck-description-input')).toBeTruthy();
    expect(getByTestId('deck-tags-input')).toBeTruthy();
    expect(getByPlaceholderText('Nom du deck')).toBeTruthy();
  });

  it('should show error alert when name is empty', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    const createButton = getByTestId('create-deck-button');
    fireEvent.press(createButton);

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez saisir un nom pour le deck');
    expect(mockCreateDeck).not.toHaveBeenCalled();
  });

  it('should show error alert when name is only whitespace', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    const nameInput = getByTestId('deck-name-input');
    fireEvent.changeText(nameInput, '   ');

    const createButton = getByTestId('create-deck-button');
    fireEvent.press(createButton);

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez saisir un nom pour le deck');
  });

  it('should create deck with valid data', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    const nameInput = getByTestId('deck-name-input');
    const descInput = getByTestId('deck-description-input');
    const tagsInput = getByTestId('deck-tags-input');

    fireEvent.changeText(nameInput, 'My New Deck');
    fireEvent.changeText(descInput, 'A description');
    fireEvent.changeText(tagsInput, 'tag1, tag2, tag3');

    const createButton = getByTestId('create-deck-button');

    await act(async () => {
      fireEvent.press(createButton);
    });

    await waitFor(() => {
      expect(mockCreateDeck).toHaveBeenCalledWith({
        name: 'My New Deck',
        description: 'A description',
        tags: ['tag1', 'tag2', 'tag3'],
        notificationsEnabled: true,
      });
    });
  });

  it('should navigate back after successful creation', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), 'Test Deck');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'Deck créé avec succès');
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should handle creation error', async () => {
    mockCreateDeck.mockRejectedValueOnce(new Error('Network error'));

    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), 'Test Deck');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Impossible de créer le deck: Network error'
      );
    });
  });

  it('should handle non-Error rejection', async () => {
    mockCreateDeck.mockRejectedValueOnce('String error');

    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), 'Test Deck');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Impossible de créer le deck: String error'
      );
    });
  });

  it('should navigate back when cancel is pressed', () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    const cancelButton = getByTestId('cancel-button');
    fireEvent.press(cancelButton);

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should trim whitespace from inputs', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), '  Trimmed Name  ');
    fireEvent.changeText(getByTestId('deck-description-input'), '  Trimmed Desc  ');
    fireEvent.changeText(getByTestId('deck-tags-input'), ' tag1 , tag2 ');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(mockCreateDeck).toHaveBeenCalledWith({
        name: 'Trimmed Name',
        description: 'Trimmed Desc',
        tags: ['tag1', 'tag2'],
        notificationsEnabled: true,
      });
    });
  });

  it('should filter empty tags', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), 'Test');
    fireEvent.changeText(getByTestId('deck-tags-input'), 'tag1, , , tag2, ');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(mockCreateDeck).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['tag1', 'tag2'],
        })
      );
    });
  });

  it('should create deck without tags', async () => {
    const { getByTestId } = render(
      <CreateDeckScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByTestId('deck-name-input'), 'No Tags Deck');

    await act(async () => {
      fireEvent.press(getByTestId('create-deck-button'));
    });

    await waitFor(() => {
      expect(mockCreateDeck).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: [],
        })
      );
    });
  });
});
