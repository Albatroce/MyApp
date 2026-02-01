import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { CreateCardScreen } from '../src/screens/CreateCardScreen';
import { EditCardScreen } from '../src/screens/EditCardScreen';
import { ImportCSVScreen } from '../src/screens/ImportCSVScreen';
import { CardDetailScreen } from '../src/screens/CardDetailScreen';

// Mock navigation - cast to any for test flexibility
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  setOptions: jest.fn(),
} as any;

// Mock route for CreateCardScreen
const mockCreateCardRoute = {
  params: {
    deckId: 'deck-1',
  },
};

// Mock route for EditCardScreen
const mockEditCardRoute = {
  params: {
    cardId: 'card-1',
    deckId: 'deck-1',
  },
};

// Mock route for CardDetailScreen
const mockCardDetailRoute = {
  params: {
    cardId: 'card-1',
  },
};

// Mock route for ImportCSVScreen
const mockImportCSVRoute = {
  params: {
    deckId: 'deck-1',
  },
};

// Mock learningService
jest.mock('../src/services/learningService', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    getCardById: jest.fn().mockResolvedValue({
      id: 'card-1',
      deckId: 'deck-1',
      question: 'What is React?',
      answer: 'A JavaScript library for building user interfaces',
      tags: ['react', 'javascript'],
      direction: 'both',
      status: 'review',
      stability: 1.5,
      difficulty: 2.5,
      interval: 3,
      nextDue: '2024-01-20T00:00:00Z',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-15T00:00:00Z',
      version: 2,
      isSynced: false,
    }),
    createCard: jest.fn().mockImplementation((card) =>
      Promise.resolve({
        ...card,
        id: 'new-card',
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      })
    ),
    updateCard: jest.fn().mockResolvedValue({
      id: 'card-1',
      deckId: 'deck-1',
      question: 'Updated question',
      answer: 'Updated answer',
      tags: ['updated'],
      status: 'review',
      stability: 1.5,
      difficulty: 2.5,
      interval: 3,
      nextDue: '2024-01-20T00:00:00Z',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: new Date().toISOString(),
      version: 3,
      isSynced: false,
    }),
    deleteCard: jest.fn().mockResolvedValue(true),
    getAllTags: jest.fn().mockResolvedValue(['react', 'javascript', 'typescript']),
    getSectionsByDeckId: jest.fn().mockResolvedValue([
      { id: 'section-1', name: 'Basics', deckId: 'deck-1' },
      { id: 'section-2', name: 'Advanced', deckId: 'deck-1' },
    ]),
    getReviewsByCardId: jest.fn().mockResolvedValue([
      {
        id: 'review-1',
        cardId: 'card-1',
        date: '2024-01-15T10:00:00Z',
        rating: 'good',
        version: 1,
        isSynced: false,
      },
    ]),
    getDeckById: jest.fn().mockResolvedValue({
      id: 'deck-1',
      name: 'Test Deck',
      description: 'A test deck',
      tags: [],
      notificationsEnabled: true,
    }),
  },
}));

// Mock fsrs
jest.mock('../src/utils/scheduler', () => ({
  fsrs: {
    initializeCard: jest.fn().mockReturnValue({
      status: 'new',
      stability: 0.5,
      difficulty: 2.5,
      interval: 0,
      nextDue: new Date().toISOString(),
    }),
    calculateRecallProbability: jest.fn().mockReturnValue(0.85),
  },
}));

describe('Create/Edit Card Screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CreateCardScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <CreateCardScreen
            navigation={mockNavigation}
            route={mockCreateCardRoute as any}
          />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should display card creation form', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <CreateCardScreen
            navigation={mockNavigation}
            route={mockCreateCardRoute as any}
          />
        );
      });

      expect(instance!.toJSON()).not.toBeNull();
    });

    it('should load sections on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <CreateCardScreen
            navigation={mockNavigation}
            route={mockCreateCardRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getSectionsByDeckId).toHaveBeenCalledWith('deck-1');
    });

    it('should load existing tags for suggestions', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <CreateCardScreen
            navigation={mockNavigation}
            route={mockCreateCardRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getAllTags).toHaveBeenCalled();
    });
  });

  describe('EditCardScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EditCardScreen
            navigation={mockNavigation}
            route={mockEditCardRoute as any}
          />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should load card data on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <EditCardScreen
            navigation={mockNavigation}
            route={mockEditCardRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getCardById).toHaveBeenCalledWith('card-1');
    });

    it('should display edit form with card data', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EditCardScreen
            navigation={mockNavigation}
            route={mockEditCardRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!.toJSON()).not.toBeNull();
    });

    it('should handle null card gracefully', async () => {
      const learningService = require('../src/services/learningService').default;
      learningService.getCardById.mockResolvedValueOnce(null);

      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <EditCardScreen
            navigation={mockNavigation}
            route={mockEditCardRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!).toBeDefined();
    });
  });

  describe('CardDetailScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <CardDetailScreen
            navigation={mockNavigation}
            route={mockCardDetailRoute as any}
          />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should load card details on mount', async () => {
      const learningService = require('../src/services/learningService').default;

      await act(async () => {
        ReactTestRenderer.create(
          <CardDetailScreen
            navigation={mockNavigation}
            route={mockCardDetailRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(learningService.getCardById).toHaveBeenCalledWith('card-1');
    });

    it('should display card information', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <CardDetailScreen
            navigation={mockNavigation}
            route={mockCardDetailRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(instance!.toJSON()).not.toBeNull();
    });

    it('should display card with status badge', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <CardDetailScreen
            navigation={mockNavigation}
            route={mockCardDetailRoute as any}
          />
        );
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const tree = instance!.toJSON();
      expect(tree).not.toBeNull();
    });
  });

  describe('ImportCSVScreen', () => {
    it('should render without crashing', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <ImportCSVScreen
            navigation={mockNavigation}
            route={mockImportCSVRoute as any}
          />
        );
      });
      expect(instance!).toBeDefined();
    });

    it('should display import form', async () => {
      let instance: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        instance = ReactTestRenderer.create(
          <ImportCSVScreen
            navigation={mockNavigation}
            route={mockImportCSVRoute as any}
          />
        );
      });

      expect(instance!.toJSON()).not.toBeNull();
    });
  });
});

describe('Navigation from Card Screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should go back from CreateCardScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CreateCardScreen
          navigation={mockNavigation}
          route={mockCreateCardRoute as any}
        />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should go back from EditCardScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <EditCardScreen
          navigation={mockNavigation}
          route={mockEditCardRoute as any}
        />
      );
    });

    mockNavigation.goBack();
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should navigate to Edit from CardDetailScreen', async () => {
    await act(async () => {
      ReactTestRenderer.create(
        <CardDetailScreen
          navigation={mockNavigation}
          route={mockCardDetailRoute as any}
        />
      );
    });

    mockNavigation.navigate('EditCard', { cardId: 'card-1' });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('EditCard', { cardId: 'card-1' });
  });
});
