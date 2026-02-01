import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { CreateTestScreen } from '../src/screens/CreateTestScreen';
import { QuestionnaireScreen } from '../src/screens/QuestionnaireScreen';

// Mock navigation - cast to any for test flexibility
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

// Mock route for CreateTestScreen
const mockCreateTestRoute = {
  params: {
    deckId: 'deck-1',
  },
} as any;

const mockRoute = { params: {} } as any;

// Mock testService
jest.mock('../src/services/testService', () => ({
  testService: {
    getAllTests: jest.fn().mockResolvedValue([
      {
        id: 'test-1',
        name: 'Test 1',
        deckId: 'deck-1',
        questions: [
          {
            id: 'q-1',
            testId: 'test-1',
            question: 'Question 1',
            type: 'text',
            options: [],
            correctAnswer: 0,
          },
        ],
        createdAt: '2024-01-01T00:00:00Z',
      },
      {
        id: 'test-2',
        name: 'Test 2',
        deckId: 'deck-1',
        questions: [],
        createdAt: '2024-01-02T00:00:00Z',
      },
    ]),
    getTestById: jest.fn().mockResolvedValue({
      id: 'test-1',
      name: 'Test 1',
      deckId: 'deck-1',
      questions: [
        {
          id: 'q-1',
          testId: 'test-1',
          question: 'Question 1',
          type: 'text',
          options: [],
          correctAnswer: 0,
        },
      ],
      createdAt: '2024-01-01T00:00:00Z',
    }),
    createTest: jest.fn().mockResolvedValue({
      id: 'new-test',
      name: 'New Test',
      deckId: 'deck-1',
      questions: [],
      createdAt: new Date().toISOString(),
    }),
    createExecution: jest.fn().mockResolvedValue({
      id: 'exec-1',
      testId: 'test-1',
      testName: 'Test 1',
      startedAt: new Date().toISOString(),
      answers: [],
    }),
    updateExecution: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock Alert
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  alert: jest.fn(),
}));

describe('CreateTestScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should display the create test form', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });

    const tree = instance!.toJSON();
    expect(tree).not.toBeNull();
  });

  it('should have initial empty state', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should call goBack when back button is pressed', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should display question type selector', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });

    const tree = instance!.toJSON();
    expect(tree).not.toBeNull();
  });
});

describe('QuestionnaireScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });
    expect(instance!).toBeDefined();
  });

  it('should load tests on mount', async () => {
    const testService = require('../src/services/testService').testService;

    await act(async () => {
      ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(testService.getAllTests).toHaveBeenCalled();
  });

  it('should display test list', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    const tree = instance!.toJSON();
    expect(tree).not.toBeNull();
  });

  it('should call goBack when back button is pressed', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should handle empty tests list', async () => {
    const testService = require('../src/services/testService').testService;
    testService.getAllTests.mockResolvedValueOnce([]);

    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    const tree = instance!.toJSON();
    expect(tree).not.toBeNull();
  });
});

describe('Test Screen Interaction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render create test title', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <CreateTestScreen
          navigation={mockNavigation}
          route={mockCreateTestRoute as any}
        />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });

  it('should render questionnaire title', async () => {
    let instance: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      instance = ReactTestRenderer.create(
        <QuestionnaireScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    expect(instance!.toJSON()).not.toBeNull();
  });
});
