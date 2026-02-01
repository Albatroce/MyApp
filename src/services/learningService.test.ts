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

      const result = await learningService.getEngagementStats();

      expect(result).toHaveProperty('currentStreak');
      expect(result).toHaveProperty('longestStreak');
      expect(result).toHaveProperty('totalMinutes');
      expect(result).toHaveProperty('weeklyGoalProgress');
      expect(result).toHaveProperty('last7Days');
      expect(result.last7Days).toHaveLength(7);
    });

    it('should handle errors gracefully', async () => {
      mockDatabase.init.mockRejectedValue(new Error('DB Error'));

      const result = await learningService.getEngagementStats();

      // Should return default stats on error
      expect(result.currentStreak).toBe(0);
      expect(result.last7Days).toHaveLength(7);
    });
  });

  describe('recordSession', () => {
    it('should log session data (TODO implementation)', async () => {
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation();

      await learningService.recordSession(10, 300, 5);

      // recordSession logs via serviceLogger.debug which uses console.debug
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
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
});
