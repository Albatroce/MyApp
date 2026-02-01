import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { QuestionnaireScreen } from '../../src/screens/QuestionnaireScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = { params: {} } as any;

const mockGetAllTests = jest.fn();
const mockCreateExecution = jest.fn();
const mockUpdateExecution = jest.fn();

jest.mock('../../src/services/testService', () => ({
  testService: {
    getAllTests: () => mockGetAllTests(),
    createExecution: (...args: any[]) => mockCreateExecution(...args),
    updateExecution: (...args: any[]) => mockUpdateExecution(...args),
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

const mockTests = [
  {
    id: 'test-1',
    deckId: 'deck-1',
    name: 'Test Quiz 1',
    questions: [
      {
        id: 'q1',
        testId: 'test-1',
        question: 'What is React?',
        type: 'text' as const,
        correctAnswer: 'A JavaScript library',
      },
      {
        id: 'q2',
        testId: 'test-1',
        question: 'Is TypeScript typed?',
        type: 'yes-no' as const,
        correctAnswer: 'Oui',
      },
      {
        id: 'q3',
        testId: 'test-1',
        question: 'Which is a JS framework?',
        type: 'single-choice' as const,
        options: ['React', 'Python', 'Java'],
        correctAnswer: 0,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const mockEmptyTest = {
  id: 'test-empty',
  deckId: 'deck-1',
  name: 'Empty Test',
  questions: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('QuestionnaireScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllTests.mockResolvedValue(mockTests);
    mockCreateExecution.mockResolvedValue({ id: 'exec-1' });
    mockUpdateExecution.mockResolvedValue({});
  });

  it('should render the test list', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Lancer un test')).toBeTruthy();
    });
  });

  it('should load tests on mount', async () => {
    render(<QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllTests).toHaveBeenCalled();
    });
  });

  it('should display available tests', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });
  });

  it('should show empty state when no tests', async () => {
    mockGetAllTests.mockResolvedValueOnce([]);

    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Aucun test disponible')).toBeTruthy();
    });
  });

  it('should start test when selected', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(mockCreateExecution).toHaveBeenCalledWith('test-1', 'Test Quiz 1');
    });
  });

  it('should show error when starting test with no questions', async () => {
    mockGetAllTests.mockResolvedValueOnce([mockEmptyTest]);

    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Empty Test')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Empty Test'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Ce test ne contient aucune question');
  });

  it('should display first question after starting test', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByText('What is React?')).toBeTruthy();
    });
  });

  it('should display text input for text questions', async () => {
    const { getByText, getByPlaceholderText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByPlaceholderText('Votre réponse')).toBeTruthy();
    });
  });

  it('should show error when trying to proceed without answer', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByText('Suivant')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Suivant'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Veuillez répondre à la question');
  });

  it('should proceed to next question after answering', async () => {
    const { getByText, getByPlaceholderText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByPlaceholderText('Votre réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Votre réponse'), 'My answer');

    await act(async () => {
      fireEvent.press(getByText('Suivant'));
    });

    // Should now show yes-no question
    await waitFor(() => {
      expect(getByText('Is TypeScript typed?')).toBeTruthy();
    });
  });

  it('should display yes/no buttons for yes-no questions', async () => {
    const { getByText, getByPlaceholderText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    // Answer first question
    await waitFor(() => {
      expect(getByPlaceholderText('Votre réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Votre réponse'), 'Answer');

    await act(async () => {
      fireEvent.press(getByText('Suivant'));
    });

    // Should show yes/no buttons
    await waitFor(() => {
      expect(getByText('Oui')).toBeTruthy();
      expect(getByText('Non')).toBeTruthy();
    });
  });

  it('should handle yes-no answer selection', async () => {
    const { getByText, getByPlaceholderText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    // Answer first question
    await waitFor(() => {
      expect(getByPlaceholderText('Votre réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Votre réponse'), 'Answer');

    await act(async () => {
      fireEvent.press(getByText('Suivant'));
    });

    // Select Yes
    await waitFor(() => {
      expect(getByText('Oui')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Oui'));
    });
  });

  it('should complete test and show alert', async () => {
    mockGetAllTests.mockResolvedValueOnce([{
      ...mockTests[0],
      questions: [mockTests[0].questions[0]], // Only one question
    }]);

    const { getByText, getByPlaceholderText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByPlaceholderText('Votre réponse')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Votre réponse'), 'Final answer');

    await act(async () => {
      fireEvent.press(getByText('Terminer'));
    });

    await waitFor(() => {
      expect(mockUpdateExecution).toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalledWith(
        'Test terminé',
        'Votre test a été enregistré avec succès',
        expect.any(Array)
      );
    });
  });

  it('should handle execution creation error', async () => {
    mockCreateExecution.mockRejectedValueOnce(new Error('Creation failed'));

    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    expect(Alert.alert).toHaveBeenCalledWith('Erreur', 'Impossible de démarrer le test');
  });

  it('should show progress indicator', async () => {
    const { getByText } = render(
      <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Test Quiz 1')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Test Quiz 1'));
    });

    await waitFor(() => {
      expect(getByText(/Question 1/)).toBeTruthy();
    });
  });
});
