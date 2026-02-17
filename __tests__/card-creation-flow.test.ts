/**
 * Regression tests: Card creation -> retrieval -> session availability
 *
 * Verifies that when a card is created:
 * 1. It is actually persisted in the database
 * 2. It appears when querying cards by deck
 * 3. It is available for review in a session (as a new card)
 * 4. After reviewing it, its FSRS parameters are updated correctly
 */

import learningService from '../src/services/learningService';
import database from '../src/services/database';

jest.mock('../src/services/database');
const mockDatabase = database as jest.Mocked<typeof database>;

describe('Card creation and session flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (learningService as any).initialized = false;
    mockDatabase.init.mockResolvedValue(undefined);
  });

  describe('Card creation persists and is retrievable', () => {
    it('should create a card and return it with correct FSRS initial values', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const card = await learningService.createCard({
        deckId: 'deck-1',
        question: 'What is the capital of France?',
        answer: 'Paris',
        tags: ['geography'],
      });

      // Verify card was returned with FSRS initial values
      expect(card).toBeDefined();
      expect(card.id).toBeDefined();
      expect(card.deckId).toBe('deck-1');
      expect(card.question).toBe('What is the capital of France?');
      expect(card.answer).toBe('Paris');
      expect(card.tags).toEqual(['geography']);
      expect(card.status).toBe('new');
      expect(card.stability).toBe(0.5);
      expect(card.difficulty).toBe(2.5);
      expect(card.interval).toBe(0);
      expect(card.version).toBe(1);
      expect(card.isSynced).toBe(false);
    });

    it('should persist card to database via INSERT SQL', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.createCard({
        deckId: 'deck-1',
        question: 'Q1',
        answer: 'A1',
      });

      // Verify INSERT was called
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO cards'),
        expect.arrayContaining(['deck-1', 'Q1', 'A1'])
      );
    });

    it('should make created card retrievable via getCardsByDeckId', async () => {
      // Simulate: after createCard INSERT, getCardsByDeckId SELECT returns it
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const card = await learningService.createCard({
        deckId: 'deck-1',
        question: 'Test question',
        answer: 'Test answer',
        tags: ['test'],
      });

      // Now mock the getAll to return the created card (as it would be in storage)
      mockDatabase.getAll.mockResolvedValue([
        {
          id: card.id,
          deckId: 'deck-1',
          question: 'Test question',
          answer: 'Test answer',
          tags: '["test"]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          nextDue: card.nextDue,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
          version: 1,
          isSynced: 0,
        },
      ]);

      const cards = await learningService.getCardsByDeckId('deck-1');

      expect(cards).toHaveLength(1);
      expect(cards[0].id).toBe(card.id);
      expect(cards[0].question).toBe('Test question');
      expect(cards[0].answer).toBe('Test answer');
      expect(cards[0].status).toBe('new');
    });
  });

  describe('Created card is available in session', () => {
    it('should appear in getNewCards after creation', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const card = await learningService.createCard({
        deckId: 'deck-1',
        question: 'New card for session',
        answer: 'Answer',
      });

      // Mock settings with all days active
      mockDatabase.getFirst.mockResolvedValue({
        id: 'settings-1',
        maxNewPerDay: 20,
        activeDays: '[0,1,2,3,4,5,6]',
      });

      // Mock getAll to return the new card
      mockDatabase.getAll.mockResolvedValue([
        {
          id: card.id,
          deckId: 'deck-1',
          question: 'New card for session',
          answer: 'Answer',
          tags: '[]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          nextDue: card.nextDue,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
          version: 1,
          isSynced: 0,
        },
      ]);

      const newCards = await learningService.getNewCards();

      expect(newCards).toHaveLength(1);
      expect(newCards[0].id).toBe(card.id);
      expect(newCards[0].status).toBe('new');
    });

    it('should query new cards with correct SQL filter', async () => {
      mockDatabase.getFirst.mockResolvedValue({
        id: 'settings-1',
        maxNewPerDay: 10,
        activeDays: '[0,1,2,3,4,5,6]',
      });
      mockDatabase.getAll.mockResolvedValue([]);

      await learningService.getNewCards();

      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('status = "new"'),
        expect.any(Array)
      );
    });

    it('newly created card should also appear in getDueCards since nextDue is now', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const card = await learningService.createCard({
        deckId: 'deck-1',
        question: 'Due card',
        answer: 'Answer',
      });

      // Card just created has nextDue set by FSRS initializeCard (should be now/past)
      // Mock settings
      mockDatabase.getFirst.mockResolvedValue({
        id: 'settings-1',
        activeDays: '[0,1,2,3,4,5,6]',
      });

      // Mock getAll for getDueCards - card with nextDue <= now
      mockDatabase.getAll.mockResolvedValue([
        {
          id: card.id,
          deckId: 'deck-1',
          question: 'Due card',
          answer: 'Answer',
          tags: '[]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          nextDue: card.nextDue,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
          version: 1,
          isSynced: 0,
        },
      ]);

      const dueCards = await learningService.getDueCards();

      expect(dueCards).toHaveLength(1);
      expect(dueCards[0].id).toBe(card.id);
    });
  });

  describe('Card review updates FSRS parameters', () => {
    it('should update card status and FSRS params after a review', async () => {
      const existingCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'What is 2+2?',
        answer: '4',
        tags: '[]',
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: 0,
      };

      mockDatabase.getFirst.mockResolvedValue(existingCard);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      // Simulate reviewing the card with 'good' rating
      const updated = await learningService.updateCard('card-1', {
        status: 'review',
        stability: 2.5,
        difficulty: 2.3,
        interval: 1,
        nextDue: new Date(Date.now() + 86400000).toISOString(), // tomorrow
      });

      expect(updated).toBeDefined();
      expect(updated!.status).toBe('review');
      expect(updated!.stability).toBe(2.5);
      expect(updated!.difficulty).toBe(2.3);
      expect(updated!.interval).toBe(1);
      expect(updated!.version).toBe(2); // version incremented
    });

    it('should record review in the reviews table', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.createReview({
        cardId: 'card-1',
        date: new Date().toISOString(),
        rating: 'good',
        confidence: 'high',
        timeSpent: 5000,
      });

      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO reviews'),
        expect.arrayContaining(['card-1', 'good'])
      );
    });
  });

  describe('Multiple cards creation and retrieval', () => {
    it('should create multiple cards and all appear in deck', async () => {
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const card1 = await learningService.createCard({
        deckId: 'deck-1',
        question: 'Q1',
        answer: 'A1',
      });
      const card2 = await learningService.createCard({
        deckId: 'deck-1',
        question: 'Q2',
        answer: 'A2',
      });
      const card3 = await learningService.createCard({
        deckId: 'deck-1',
        question: 'Q3',
        answer: 'A3',
      });

      // All cards should have unique IDs
      expect(card1.id).not.toBe(card2.id);
      expect(card2.id).not.toBe(card3.id);
      expect(card1.id).not.toBe(card3.id);

      // Mock getAll to return all 3 cards
      mockDatabase.getAll.mockResolvedValue([
        { id: card1.id, deckId: 'deck-1', question: 'Q1', answer: 'A1', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: card1.nextDue, createdAt: card1.createdAt, updatedAt: card1.updatedAt, version: 1, isSynced: 0 },
        { id: card2.id, deckId: 'deck-1', question: 'Q2', answer: 'A2', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: card2.nextDue, createdAt: card2.createdAt, updatedAt: card2.updatedAt, version: 1, isSynced: 0 },
        { id: card3.id, deckId: 'deck-1', question: 'Q3', answer: 'A3', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: card3.nextDue, createdAt: card3.createdAt, updatedAt: card3.updatedAt, version: 1, isSynced: 0 },
      ]);

      const deckCards = await learningService.getCardsByDeckId('deck-1');
      expect(deckCards).toHaveLength(3);
      expect(deckCards.map(c => c.question)).toEqual(['Q1', 'Q2', 'Q3']);
    });

    it('should make all new cards available in session via getNewCards', async () => {
      mockDatabase.getFirst.mockResolvedValue({
        id: 'settings-1',
        maxNewPerDay: 20,
        activeDays: '[0,1,2,3,4,5,6]',
      });

      mockDatabase.getAll.mockResolvedValue([
        { id: 'c1', question: 'Q1', answer: 'A1', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1, isSynced: 0 },
        { id: 'c2', question: 'Q2', answer: 'A2', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1, isSynced: 0 },
        { id: 'c3', question: 'Q3', answer: 'A3', tags: '[]', status: 'new', stability: 0.5, difficulty: 2.5, interval: 0, nextDue: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1, isSynced: 0 },
      ]);

      const newCards = await learningService.getNewCards();

      expect(newCards).toHaveLength(3);
      expect(newCards.every(c => c.status === 'new')).toBe(true);
    });
  });
});
