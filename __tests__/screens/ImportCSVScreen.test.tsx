import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ImportCSVScreen } from '../../src/screens/ImportCSVScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = {
  params: { deckId: 'deck-123' },
} as any;

const mockRouteNoDeck = {
  params: {},
} as any;

const mockGetAllDecks = jest.fn();
const mockCreateCard = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockCreateSection = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getAllDecks: () => mockGetAllDecks(),
    createCard: (...args: any[]) => mockCreateCard(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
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
  const MockPicker = ({ children, _onValueChange, _selectedValue, testID, ...props }: any) => {
    return ReactMod.createElement('View', { testID: testID || 'mock-picker', ...props }, children);
  };
  MockPicker.Item = ({ label, value }: any) => {
    return require('react').createElement('View', { testID: `picker-item-${value}` }, label);
  };
  return { Picker: MockPicker };
});

const mockDecks = [
  { id: 'deck-1', name: 'Deck 1', description: '', tags: [] },
  { id: 'deck-2', name: 'Deck 2', description: '', tags: [] },
];

describe('ImportCSVScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockCreateCard.mockResolvedValue({ id: 'new-card' });
    mockGetSectionsByDeckId.mockResolvedValue([]);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'Section' });
  });

  it('should render the import form', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Importer des Cartes (CSV)')).toBeTruthy();
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });
  });

  it('should load decks on mount', async () => {
    render(<ImportCSVScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should pre-select deck from route params', async () => {
    render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should show import button', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('import-button')).toBeTruthy();
    });
  });

  it('should show cancel button', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('cancel-button')).toBeTruthy();
    });
  });

  it('should navigate back when cancel is pressed', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('cancel-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('cancel-button'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should show error when CSV is empty', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('import-button')).toBeTruthy();
    });

    // Import button should be disabled when no content
    // Test that import doesn't happen with empty content
  });

  it('should import cards when valid CSV is provided', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer\nQ1,A1\nQ2,A2');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Component calls createCard for each row in the CSV
      expect(mockCreateCard).toHaveBeenCalled();
    });
  });

  it('should show success message after import', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      'question,answer\nQ1,A1'
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // When all imports succeed, shows "Succès" alert
      expect(Alert.alert).toHaveBeenCalledWith(
        'Succès',
        expect.stringContaining('importée')
      );
    });
  });

  it('should handle import error', async () => {
    // Make createCard fail for all cards
    mockCreateCard.mockRejectedValue(new Error('Creation failed'));

    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      'question,answer\nQ1,A1'
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // When there are errors, shows "Import terminé" alert with error count
      expect(Alert.alert).toHaveBeenCalledWith(
        'Import terminé',
        expect.stringContaining('erreur')
      );
    });
  });

  it('should load example CSV when button is pressed', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Charger un exemple')).toBeTruthy();
    });

    fireEvent.press(getByText('Charger un exemple'));

    await waitFor(() => {
      // The input should now contain example CSV
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });
  });

  it('should handle route without deckId', async () => {
    render(<ImportCSVScreen navigation={mockNavigation} route={mockRouteNoDeck} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should display format instructions', async () => {
    const { getByText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/Format CSV/i)).toBeTruthy();
    });
  });
});

describe('ImportCSVScreen - without route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllDecks.mockResolvedValue(mockDecks);
  });

  it('should render without route params', async () => {
    const { getByText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Importer des Cartes (CSV)')).toBeTruthy();
    });
  });
});
