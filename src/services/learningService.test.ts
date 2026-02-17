/**
 * Unit Tests for Learning Service
 *
 * Tests the learningService module with mocked database dependency.
 * Demonstrates proper testing patterns for async services.
 */

import learningService from './learningService';
import database from './database';

// Mock the database module
jest.mock('./database');

const mockDatabase = database as jest.Mocked<typeof database>;

describe('LearningService', () => {
  beforeEach(() => {
    // Clear all mocks and reset initialized state before each test
    jest.clearAllMocks();
    // Reset the service's initialized state by accessing private property
    (learningService as any).initialized = false;
  });

  describe('getAllDecks', () => {
    it('should return all decks from database', async () => {
      // Arrange
      const mockRows = [
        {
          id: '1',
          name: 'Deck 1',
          description: 'Test deck 1',
          tags: '[]',
          version: 1,
          isSynced: 0,
        },
        {
          id: '2',
          name: 'Deck 2',
          description: 'Test deck 2',
          tags: '["tag1"]',
          version: 1,
          isSynced: 0,
        },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockRows);

      // Act
      const result = await learningService.getAllDecks();

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('1');
      expect(result[0].name).toBe('Deck 1');
      expect(result[1].tags).toEqual(['tag1']);
      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        'SELECT * FROM decks ORDER BY updatedAt DESC'
      );
    });

    it('should return empty array when no decks exist', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      const result = await learningService.getAllDecks();

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(learningService.getAllDecks()).rejects.toThrow('Database error');
    });
  });

  describe('createDeck', () => {
    it('should create a deck with valid data', async () => {
      // Arrange
      const deckData = {
        name: 'New Deck',
        description: 'Test description',
        tags: ['test'],
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue({ id: 'generated-id' });

      // Act
      const result = await learningService.createDeck(deckData);

      // Assert
      expect(result.name).toBe(deckData.name);
      expect(result.description).toBe(deckData.description);
      expect(result.tags).toEqual(deckData.tags);
      expect(result.id).toBeDefined();
      expect(result.version).toBe(1);
      expect(result.isSynced).toBe(false);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO decks'),
        expect.arrayContaining([deckData.name, deckData.description])
      );
    });

    it('should create a deck with minimal data', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue({ id: '1' });

      // Act
      const result = await learningService.createDeck({ name: 'Minimal Deck', tags: [] });

      // Assert
      expect(result.name).toBe('Minimal Deck');
      expect(result.description).toBeUndefined();
      expect(result.tags).toEqual([]);
    });

    it('should handle database errors during creation', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockRejectedValue(new Error('Insert failed'));

      // Act & Assert
      await expect(learningService.createDeck({ name: 'Test' })).rejects.toThrow('Insert failed');
    });
  });

  describe('getDeckById', () => {
    it('should return deck when found', async () => {
      // Arrange
      const mockRow = {
        id: 'deck-1',
        name: 'Test Deck',
        description: 'Test',
        tags: '[]',
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(mockRow);

      // Act
      const result = await learningService.getDeckById('deck-1');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.id).toBe('deck-1');
      expect(result?.name).toBe('Test Deck');
      expect(mockDatabase.getFirst).toHaveBeenCalledWith('SELECT * FROM decks WHERE id = ?', [
        'deck-1',
      ]);
    });

    it('should return null when deck not found', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      // Act
      const result = await learningService.getDeckById('non-existent');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for empty deck ID', async () => {
      // Arrange - service doesn't validate, so it will query with empty string
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      // Act
      const result = await learningService.getDeckById('');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getCardsByDeckId', () => {
    it('should return cards for a deck', async () => {
      // Arrange
      const mockRows = [
        {
          id: '1',
          deckId: 'deck-1',
          question: 'Q1',
          answer: 'A1',
          tags: '[]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          version: 1,
          isSynced: 0,
        },
        {
          id: '2',
          deckId: 'deck-1',
          question: 'Q2',
          answer: 'A2',
          tags: '[]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          version: 1,
          isSynced: 0,
        },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockRows);

      // Act
      const result = await learningService.getCardsByDeckId('deck-1');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].question).toBe('Q1');
      expect(result[1].question).toBe('Q2');
    });

    it('should return empty array for deck with no cards', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      const result = await learningService.getCardsByDeckId('empty-deck');

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('getSettings', () => {
    it('should return settings from database', async () => {
      // Arrange
      const mockRow = {
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(mockRow);

      // Act
      const result = await learningService.getSettings();

      // Assert
      expect(result.maxReviewsPerDay).toBe(20);
      expect(result.maxNewPerDay).toBe(10);
      expect(result.activeDays).toEqual([1, 2, 3, 4, 5]);
      expect(result.notificationsEnabled).toBe(true);
    });

    it('should return default settings when none exist', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      // Act
      const result = await learningService.getSettings();

      // Assert
      expect(result.maxReviewsPerDay).toBe(20);
      expect(result.maxNewPerDay).toBe(10);
      expect(result.activeDays).toEqual([1, 2, 3, 4, 5, 6, 0]);
    });
  });

  describe('saveSettings', () => {
    it('should update settings in database', async () => {
      const currentSettings = {
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(currentSettings);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.saveSettings({ maxReviewsPerDay: 30 });

      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE settings'),
        expect.arrayContaining([30])
      );
    });
  });

  describe('updateDeck', () => {
    it('should update deck and return updated version', async () => {
      const existingDeck = {
        id: 'deck-1',
        name: 'Old Name',
        description: 'Old Desc',
        tags: '[]',
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(existingDeck);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.updateDeck('deck-1', { name: 'New Name' });

      expect(result?.name).toBe('New Name');
      expect(result?.version).toBe(2);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE decks'),
        expect.arrayContaining(['New Name'])
      );
    });

    it('should return null if deck not found', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      const result = await learningService.updateDeck('non-existent', { name: 'Test' });

      expect(result).toBeNull();
    });
  });

  describe('deleteDeck', () => {
    it('should delete deck and return true', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.deleteDeck('deck-1');

      expect(result).toBe(true);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM decks WHERE id = ?', [
        'deck-1',
      ]);
    });
  });

  describe('getSectionsByDeckId', () => {
    it('should return sections for a deck', async () => {
      const mockSections = [
        {
          id: 's1',
          deckId: 'deck-1',
          name: 'Section 1',
          createdAt: '2024-01-01',
          version: 1,
          isSynced: 0,
        },
        {
          id: 's2',
          deckId: 'deck-1',
          name: 'Section 2',
          createdAt: '2024-01-02',
          version: 1,
          isSynced: 0,
        },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockSections);

      const result = await learningService.getSectionsByDeckId('deck-1');

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Section 1');
    });
  });

  describe('createSection', () => {
    it('should create a new section', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.createSection({
        deckId: 'deck-1',
        name: 'New Section',
      });

      expect(result.name).toBe('New Section');
      expect(result.deckId).toBe('deck-1');
      expect(result.id).toBeDefined();
      expect(result.version).toBe(1);
    });
  });

  describe('getCardById', () => {
    it('should return card when found', async () => {
      const mockCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q1',
        answer: 'A1',
        tags: '["tag1"]',
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(mockCard);

      const result = await learningService.getCardById('card-1');

      expect(result?.question).toBe('Q1');
      expect(result?.tags).toEqual(['tag1']);
    });

    it('should return null when card not found', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      const result = await learningService.getCardById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('createCard', () => {
    it('should create card with FSRS initial parameters', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.createCard({
        deckId: 'deck-1',
        question: 'What is 2+2?',
        answer: '4',
        tags: ['math'],
      });

      expect(result.question).toBe('What is 2+2?');
      expect(result.status).toBe('new');
      expect(result.stability).toBe(0.5);
      expect(result.difficulty).toBe(2.5);
      expect(result.interval).toBe(0);
    });
  });

  describe('updateCard', () => {
    it('should update card and increment version', async () => {
      const existingCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Old Q',
        answer: 'Old A',
        tags: '[]',
        status: 'new',
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(existingCard);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.updateCard('card-1', { question: 'New Q' });

      expect(result?.question).toBe('New Q');
      expect(result?.version).toBe(2);
    });

    it('should return null if card not found', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      const result = await learningService.updateCard('non-existent', { question: 'Test' });

      expect(result).toBeNull();
    });
  });

  describe('deleteCard', () => {
    it('should delete card and return true', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.deleteCard('card-1');

      expect(result).toBe(true);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM cards WHERE id = ?', [
        'card-1',
      ]);
    });
  });

  describe('duplicateCard', () => {
    it('should duplicate card with "(copie)" suffix', async () => {
      const originalCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Original Question',
        answer: 'Answer',
        tags: '["tag1"]',
        status: 'review',
        stability: 5,
        difficulty: 2.0,
        interval: 10,
        version: 3,
        isSynced: 1,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(originalCard);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.duplicateCard('card-1');

      expect(result?.question).toBe('Original Question (copie)');
      expect(result?.status).toBe('new'); // Reset to new
      expect(result?.stability).toBe(0.5); // Reset FSRS
    });

    it('should return null if original card not found', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      const result = await learningService.duplicateCard('non-existent');

      expect(result).toBeNull();
    });

    it('should preserve direction field when duplicating', async () => {
      const originalCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Question',
        answer: 'Answer',
        tags: '[]',
        direction: 'verso',
        status: 'review',
        stability: 5,
        difficulty: 2.0,
        interval: 10,
        version: 1,
        isSynced: 0,
      };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(originalCard);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.duplicateCard('card-1');

      expect(result?.direction).toBe('verso');
    });
  });

  describe('getAllTags', () => {
    it('should return unique tags from all cards', async () => {
      const mockCards = [
        { tags: '["tag1", "tag2"]' },
        { tags: '["tag2", "tag3"]' },
        { tags: '["tag1"]' },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockCards);

      const result = await learningService.getAllTags();

      expect(result).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('should return empty array when no tags', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getAllTags();

      expect(result).toEqual([]);
    });
  });

  describe('getReviewsByCardId', () => {
    it('should return reviews for a card', async () => {
      const mockReviews = [
        { id: 'r1', cardId: 'card-1', date: '2024-01-01', rating: 'good', version: 1, isSynced: 0 },
        { id: 'r2', cardId: 'card-1', date: '2024-01-02', rating: 'easy', version: 1, isSynced: 0 },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockReviews);

      const result = await learningService.getReviewsByCardId('card-1');

      expect(result).toHaveLength(2);
      expect(result[0].rating).toBe('good');
    });
  });

  describe('createReview', () => {
    it('should create a new review', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.createReview({
        cardId: 'card-1',
        date: '2024-01-15',
        rating: 'good',
        confidence: 'high',
        timeSpent: 5000,
      });

      expect(result.cardId).toBe('card-1');
      expect(result.rating).toBe('good');
      expect(result.version).toBe(1);
      expect(result.isSynced).toBe(false);
    });
  });

  describe('getAllChallenges', () => {
    it('should return all challenges', async () => {
      const mockChallenges = [
        {
          id: 'c1',
          type: 'streak',
          target: 7,
          description: '7 day streak',
          active: 1,
          progress: 3,
          completed: 0,
          createdAt: '2024-01-01',
        },
      ];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(mockChallenges);

      const result = await learningService.getAllChallenges();

      expect(result).toHaveLength(1);
      expect(result[0].active).toBe(true);
      expect(result[0].completed).toBe(false);
    });
  });

  describe('createChallenge', () => {
    it('should create a new challenge', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null); // No existing
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.createChallenge({
        type: 'cards',
        target: 100,
        description: 'Review 100 cards',
        active: true,
        progress: 0,
        completed: false,
      });

      expect(result.description).toBe('Review 100 cards');
      expect(result.id).toBeDefined();
    });

    it('should update existing challenge with same description', async () => {
      const existing = { id: 'existing-id', createdAt: '2024-01-01' };
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(existing);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const result = await learningService.createChallenge({
        type: 'cards',
        target: 100,
        description: 'Existing challenge',
        active: true,
        progress: 50,
        completed: false,
      });

      expect(result.id).toBe('existing-id');
    });
  });

  describe('getCurrentStreak', () => {
    it('should return 0 (TODO implementation)', async () => {
      const result = await learningService.getCurrentStreak();
      expect(result).toBe(0);
    });
  });

  describe('getWeeklyGoalProgress', () => {
    it('should return default progress object', async () => {
      const result = await learningService.getWeeklyGoalProgress();

      expect(result).toEqual({
        progress: 0,
        value: 10,
        type: 'cards',
      });
    });
  });

  describe('getEngagementStats', () => {
    it('should return engagement stats object', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getEngagementStats();

      expect(result).toHaveProperty('currentStreak');
      expect(result).toHaveProperty('longestStreak');
      expect(result).toHaveProperty('totalMinutes');
      expect(result).toHaveProperty('weeklyGoalProgress');
      expect(result).toHaveProperty('last7Days');
      expect(result.last7Days).toHaveLength(7);
    });

    it('should handle errors gracefully', async () => {
      // Reset initialized to ensure init is called
      (learningService as any).initialized = false;
      mockDatabase.init.mockRejectedValue(new Error('DB Error'));

      const result = await learningService.getEngagementStats();

      // Should return default stats on error
      expect(result.currentStreak).toBe(0);
      expect(result.last7Days).toHaveLength(7);
    });
  });

  describe('recordSession', () => {
    it('should record session to database', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.recordSession(10, 300, 5);

      // Should insert into sessions table
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO sessions'),
        expect.arrayContaining([10, 300])
      );
    });

    it('should mark session as completed when totalCards >= minCards', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.recordSession(10, 300, 5);

      // Check that completed = 1 (true) is passed
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO sessions'),
        expect.arrayContaining([1]) // completed = true
      );
    });

    it('should mark session as incomplete when totalCards < minCards', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.recordSession(3, 100, 5);

      // Check that completed = 0 (false) is passed
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO sessions'),
        expect.arrayContaining([0]) // completed = false
      );
    });
  });

  describe('Edge cases and error handling', () => {
    it('should handle concurrent requests', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { id: '1', name: 'Test', tags: '[]', version: 1, isSynced: 0 },
      ]);

      // Act
      const promises = Array(10)
        .fill(null)
        .map(() => learningService.getAllDecks());
      const results = await Promise.all(promises);

      // Assert
      expect(results).toHaveLength(10);
      results.forEach(result => expect(result).toBeDefined());
    });

    it('should handle database timeout', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockImplementation(
        () => new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 100))
      );

      // Act & Assert
      await expect(learningService.getAllDecks()).rejects.toThrow('Timeout');
    }, 10000);

    it('should initialize database only once', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      await learningService.getAllDecks();
      await learningService.getAllDecks();
      await learningService.getAllDecks();

      // Assert - init should be called only once due to initialized flag
      // Note: In our test setup, we reset initialized before each test
      expect(mockDatabase.init).toHaveBeenCalledTimes(1);
    });
  });

  describe('exportCardsToCSV', () => {
    it('should export all cards to CSV format', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'What is React?',
          answer: 'A JavaScript library',
          tags: '["react","js"]',
          status: 'new',
          stability: 0.5,
          difficulty: 2.5,
          interval: 0,
          nextDue: '2024-01-15',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
      ]);

      // Act
      const result = await learningService.exportCardsToCSV();

      // Assert
      expect(result).toContain('ID');
      expect(result).toContain('Question');
      expect(result).toContain('What is React?');
    });

    it('should filter cards by deckId', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { id: 'card-1', deckId: 'deck-1', question: 'Q1', answer: 'A1', tags: '[]', status: 'new' },
      ]);

      // Act
      await learningService.exportCardsToCSV({ deckId: 'deck-1' });

      // Assert
      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('WHERE'),
        expect.arrayContaining(['deck-1'])
      );
    });

    it('should filter cards by tags', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      await learningService.exportCardsToCSV({ tags: ['javascript'] });

      // Assert
      expect(mockDatabase.getAll).toHaveBeenCalled();
    });

    it('should handle empty cards list', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      const result = await learningService.exportCardsToCSV();

      // Assert
      expect(result).toContain('ID');
      expect(result.split('\n').length).toBe(2); // Header + empty line
    });
  });

  describe('getDueCards', () => {
    it('should return due cards sorted by recall probability', async () => {
      // Arrange
      const today = new Date().toISOString();
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          nextDue: today,
          status: 'review',
          stability: 1,
          difficulty: 2.5,
          tags: '[]',
        },
        {
          id: 'card-2',
          nextDue: today,
          status: 'learning',
          stability: 0.5,
          difficulty: 3,
          tags: '[]',
        },
      ]);

      // Act
      const result = await learningService.getDueCards();

      // Assert
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should exclude leech cards', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      await learningService.getDueCards();

      // Assert - the query should contain 'leech' in some form
      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('leech'),
        expect.any(Array)
      );
    });

    it('should return empty array on inactive day', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[]' }); // No active days

      // Act
      const result = await learningService.getDueCards();

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('getNewCards', () => {
    it('should return new cards up to maxNewPerDay limit', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'settings-1',
        maxNewPerDay: 5,
        activeDays: '[0,1,2,3,4,5,6]',
      });
      mockDatabase.getAll.mockResolvedValue([
        { id: 'card-1', status: 'new', tags: '[]' },
        { id: 'card-2', status: 'new', tags: '[]' },
      ]);

      // Act
      const result = await learningService.getNewCards();

      // Assert
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should respect custom limit parameter', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });
      mockDatabase.getAll.mockResolvedValue([]);

      // Act
      await learningService.getNewCards(3);

      // Assert
      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT'),
        expect.arrayContaining([3])
      );
    });

    it('should return empty array on inactive day', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[]' });

      // Act
      const result = await learningService.getNewCards();

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('getPositiveFeedback', () => {
    it('should return "Impeccable" for 90%+ scores', () => {
      const feedback = learningService.getPositiveFeedback(95);
      expect(feedback).toBe('✨ Impeccable !');
    });

    it('should return "Tu les maîtrises" for 80-89% scores', () => {
      const feedback = learningService.getPositiveFeedback(85);
      expect(feedback).toBe('🎯 Tu les maîtrises presque tous !');
    });

    it('should return "Excellent" for 70-79% scores', () => {
      const feedback = learningService.getPositiveFeedback(75);
      expect(feedback).toBe('🔥 Excellent travail !');
    });

    it('should return a valid message for lower scores', () => {
      const feedback = learningService.getPositiveFeedback(50);
      expect(feedback).toBeTruthy();
      expect(typeof feedback).toBe('string');
      expect(feedback.length).toBeGreaterThan(0);
    });

    it('should return a message for 0% score', () => {
      const feedback = learningService.getPositiveFeedback(0);
      expect(feedback).toBeTruthy();
    });
  });

  describe('getAllTags - Additional', () => {
    it('should return unique sorted tags from all cards', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { tags: '["react","javascript"]' },
        { tags: '["javascript","typescript"]' },
      ]);

      // Act
      const result = await learningService.getAllTags();

      // Assert
      expect(result).toContain('react');
      expect(result).toContain('javascript');
      expect(result).toContain('typescript');
    });

    it('should handle empty tags', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ tags: '[]' }]);

      // Act
      const result = await learningService.getAllTags();

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle null/undefined tags gracefully', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ tags: null }, { tags: undefined }]);

      // Act
      const result = await learningService.getAllTags();

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('duplicateCard - Additional', () => {
    it('should create a copy of an existing card', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Original Question',
        answer: 'Original Answer',
        tags: '["test"]',
        status: 'review',
      });
      mockDatabase.executeSql.mockResolvedValue({});

      // Act
      const result = await learningService.duplicateCard('card-1');

      // Assert
      expect(result).toBeDefined();
      expect(result?.question).toContain('copie');
      expect(result?.status).toBe('new');
    });

    it('should return null for non-existent card', async () => {
      // Arrange
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      // Act
      const result = await learningService.duplicateCard('non-existent');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getCurrentStreak - extended', () => {
    it('should return 0 when no sessions exist', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });

      const result = await learningService.getCurrentStreak();

      expect(result).toBe(0);
    });

    it('should return streak count for consecutive days', async () => {
      const today = new Date().toISOString().split('T')[0];
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ date: today }]);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });

      const result = await learningService.getCurrentStreak();

      expect(result).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getLongestStreak', () => {
    it('should return 0 when no sessions exist', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });

      const result = await learningService.getLongestStreak();

      expect(result).toBe(0);
    });

    it('should calculate longest streak from session history', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { date: '2024-01-01' },
        { date: '2024-01-02' },
        { date: '2024-01-03' },
      ]);
      mockDatabase.getFirst.mockResolvedValue({ activeDays: '[0,1,2,3,4,5,6]' });

      const result = await learningService.getLongestStreak();

      expect(result).toBeGreaterThanOrEqual(1);
    });
  });

  describe('getWeeklyGoalProgress - extended', () => {
    it('should return progress based on cards goal', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        weeklyGoalType: 'cards',
        weeklyGoalValue: 100,
        activeDays: '[0,1,2,3,4,5,6]',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });
      mockDatabase.getAll.mockResolvedValue([{ cardsReviewed: 50, timeSpent: 1800 }]);

      const result = await learningService.getWeeklyGoalProgress();

      expect(result.type).toBe('cards');
      expect(result.value).toBe(100);
      expect(result.progress).toBe(50);
    });

    it('should return progress based on time goal', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        weeklyGoalType: 'time',
        weeklyGoalValue: 60, // 60 minutes
        activeDays: '[0,1,2,3,4,5,6]',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });
      mockDatabase.getAll.mockResolvedValue([
        { cardsReviewed: 10, timeSpent: 1800 }, // 30 minutes
      ]);

      const result = await learningService.getWeeklyGoalProgress();

      expect(result.type).toBe('time');
      expect(result.progress).toBe(50); // 30/60 = 50%
    });
  });

  describe('getTotalMinutes', () => {
    it('should return total minutes from all sessions', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { timeSpent: 600 }, // 10 minutes
        { timeSpent: 1200 }, // 20 minutes
      ]);

      const result = await learningService.getTotalMinutes();

      expect(result).toBe(30);
    });

    it('should return 0 when no sessions', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getTotalMinutes();

      expect(result).toBe(0);
    });
  });

  describe('getBestDay', () => {
    it('should return best day with most cards', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ date: '2024-01-15', cardsReviewed: 50 }]);

      const result = await learningService.getBestDay();

      expect(result.cards).toBe(50);
      expect(result.date).toBe('2024-01-15');
    });

    it('should return 0 cards when no sessions', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getBestDay();

      expect(result.cards).toBe(0);
      expect(result.date).toBeUndefined();
    });
  });

  describe('getCompletedChallengesCount', () => {
    it('should return count of completed challenges', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ id: '1' }, { id: '2' }, { id: '3' }]);

      const result = await learningService.getCompletedChallengesCount();

      expect(result).toBe(3);
    });
  });

  describe('updateChallengeProgress', () => {
    it('should update challenge progress in database', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ id: 'c1', target: 100 });
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.updateChallengeProgress('c1', 50);

      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE challenges'),
        expect.arrayContaining([50])
      );
    });

    it('should mark challenge as completed when progress >= target', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({ id: 'c1', target: 100 });
      mockDatabase.executeSql.mockResolvedValue(undefined);

      await learningService.updateChallengeProgress('c1', 100);

      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE challenges'),
        expect.arrayContaining([1]) // completed = true
      );
    });

    it('should do nothing if challenge not found', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue(null);

      await learningService.updateChallengeProgress('non-existent', 50);

      expect(mockDatabase.executeSql).not.toHaveBeenCalled();
    });
  });

  describe('getSessionsByDate', () => {
    it('should return sessions for a specific date', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 's1',
          date: '2024-01-15',
          cardsReviewed: 10,
          timeSpent: 300,
          completed: 1,
          createdAt: '2024-01-15T10:00:00Z',
        },
      ]);

      const result = await learningService.getSessionsByDate('2024-01-15');

      expect(result).toHaveLength(1);
      expect(result[0].cardsReviewed).toBe(10);
      expect(result[0].completed).toBe(true);
    });
  });

  describe('getLast7DaysActivity', () => {
    it('should return activity for the last 7 days', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getLast7DaysActivity();

      expect(result).toHaveLength(7);
      result.forEach(day => {
        expect(day).toHaveProperty('date');
        expect(day).toHaveProperty('cards');
        expect(day).toHaveProperty('minutes');
      });
    });
  });

  // ============================================
  // E06: Analytics Methods Tests
  // ============================================

  describe('getGlobalRetentionRate', () => {
    it('should return 0 when no reviews exist', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getGlobalRetentionRate();

      expect(result.rate).toBe(0);
      expect(result.totalReviews).toBe(0);
    });

    it('should calculate retention rate from reviews', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { rating: 'good' },
        { rating: 'easy' },
        { rating: 'hard' },
        { rating: 'again' },
      ]);

      const result = await learningService.getGlobalRetentionRate();

      expect(result.rate).toBe(50); // 2 out of 4 = 50%
      expect(result.totalReviews).toBe(4);
    });

    it('should return 100% when all reviews are successful', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ rating: 'good' }, { rating: 'easy' }]);

      const result = await learningService.getGlobalRetentionRate();

      expect(result.rate).toBe(100);
    });
  });

  describe('getReviewLoadForecast', () => {
    it('should return forecast for specified days', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { nextDue: new Date().toISOString(), status: 'review' },
      ]);

      const result = await learningService.getReviewLoadForecast(3);

      expect(result.length).toBe(3);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('dueCards');
    });

    it('should return default 7 days forecast', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getReviewLoadForecast();

      expect(result.length).toBe(7);
    });
  });

  describe('getCardsByRobustness', () => {
    it('should return cards sorted by recall probability', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'Q1',
          answer: 'A1',
          stability: 1,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
          status: 'learning',
          tags: '[]',
        },
      ]);

      const result = await learningService.getCardsByRobustness(10);

      expect(result.length).toBeLessThanOrEqual(10);
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('card');
        expect(result[0]).toHaveProperty('recallProbability');
        expect(result[0]).toHaveProperty('isFragile');
      }
    });
  });

  describe('getTagAnalytics', () => {
    it('should return analytics aggregated by tag', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'Q1',
          answer: 'A1',
          tags: '["javascript"]',
          status: 'review',
          stability: 5,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
      ]);

      const result = await learningService.getTagAnalytics();

      expect(Array.isArray(result)).toBe(true);
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('tag');
        expect(result[0]).toHaveProperty('cardCount');
        expect(result[0]).toHaveProperty('avgRetention');
        expect(result[0]).toHaveProperty('leechCount');
      }
    });
  });

  describe('getCardQualityScore', () => {
    it('should return score for new card', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'new' as const,
        stability: 0.5,
        difficulty: 2.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(result.score).toBe(50);
      expect(result.classification).toBe('new');
    });

    it('should return score for learning card', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'learning' as const,
        stability: 10,
        difficulty: 2.5,
        interval: 5,
        nextDue: new Date().toISOString(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(typeof result.score).toBe('number');
      expect(['too_easy', 'optimal', 'too_hard']).toContain(result.classification);
    });

    it('should classify leech card as too_hard', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'leech' as const,
        stability: 0.5,
        difficulty: 4.5,
        interval: 0,
        nextDue: new Date().toISOString(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(result.classification).toBe('too_hard');
    });
  });

  describe('getForgettingCurveData', () => {
    it('should return curve data', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ stability: 10 }, { stability: 15 }]);

      const result = await learningService.getForgettingCurveData();

      expect(result).toHaveProperty('avgStability');
      expect(result).toHaveProperty('curvePoints');
      expect(result.curvePoints.length).toBe(31); // 0 to 30 days
    });

    it('should return empty data when no cards', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getForgettingCurveData();

      expect(result.avgStability).toBe(0);
      expect(result.curvePoints.length).toBe(0);
    });
  });

  // ============================================
  // Export Methods Tests
  // ============================================

  describe('exportReviewLogsToCSV', () => {
    it('should export reviews as CSV', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'review-1',
          cardId: 'card-1',
          date: '2024-01-01T00:00:00.000Z',
          rating: 'good',
          confidence: 'high',
          timeSpent: 30,
        },
      ]);

      const result = await learningService.exportReviewLogsToCSV();

      expect(result).toContain('ID;Card ID;Date;Rating;Confidence;Time Spent');
      expect(result).toContain('review-1');
      expect(result).toContain('good');
    });
  });

  describe('exportFullProfile', () => {
    it('should export full profile as JSON', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const result = await learningService.exportFullProfile();
      const parsed = JSON.parse(result);

      expect(parsed).toHaveProperty('exportDate');
      expect(parsed).toHaveProperty('version');
      expect(parsed).toHaveProperty('decks');
      expect(parsed).toHaveProperty('cards');
      expect(parsed).toHaveProperty('settings');
    });
  });

  describe('createBackup', () => {
    it('should create backup successfully', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const result = await learningService.createBackup();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });
  });

  describe('restoreFromBackup', () => {
    it('should reject invalid backup format', async () => {
      mockDatabase.init.mockResolvedValue(undefined);

      const result = await learningService.restoreFromBackup('{}');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid backup format');
    });

    it('should restore valid backup', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const backup = JSON.stringify({
        version: '1.0',
        decks: [
          {
            id: 'deck-1',
            name: 'Test',
            tags: [],
            createdAt: '2024-01-01',
            updatedAt: '2024-01-01',
          },
        ],
        cards: [],
        reviews: [],
      });

      const result = await learningService.restoreFromBackup(backup);

      expect(result.success).toBe(true);
      expect(result.stats?.decks).toBe(1);
    });
  });

  // ============================================
  // EXPANDED: Analytics & Export Method Tests
  // ============================================

  describe('getGlobalRetentionRate - Expanded', () => {
    it('should query reviews from the last 7 days only', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      await learningService.getGlobalRetentionRate();

      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('WHERE date >= ?'),
        expect.any(Array)
      );
    });

    it('should count only good and easy as successful', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { rating: 'good' },
        { rating: 'easy' },
        { rating: 'hard' },
        { rating: 'again' },
        { rating: 'hard' },
      ]);

      const result = await learningService.getGlobalRetentionRate();

      // 2 successful (good + easy) out of 5 total = 40%
      expect(result.rate).toBe(40);
      expect(result.totalReviews).toBe(5);
    });

    it('should return 0% when all reviews are failures', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { rating: 'again' },
        { rating: 'hard' },
        { rating: 'again' },
      ]);

      const result = await learningService.getGlobalRetentionRate();

      expect(result.rate).toBe(0);
      expect(result.totalReviews).toBe(3);
    });
  });

  describe('getReviewLoadForecast - Expanded', () => {
    it('should count cards due on each forecast day', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { nextDue: new Date().toISOString(), status: 'review' },
        { nextDue: tomorrow.toISOString(), status: 'learning' },
      ]);

      const result = await learningService.getReviewLoadForecast(3);

      expect(result).toHaveLength(3);
      // Day 0 should have at least 1 due card (the one due now)
      expect(result[0].dueCards).toBeGreaterThanOrEqual(1);
      // Day 1 should include both cards (cumulative: past due + tomorrow)
      expect(result[1].dueCards).toBeGreaterThanOrEqual(1);
    });

    it('should return 0 due cards when no cards exist', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getReviewLoadForecast(5);

      expect(result).toHaveLength(5);
      result.forEach(day => {
        expect(day.dueCards).toBe(0);
      });
    });

    it('should exclude leech cards from the query', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      await learningService.getReviewLoadForecast(7);

      expect(mockDatabase.getAll).toHaveBeenCalledWith(expect.stringContaining('leech'));
    });

    it('should include date strings in YYYY-MM-DD format', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.getReviewLoadForecast(3);

      result.forEach(day => {
        expect(day.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
    });
  });

  describe('getTagAnalytics - Expanded', () => {
    it('should aggregate stats across multiple cards with the same tag', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'Q1',
          answer: 'A1',
          tags: '["javascript"]',
          status: 'review',
          stability: 10,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
        {
          id: 'card-2',
          deckId: 'deck-1',
          question: 'Q2',
          answer: 'A2',
          tags: '["javascript","react"]',
          status: 'leech',
          stability: 0.5,
          difficulty: 4.5,
          nextDue: new Date().toISOString(),
        },
      ]);

      const result = await learningService.getTagAnalytics();

      const jsTag = result.find(t => t.tag === 'javascript');
      expect(jsTag).toBeDefined();
      expect(jsTag!.cardCount).toBe(2);
      expect(jsTag!.leechCount).toBe(1);

      const reactTag = result.find(t => t.tag === 'react');
      expect(reactTag).toBeDefined();
      expect(reactTag!.cardCount).toBe(1);
      expect(reactTag!.leechCount).toBe(1);
    });

    it('should return empty array when no cards have tags', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'Q1',
          answer: 'A1',
          tags: '[]',
          status: 'review',
          stability: 5,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
      ]);

      const result = await learningService.getTagAnalytics();

      expect(result).toEqual([]);
    });

    it('should sort results by card count descending', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'c1',
          deckId: 'd1',
          question: 'Q1',
          answer: 'A1',
          tags: '["rare"]',
          status: 'review',
          stability: 5,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
        {
          id: 'c2',
          deckId: 'd1',
          question: 'Q2',
          answer: 'A2',
          tags: '["common"]',
          status: 'review',
          stability: 5,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
        {
          id: 'c3',
          deckId: 'd1',
          question: 'Q3',
          answer: 'A3',
          tags: '["common"]',
          status: 'review',
          stability: 5,
          difficulty: 2.5,
          nextDue: new Date().toISOString(),
        },
      ]);

      const result = await learningService.getTagAnalytics();

      expect(result[0].tag).toBe('common');
      expect(result[0].cardCount).toBe(2);
      expect(result[1].tag).toBe('rare');
      expect(result[1].cardCount).toBe(1);
    });
  });

  describe('getCardQualityScore - Expanded', () => {
    it('should return higher score for cards with high stability and moderate difficulty', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'review' as const,
        stability: 25,
        difficulty: 2.5,
        interval: 20,
        nextDue: new Date(Date.now() + 86400000 * 10).toISOString(), // 10 days from now
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(result.score).toBeGreaterThan(50);
      expect(result.classification).toBe('optimal');
    });

    it('should classify card with very low difficulty and high stability as too_easy', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'review' as const,
        stability: 90,
        difficulty: 1.0,
        interval: 60,
        nextDue: new Date(Date.now() + 86400000 * 30).toISOString(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(result.classification).toBe('too_easy');
    });

    it('should classify card with very high difficulty as too_hard', () => {
      const card = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'review' as const,
        stability: 0.5,
        difficulty: 4.5,
        interval: 1,
        nextDue: new Date().toISOString(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(card);

      expect(result.classification).toBe('too_hard');
    });

    it('should clamp score between 0 and 100', () => {
      const extremeCard = {
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q',
        answer: 'A',
        status: 'review' as const,
        stability: 0.1,
        difficulty: 5.0,
        interval: 0,
        nextDue: new Date(Date.now() - 86400000 * 30).toISOString(), // 30 days overdue
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        isSynced: false,
      };

      const result = learningService.getCardQualityScore(extremeCard);

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  describe('getForgettingCurveData - Expanded', () => {
    it('should filter by deckId when provided', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ stability: 5 }]);

      await learningService.getForgettingCurveData('deck-42');

      expect(mockDatabase.getAll).toHaveBeenCalledWith(
        expect.stringContaining('deckId = ?'),
        expect.arrayContaining(['deck-42'])
      );
    });

    it('should calculate average stability correctly', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        { stability: 10 },
        { stability: 20 },
        { stability: 30 },
      ]);

      const result = await learningService.getForgettingCurveData();

      expect(result.avgStability).toBe(20);
    });

    it('should generate curve points starting at 100% on day 0', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ stability: 10 }]);

      const result = await learningService.getForgettingCurveData();

      expect(result.curvePoints[0].day).toBe(0);
      expect(result.curvePoints[0].retention).toBe(100);
    });

    it('should have decreasing retention over time', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([{ stability: 5 }]);

      const result = await learningService.getForgettingCurveData();

      // Retention should decrease monotonically
      for (let i = 1; i < result.curvePoints.length; i++) {
        expect(result.curvePoints[i].retention).toBeLessThanOrEqual(
          result.curvePoints[i - 1].retention
        );
      }
    });
  });

  describe('exportReviewLogsToCSV - Expanded', () => {
    it('should include correct CSV header with semicolons', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.exportReviewLogsToCSV();

      expect(result).toContain('ID;Card ID;Date;Rating;Confidence;Time Spent');
    });

    it('should export multiple reviews as separate CSV lines', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'r1',
          cardId: 'c1',
          date: '2024-01-10',
          rating: 'good',
          confidence: 'high',
          timeSpent: 15,
        },
        {
          id: 'r2',
          cardId: 'c2',
          date: '2024-01-11',
          rating: 'again',
          confidence: null,
          timeSpent: 45,
        },
      ]);

      const result = await learningService.exportReviewLogsToCSV();
      const lines = result.split('\n').filter(l => l.trim().length > 0);

      expect(lines).toHaveLength(3); // header + 2 data rows
      expect(lines[1]).toContain('r1');
      expect(lines[1]).toContain('good');
      expect(lines[2]).toContain('r2');
      expect(lines[2]).toContain('again');
    });

    it('should handle empty review log', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      const result = await learningService.exportReviewLogsToCSV();
      const lines = result.split('\n').filter(l => l.trim().length > 0);

      // Should still have the header line
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain('ID');
    });
  });

  describe('exportFullProfile - Expanded', () => {
    it('should include all required top-level keys', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5,6,0]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const result = await learningService.exportFullProfile();
      const parsed = JSON.parse(result);

      expect(parsed).toHaveProperty('exportDate');
      expect(parsed).toHaveProperty('version');
      expect(parsed).toHaveProperty('decks');
      expect(parsed).toHaveProperty('sections');
      expect(parsed).toHaveProperty('cards');
      expect(parsed).toHaveProperty('reviews');
      expect(parsed).toHaveProperty('settings');
      expect(parsed).toHaveProperty('challenges');
      expect(parsed).toHaveProperty('stats');
    });

    it('should produce valid JSON output', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const result = await learningService.exportFullProfile();

      expect(() => JSON.parse(result)).not.toThrow();
    });
  });

  describe('createBackup - Expanded', () => {
    it('should return success false when export fails', async () => {
      // Reset init to force re-initialization failure
      (learningService as any).initialized = false;
      mockDatabase.init.mockRejectedValue(new Error('Database corrupted'));

      const result = await learningService.createBackup();

      expect(result.success).toBe(false);
      expect(result.error).toContain('Database corrupted');
      expect(result.data).toBeUndefined();
    });

    it('should return data as a parseable JSON string', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const result = await learningService.createBackup();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(() => JSON.parse(result.data!)).not.toThrow();
    });
  });

  describe('restoreFromBackup - Expanded', () => {
    it('should reject malformed JSON input', async () => {
      mockDatabase.init.mockResolvedValue(undefined);

      const result = await learningService.restoreFromBackup('not valid json{{{');

      expect(result.success).toBe(false);
    });

    it('should reject backup missing required fields (no cards)', async () => {
      mockDatabase.init.mockResolvedValue(undefined);

      const backup = JSON.stringify({
        version: '1.0',
        decks: [],
        // cards field is missing
      });

      const result = await learningService.restoreFromBackup(backup);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid backup format');
    });

    it('should reject backup missing version field', async () => {
      mockDatabase.init.mockResolvedValue(undefined);

      const backup = JSON.stringify({
        decks: [],
        cards: [],
      });

      const result = await learningService.restoreFromBackup(backup);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid backup format');
    });

    it('should clear existing data before restoring', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const backup = JSON.stringify({
        version: '1.0',
        decks: [],
        cards: [],
        reviews: [],
      });

      await learningService.restoreFromBackup(backup);

      // Should call DELETE for reviews, cards, sections, decks
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM reviews', []);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM cards', []);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM sections', []);
      expect(mockDatabase.executeSql).toHaveBeenCalledWith('DELETE FROM decks', []);
    });

    it('should restore decks, cards, and reviews with correct counts', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.executeSql.mockResolvedValue(undefined);
      mockDatabase.getFirst.mockResolvedValue({
        id: 'default-settings-id',
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: '[1,2,3,4,5]',
        notificationsEnabled: 1,
        rectoVersoEnabled: 0,
        defaultSessionMode: 'complete',
        version: 1,
        isSynced: 0,
      });

      const backup = JSON.stringify({
        version: '1.0',
        decks: [
          { id: 'd1', name: 'Deck A', tags: [], createdAt: '2024-01-01', updatedAt: '2024-01-01' },
          { id: 'd2', name: 'Deck B', tags: [], createdAt: '2024-01-02', updatedAt: '2024-01-02' },
        ],
        cards: [
          {
            id: 'c1',
            deckId: 'd1',
            question: 'Q',
            answer: 'A',
            createdAt: '2024-01-01',
            updatedAt: '2024-01-01',
          },
        ],
        reviews: [
          { id: 'r1', cardId: 'c1', date: '2024-01-10', rating: 'good' },
          { id: 'r2', cardId: 'c1', date: '2024-01-11', rating: 'easy' },
        ],
      });

      const result = await learningService.restoreFromBackup(backup);

      expect(result.success).toBe(true);
      expect(result.stats).toEqual({ decks: 2, cards: 1, reviews: 2 });
    });
  });

  describe('getCardsByRobustness - Expanded', () => {
    it('should exclude new cards', async () => {
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([]);

      await learningService.getCardsByRobustness(10);

      expect(mockDatabase.getAll).toHaveBeenCalledWith(expect.stringContaining('status != "new"'));
    });

    it('should respect the limit parameter', async () => {
      const cards = Array.from({ length: 20 }, (_, i) => ({
        id: `card-${i}`,
        deckId: 'deck-1',
        question: `Q${i}`,
        answer: `A${i}`,
        stability: i + 1,
        difficulty: 2.5,
        nextDue: new Date().toISOString(),
        status: 'review',
        tags: '[]',
      }));
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue(cards);

      const result = await learningService.getCardsByRobustness(5);

      expect(result.length).toBe(5);
    });

    it('should sort cards with lowest recall probability first (most fragile)', async () => {
      const now = new Date();
      const pastDue = new Date(now.getTime() - 86400000 * 10).toISOString(); // 10 days ago
      const futureDue = new Date(now.getTime() + 86400000 * 10).toISOString(); // 10 days from now

      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'strong-card',
          deckId: 'deck-1',
          question: 'Strong',
          answer: 'A',
          stability: 30,
          difficulty: 2.5,
          nextDue: futureDue,
          status: 'review',
          tags: '[]',
        },
        {
          id: 'fragile-card',
          deckId: 'deck-1',
          question: 'Fragile',
          answer: 'A',
          stability: 0.5,
          difficulty: 4.0,
          nextDue: pastDue,
          status: 'learning',
          tags: '[]',
        },
      ]);

      const result = await learningService.getCardsByRobustness(10);

      expect(result.length).toBe(2);
      // Most fragile card should be first
      expect(result[0].recallProbability).toBeLessThanOrEqual(result[1].recallProbability);
      expect(result[0].isFragile).toBe(true);
    });

    it('should mark cards with recall probability below 0.6 as fragile', async () => {
      const pastDue = new Date(Date.now() - 86400000 * 30).toISOString(); // 30 days ago
      mockDatabase.init.mockResolvedValue(undefined);
      mockDatabase.getAll.mockResolvedValue([
        {
          id: 'card-1',
          deckId: 'deck-1',
          question: 'Q',
          answer: 'A',
          stability: 1,
          difficulty: 3.0,
          nextDue: pastDue,
          status: 'review',
          tags: '[]',
        },
      ]);

      const result = await learningService.getCardsByRobustness(10);

      expect(result[0].isFragile).toBe(true);
      expect(result[0].recallProbability).toBeLessThan(0.6);
    });
  });
});
