import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { CreateTestScreen } from '../../src/screens/CreateTestScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = {
  params: { deckId: 'deck-123' },
} as any;

const mockCreateTest = jest.fn();

jest.mock('../../src/services/testService', () => ({
  testService: {
    createTest: (...args: any[]) => mockCreateTest(...args),
  },
}));

describe('CreateTestScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockCreateTest.mockResolvedValue({ id: 'test-1', name: 'Test' });
  });

  it('should render the create test form', () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Créer un test')).toBeTruthy();
    expect(getByText('Nom du test')).toBeTruthy();
    expect(getByPlaceholderText('Ex: Test de connaissances')).toBeTruthy();
  });

  it('should navigate back when back button is pressed', () => {
    const { getByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('← Retour'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should show error when saving without test name', async () => {
    const { getByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    await act(async () => {
      fireEvent.press(getByText('Enregistrer le test'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez saisir un nom pour le test');
  });

  it('should show error when saving without questions', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByPlaceholderText('Ex: Test de connaissances'), 'Mon test');

    await act(async () => {
      fireEvent.press(getByText('Enregistrer le test'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez ajouter au moins une question');
  });

  it('should show error when adding question without text', async () => {
    const { getByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez saisir le texte de la question');
  });

  it('should add a text question', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Quelle est la capitale de la France?');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('Questions (1)')).toBeTruthy();
    expect(getByText('1. Quelle est la capitale de la France? (text)')).toBeTruthy();
  });

  it('should switch question type to yes-no', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Oui/Non'));
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'La terre est-elle ronde?');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('1. La terre est-elle ronde? (yes-no)')).toBeTruthy();
  });

  it('should switch question type to multiple-choice', () => {
    const { getByText, queryByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));

    expect(getByText('Options')).toBeTruthy();
    expect(queryByPlaceholderText('Ajouter une option')).toBeTruthy();
  });

  it('should show error for multiple-choice without enough options', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Quelle couleur?');

    // Add only one option
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Rouge');
    fireEvent.press(getByText('+'));

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Erreur',
      'Veuillez ajouter au moins 2 options pour une question à choix multiples'
    );
  });

  it('should add options to multiple-choice question', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));

    // Add first option
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Option A');
    fireEvent.press(getByText('+'));

    // Add second option
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Option B');
    fireEvent.press(getByText('+'));

    expect(getByText('Option A')).toBeTruthy();
    expect(getByText('Option B')).toBeTruthy();
  });

  it('should not add empty options', () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));

    // Try to add empty option
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), '   ');
    fireEvent.press(getByText('+'));

    // Should still show "Options" label but no option items
    expect(getByText('Options')).toBeTruthy();
  });

  it('should remove options from multiple-choice question', async () => {
    const { getByText, getByPlaceholderText, queryByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));

    // Add an option
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Option to remove');
    fireEvent.press(getByText('+'));

    expect(getByText('Option to remove')).toBeTruthy();

    // Remove the option (× button)
    fireEvent.press(getByText('×'));

    expect(queryByText('Option to remove')).toBeNull();
  });

  it('should add multiple-choice question with enough options', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.press(getByText('Choix multiples'));
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Choisissez une couleur');

    // Add two options
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Rouge');
    fireEvent.press(getByText('+'));
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Bleu');
    fireEvent.press(getByText('+'));

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('1. Choisissez une couleur (multiple-choice)')).toBeTruthy();
  });

  it('should remove a question', async () => {
    const { getByText, getByPlaceholderText, queryByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Add a question
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Question à supprimer');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('1. Question à supprimer (text)')).toBeTruthy();

    // Remove the question
    fireEvent.press(getByText('Supprimer'));

    expect(queryByText('1. Question à supprimer (text)')).toBeNull();
    expect(getByText('Questions (0)')).toBeTruthy();
  });

  it('should switch back to text type and clear options', () => {
    const { getByText, getByPlaceholderText, queryByText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Switch to multiple choice and add option
    fireEvent.press(getByText('Choix multiples'));
    fireEvent.changeText(getByPlaceholderText('Ajouter une option'), 'Option 1');
    fireEvent.press(getByText('+'));

    expect(getByText('Option 1')).toBeTruthy();

    // Switch back to text type
    fireEvent.press(getByText('Texte'));

    // Options should not be visible
    expect(queryByText('Option 1')).toBeNull();
  });

  it('should save test successfully', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Fill in test name
    fireEvent.changeText(getByPlaceholderText('Ex: Test de connaissances'), 'Mon test');

    // Add a question
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Question 1?');
    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    // Save the test
    await act(async () => {
      fireEvent.press(getByText('Enregistrer le test'));
    });

    await waitFor(() => {
      expect(mockCreateTest).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Mon test',
          deckId: 'deck-123',
          questions: expect.arrayContaining([
            expect.objectContaining({
              question: 'Question 1?',
            }),
          ]),
        })
      );
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'Test créé avec succès', expect.any(Array));
    });
  });

  it('should navigate back after successful save', async () => {
    // Mock Alert.alert to capture the callback
    let alertCallback: (() => void) | undefined;
    jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (title === 'Succès' && buttons && buttons[0] && buttons[0].onPress) {
        alertCallback = buttons[0].onPress;
      }
    });

    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Fill form and save
    fireEvent.changeText(getByPlaceholderText('Ex: Test de connaissances'), 'Test');
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Q1');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    await act(async () => {
      fireEvent.press(getByText('Enregistrer le test'));
    });

    // Trigger the OK callback
    if (alertCallback) {
      alertCallback();
    }

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should handle save error', async () => {
    mockCreateTest.mockRejectedValueOnce(new Error('Save failed'));

    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    fireEvent.changeText(getByPlaceholderText('Ex: Test de connaissances'), 'Test');
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Question?');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    await act(async () => {
      fireEvent.press(getByText('Enregistrer le test'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de créer le test');
    });
  });

  it('should display current questions count', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Questions (0)')).toBeTruthy();

    // Add first question
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Q1');
    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('Questions (1)')).toBeTruthy();

    // Add second question
    fireEvent.changeText(getByPlaceholderText('Texte de la question'), 'Q2');
    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    expect(getByText('Questions (2)')).toBeTruthy();
  });

  it('should clear current question form after adding', async () => {
    const { getByText, getByPlaceholderText } = render(
      <CreateTestScreen navigation={mockNavigation} route={mockRoute} />
    );

    const questionInput = getByPlaceholderText('Texte de la question');
    fireEvent.changeText(questionInput, 'My Question');

    await act(async () => {
      fireEvent.press(getByText('+ Ajouter la question'));
    });

    // Question input should be cleared
    expect(questionInput.props.value).toBe('');
  });
});
