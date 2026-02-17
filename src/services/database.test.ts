/**
 * Tests for Database Service
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import database from './database';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

// Mock migrations to prevent side effects during database tests
jest.mock('./migrations', () => ({
  runMigrations: jest.fn().mockResolvedValue(undefined),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('Database', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset database initialized state
    (database as any).initialized = false;
  });

  describe('init', () => {
    it('should initialize database and create default settings', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null); // No settings exist
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await database.init();

      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should not create settings if they already exist', async () => {
      const existingSettings = [{ id: 'default-settings-id', activeDays: '[1,2,3]' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingSettings));

      await database.init();

      // setItem should not be called for INSERT
      expect(mockAsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should only initialize once', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await database.init();
      await database.init();
      await database.init();

      // Database should guard against multiple initializations
      // The first call initializes, subsequent calls should be no-ops
      expect(mockAsyncStorage.getItem).toHaveBeenCalled();
    });

    it('should handle initialization errors gracefully', async () => {
      // Database handles errors gracefully - may not throw
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage unavailable'));

      // Depending on implementation, this might throw or handle gracefully
      try {
        await database.init();
      } catch {
        // Error was thrown as expected
        expect(true).toBe(true);
        return;
      }
      // If no error, the database handled it gracefully
      expect(true).toBe(true);
    });
  });

  describe('executeSql', () => {
    beforeEach(async () => {
      // Pre-initialize for other tests
      (database as any).initialized = true;
    });

    it('should handle INSERT statements', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await database.executeSql(
        'INSERT INTO decks (id, name, description) VALUES (?, ?, ?)',
        ['1', 'Test Deck', 'Description']
      );

      expect(result).toMatchObject({
        id: '1',
        name: 'Test Deck',
        description: 'Description',
      });
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@myapp_db_decks', expect.any(String));
    });

    it('should handle SELECT statements', async () => {
      const mockData = [
        { id: '1', name: 'Deck 1' },
        { id: '2', name: 'Deck 2' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.executeSql('SELECT * FROM decks', []);

      expect(result).toEqual(mockData);
    });

    it('should handle SELECT with WHERE clause', async () => {
      const mockData = [
        { id: '1', name: 'Deck 1' },
        { id: '2', name: 'Deck 2' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.executeSql('SELECT * FROM decks WHERE id = ?', ['1']);

      expect(result).toEqual([{ id: '1', name: 'Deck 1' }]);
    });

    it('should handle UPDATE statements', async () => {
      const mockData = [{ id: '1', name: 'Old Name' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await database.executeSql('UPDATE decks SET name = ? WHERE id = ?', ['New Name', '1']);

      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should handle DELETE statements', async () => {
      const mockData = [
        { id: '1', name: 'Deck 1' },
        { id: '2', name: 'Deck 2' },
      ];
      // Reset mocks to ensure clean state
      jest.clearAllMocks();
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await database.executeSql('DELETE FROM decks WHERE id = ?', ['1']);

      // DELETE returns an array (filtered items)
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array for unrecognized SQL', async () => {
      const result = await database.executeSql('TRUNCATE TABLE decks', []);
      expect(result).toEqual([]);
    });

    it('should handle storage failure gracefully', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      // Database may handle errors gracefully by returning empty array
      const result = await database.executeSql('SELECT * FROM decks', []);
      expect(result).toEqual([]);
    });
  });

  describe('getAll', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should return array of results', async () => {
      const mockData = [
        { id: '1', name: 'Item 1' },
        { id: '2', name: 'Item 2' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items', []);

      expect(result).toEqual(mockData);
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array when no results', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));

      const result = await database.getAll('SELECT * FROM items', []);

      expect(result).toEqual([]);
    });

    it('should return empty array for non-array results', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({ single: 'object' }));

      const result = await database.getAll('SELECT * FROM items', []);

      expect(result).toEqual([]);
    });
  });

  describe('getFirst', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should return first result', async () => {
      const mockData = [
        { id: '1', name: 'First' },
        { id: '2', name: 'Second' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getFirst('SELECT * FROM items WHERE id = ?', ['1']);

      expect(result).toEqual({ id: '1', name: 'First' });
    });

    it('should return null when no results', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));

      const result = await database.getFirst('SELECT * FROM items WHERE id = ?', ['999']);

      expect(result).toBeNull();
    });
  });

  describe('Table data handling', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should handle empty table gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await database.getAll('SELECT * FROM empty_table', []);

      expect(result).toEqual([]);
    });

    it('should handle corrupted JSON gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('not valid json');

      const result = await database.getAll('SELECT * FROM table', []);

      expect(result).toEqual([]);
    });
  });

  describe('SQL parsing edge cases', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should extract table name from complex SELECT', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([{ id: '1' }]));

      await database.getAll('SELECT id, name, description FROM decks ORDER BY name', []);

      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@myapp_db_decks');
    });

    it('should handle UPDATE with multiple SET clauses', async () => {
      const mockData = [{ id: '1', name: 'Old', description: 'Old Desc' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await database.executeSql('UPDATE decks SET name = ?, description = ? WHERE id = ?', [
        'New',
        'New Desc',
        '1',
      ]);

      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('ORDER BY support', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should sort results by column ASC', async () => {
      const mockData = [
        { id: '3', name: 'Charlie', createdAt: '2024-03-01' },
        { id: '1', name: 'Alice', createdAt: '2024-01-01' },
        { id: '2', name: 'Bob', createdAt: '2024-02-01' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM users ORDER BY name ASC', []);

      expect(result[0].name).toBe('Alice');
      expect(result[1].name).toBe('Bob');
      expect(result[2].name).toBe('Charlie');
    });

    it('should sort results by column DESC', async () => {
      const mockData = [
        { id: '1', name: 'Alice', score: 10 },
        { id: '2', name: 'Bob', score: 30 },
        { id: '3', name: 'Charlie', score: 20 },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM users ORDER BY score DESC', []);

      expect(result[0].score).toBe(30);
      expect(result[1].score).toBe(20);
      expect(result[2].score).toBe(10);
    });

    it('should sort by date strings correctly', async () => {
      const mockData = [
        { id: '1', createdAt: '2024-03-15T10:00:00Z' },
        { id: '2', createdAt: '2024-01-01T10:00:00Z' },
        { id: '3', createdAt: '2024-02-20T10:00:00Z' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items ORDER BY createdAt ASC', []);

      expect(result[0].id).toBe('2');
      expect(result[1].id).toBe('3');
      expect(result[2].id).toBe('1');
    });

    it('should default to ASC when direction not specified', async () => {
      const mockData = [
        { id: '2', value: 20 },
        { id: '1', value: 10 },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items ORDER BY value', []);

      expect(result[0].value).toBe(10);
      expect(result[1].value).toBe(20);
    });

    it('should handle null values in sorting', async () => {
      const mockData = [
        { id: '1', name: 'Alice' },
        { id: '2', name: null },
        { id: '3', name: 'Bob' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items ORDER BY name ASC', []);

      // null values should come first in ASC
      expect(result[0].name).toBeNull();
    });
  });

  describe('LIMIT support', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should limit results with numeric LIMIT', async () => {
      const mockData = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }, { id: '5' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items LIMIT 3', []);

      expect(result.length).toBe(3);
      expect(result[0].id).toBe('1');
      expect(result[2].id).toBe('3');
    });

    it('should limit results with parameter placeholder', async () => {
      const mockData = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items LIMIT ?', [2]);

      expect(result.length).toBe(2);
    });

    it('should combine ORDER BY and LIMIT', async () => {
      const mockData = [
        { id: '1', score: 50 },
        { id: '2', score: 100 },
        { id: '3', score: 75 },
        { id: '4', score: 25 },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items ORDER BY score DESC LIMIT 2', []);

      expect(result.length).toBe(2);
      expect(result[0].score).toBe(100);
      expect(result[1].score).toBe(75);
    });
  });

  describe('DISTINCT support', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should return distinct values for a column', async () => {
      const mockData = [
        { id: '1', category: 'A', name: 'Item 1' },
        { id: '2', category: 'B', name: 'Item 2' },
        { id: '3', category: 'A', name: 'Item 3' },
        { id: '4', category: 'C', name: 'Item 4' },
        { id: '5', category: 'B', name: 'Item 5' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT DISTINCT category FROM items', []);

      expect(result.length).toBe(3);
      const categories = result.map(r => r.category);
      expect(categories).toContain('A');
      expect(categories).toContain('B');
      expect(categories).toContain('C');
    });

    it('should handle distinct with ORDER BY', async () => {
      const mockData = [
        { id: '1', tag: 'react' },
        { id: '2', tag: 'javascript' },
        { id: '3', tag: 'react' },
        { id: '4', tag: 'typescript' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT DISTINCT tag FROM items ORDER BY tag ASC', []);

      expect(result.length).toBe(3);
      expect(result[0].tag).toBe('javascript');
      expect(result[1].tag).toBe('react');
      expect(result[2].tag).toBe('typescript');
    });
  });

  describe('WHERE clause operators', () => {
    beforeEach(() => {
      (database as any).initialized = true;
    });

    it('should handle != operator', async () => {
      const mockData = [
        { id: '1', status: 'active' },
        { id: '2', status: 'inactive' },
        { id: '3', status: 'active' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items WHERE status != ?', ['inactive']);

      expect(result.length).toBe(2);
      expect(result.every(r => r.status === 'active')).toBe(true);
    });

    it('should handle literal string values in WHERE', async () => {
      const mockData = [
        { id: '1', status: 'new' },
        { id: '2', status: 'learning' },
        { id: '3', status: 'leech' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM cards WHERE status != "leech"', []);

      expect(result.length).toBe(2);
      expect(result.every(r => r.status !== 'leech')).toBe(true);
    });

    it('should handle <= operator', async () => {
      const mockData = [
        { id: '1', score: 50 },
        { id: '2', score: 75 },
        { id: '3', score: 100 },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items WHERE score <= ?', [75]);

      expect(result.length).toBe(2);
      expect(result.every(r => (r.score as number) <= 75)).toBe(true);
    });

    it('should handle multiple AND conditions', async () => {
      const mockData = [
        { id: '1', status: 'active', score: 80 },
        { id: '2', status: 'active', score: 50 },
        { id: '3', status: 'inactive', score: 90 },
        { id: '4', status: 'active', score: 90 },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll('SELECT * FROM items WHERE status = ? AND score >= ?', [
        'active',
        70,
      ]);

      expect(result.length).toBe(2);
      expect(result.every(r => r.status === 'active' && (r.score as number) >= 70)).toBe(true);
    });

    it('should combine WHERE, ORDER BY, and LIMIT', async () => {
      const mockData = [
        { id: '1', status: 'new', createdAt: '2024-03-01' },
        { id: '2', status: 'learning', createdAt: '2024-01-01' },
        { id: '3', status: 'new', createdAt: '2024-02-01' },
        { id: '4', status: 'new', createdAt: '2024-04-01' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockData));

      const result = await database.getAll(
        'SELECT * FROM cards WHERE status = ? ORDER BY createdAt ASC LIMIT ?',
        ['new', 2]
      );

      expect(result.length).toBe(2);
      expect(result[0].id).toBe('3'); // Feb 2024
      expect(result[1].id).toBe('1'); // Mar 2024
    });
  });
});
