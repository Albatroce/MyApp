import learningService from '../src/services/learningService';
import database from '../src/services/database';

// Mock the database module
jest.mock('../src/services/database', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    getAll: jest.fn(),
    getFirst: jest.fn(),
    executeSql: jest.fn(),
  },
}));

describe('Challenge Management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (database.init as jest.Mock).mockResolvedValue(undefined);
  });

  describe('getAllChallenges', () => {
    it('should return empty array when no challenges exist', async () => {
      (database.getAll as jest.Mock).mockResolvedValue([]);

      const challenges = await learningService.getAllChallenges();

      expect(challenges).toEqual([]);
      expect(database.getAll).toHaveBeenCalledWith('SELECT * FROM challenges ORDER BY createdAt DESC');
    });

    it('should return challenges with correct structure', async () => {
      const mockRows = [
        {
          id: 'challenge-1',
          type: 'streak',
          target: 3,
          description: 'Réviser 3 jours d\'affilée',
          active: 1,
          progress: 0,
          completed: 0,
          completedAt: null,
          createdAt: '2026-01-20T10:00:00.000Z',
        },
        {
          id: 'challenge-2',
          type: 'cards',
          target: 20,
          description: 'Stabiliser 20 nouvelles cartes cette semaine',
          active: 1,
          progress: 10,
          completed: 0,
          completedAt: null,
          createdAt: '2026-01-20T11:00:00.000Z',
        },
      ];

      (database.getAll as jest.Mock).mockResolvedValue(mockRows);

      const challenges = await learningService.getAllChallenges();

      expect(challenges).toHaveLength(2);
      expect(challenges[0]).toEqual({
        id: 'challenge-1',
        type: 'streak',
        target: 3,
        description: 'Réviser 3 jours d\'affilée',
        active: true,
        progress: 0,
        completed: false,
        completedAt: null,
        createdAt: '2026-01-20T10:00:00.000Z',
        version: 1,
        isSynced: false,
        lastSyncedAt: undefined,
        deletedAt: undefined,
      });
      expect(challenges[1]).toEqual({
        id: 'challenge-2',
        type: 'cards',
        target: 20,
        description: 'Stabiliser 20 nouvelles cartes cette semaine',
        active: true,
        progress: 10,
        completed: false,
        completedAt: null,
        createdAt: '2026-01-20T11:00:00.000Z',
        version: 1,
        isSynced: false,
        lastSyncedAt: undefined,
        deletedAt: undefined,
      });
    });

    it('should convert database boolean integers to JavaScript booleans', async () => {
      const mockRows = [
        {
          id: 'challenge-1',
          type: 'streak',
          target: 3,
          description: 'Test challenge',
          active: 0,
          progress: 0,
          completed: 1,
          completedAt: '2026-01-20T12:00:00.000Z',
          createdAt: '2026-01-20T10:00:00.000Z',
        },
      ];

      (database.getAll as jest.Mock).mockResolvedValue(mockRows);

      const challenges = await learningService.getAllChallenges();

      expect(challenges[0].active).toBe(false);
      expect(challenges[0].completed).toBe(true);
      expect(typeof challenges[0].active).toBe('boolean');
      expect(typeof challenges[0].completed).toBe('boolean');
    });
  });

  describe('createChallenge', () => {
    it('should create a new challenge when it does not exist', async () => {
      (database.getFirst as jest.Mock).mockResolvedValue(null);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const challengeData = {
        type: 'streak' as const,
        target: 3,
        description: 'Réviser 3 jours d\'affilée',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const result = await learningService.createChallenge(challengeData);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('createdAt');
      expect(result.type).toBe('streak');
      expect(result.target).toBe(3);
      expect(result.description).toBe('Réviser 3 jours d\'affilée');
      expect(result.active).toBe(true);
      expect(database.executeSql).toHaveBeenCalledWith(
        'INSERT INTO challenges (id, type, target, description, active, progress, completed, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        expect.arrayContaining([
          'streak',
          3,
          'Réviser 3 jours d\'affilée',
          1,
          0,
          0,
        ])
      );
    });

    it('should update existing challenge if it already exists', async () => {
      const existingChallenge = {
        id: 'existing-challenge-1',
        createdAt: '2026-01-19T10:00:00.000Z',
      };

      (database.getFirst as jest.Mock).mockResolvedValue(existingChallenge);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const challengeData = {
        type: 'streak' as const,
        target: 3,
        description: 'Réviser 3 jours d\'affilée',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const result = await learningService.createChallenge(challengeData);

      expect(result.id).toBe('existing-challenge-1');
      expect(result.createdAt).toBe('2026-01-19T10:00:00.000Z');
      expect(database.executeSql).toHaveBeenCalledWith(
        'UPDATE challenges SET active = ?, progress = ?, completed = ? WHERE id = ?',
        [1, 0, 0, 'existing-challenge-1']
      );
    });

    it('should convert boolean values to integers for database', async () => {
      (database.getFirst as jest.Mock).mockResolvedValue(null);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const challengeData = {
        type: 'cards' as const,
        target: 20,
        description: 'Test challenge',
        active: false,
        progress: 5,
        completed: true,
        version: 1,
        isSynced: false,
      };

      await learningService.createChallenge(challengeData);

      const call = (database.executeSql as jest.Mock).mock.calls[0];
      expect(call[1]).toContain(0); // active: false -> 0
      expect(call[1]).toContain(1); // completed: true -> 1
    });

    it('should generate unique challenge IDs', async () => {
      (database.getFirst as jest.Mock).mockResolvedValue(null);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const challengeData = {
        type: 'streak' as const,
        target: 3,
        description: 'Challenge 1',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const challenge1 = await learningService.createChallenge(challengeData);
      const challenge2 = await learningService.createChallenge(challengeData);

      expect(challenge1.id).not.toBe(challenge2.id);
    });

    it('should create challenges with different types', async () => {
      (database.getFirst as jest.Mock).mockResolvedValue(null);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const streakChallenge = {
        type: 'streak' as const,
        target: 7,
        description: 'Weekly streak challenge',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const cardsChallenge = {
        type: 'cards' as const,
        target: 50,
        description: 'Cards stabilization challenge',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const timeChallenge = {
        type: 'time' as const,
        target: 300,
        description: 'Time-based challenge',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      };

      const result1 = await learningService.createChallenge(streakChallenge);
      const result2 = await learningService.createChallenge(cardsChallenge);
      const result3 = await learningService.createChallenge(timeChallenge);

      expect(result1.type).toBe('streak');
      expect(result2.type).toBe('cards');
      expect(result3.type).toBe('time');
    });
  });

  describe('Default challenge creation', () => {
    it('should create default challenges with correct properties', async () => {
      (database.getFirst as jest.Mock).mockResolvedValue(null);
      (database.executeSql as jest.Mock).mockResolvedValue([]);

      const defaultChallenges = [
        {
          type: 'streak' as const,
          target: 3,
          description: 'Réviser 3 jours d\'affilée',
          active: true,
          progress: 0,
          completed: false,
          version: 1,
          isSynced: false,
        },
        {
          type: 'cards' as const,
          target: 20,
          description: 'Stabiliser 20 nouvelles cartes cette semaine',
          active: true,
          progress: 0,
          completed: false,
          version: 1,
          isSynced: false,
        },
        {
          type: 'streak' as const,
          target: 7,
          description: 'Réviser 7 jours d\'affilée',
          active: false,
          progress: 0,
          completed: false,
          version: 1,
          isSynced: false,
        },
      ];

      for (const challenge of defaultChallenges) {
        const result = await learningService.createChallenge(challenge);
        expect(result.type).toBe(challenge.type);
        expect(result.target).toBe(challenge.target);
        expect(result.description).toBe(challenge.description);
      }
    });
  });
});
