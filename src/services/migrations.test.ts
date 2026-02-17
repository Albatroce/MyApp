/**
 * Tests for the Data Migration Framework
 *
 * Covers: runMigrations, getSchemaVersion, resetSchemaVersion, CURRENT_SCHEMA_VERSION
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  runMigrations,
  getSchemaVersion,
  resetSchemaVersion,
  CURRENT_SCHEMA_VERSION,
} from '../services/migrations';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('../utils/logger', () => ({
  logger: {
    createContext: jest.fn(() => ({
      info: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    })),
  },
}));

// Set __DEV__ global used by React Native
// @ts-ignore
global.__DEV__ = true;

const SCHEMA_VERSION_KEY = '@myapp_schema_version';

describe('migrations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // @ts-ignore
    global.__DEV__ = true;
  });

  // -----------------------------------------------------------------------
  // CURRENT_SCHEMA_VERSION
  // -----------------------------------------------------------------------
  describe('CURRENT_SCHEMA_VERSION', () => {
    it('equals 4', () => {
      expect(CURRENT_SCHEMA_VERSION).toBe(4);
    });
  });

  // -----------------------------------------------------------------------
  // getSchemaVersion
  // -----------------------------------------------------------------------
  describe('getSchemaVersion', () => {
    it('returns 0 when no version is stored', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      const version = await getSchemaVersion();

      expect(version).toBe(0);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(SCHEMA_VERSION_KEY);
    });

    it('returns the stored version', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('3');

      const version = await getSchemaVersion();

      expect(version).toBe(3);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(SCHEMA_VERSION_KEY);
    });

    it('returns 0 when AsyncStorage read throws an error', async () => {
      (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('Storage read failure'));

      const version = await getSchemaVersion();

      expect(version).toBe(0);
    });
  });

  // -----------------------------------------------------------------------
  // runMigrations
  // -----------------------------------------------------------------------
  describe('runMigrations', () => {
    it('runs all migrations from version 0', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await runMigrations();

      // Should have written version 4 after running all migrations
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(SCHEMA_VERSION_KEY, '4');
    });

    it('sets version after each migration', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await runMigrations();

      const setItemCalls = (AsyncStorage.setItem as jest.Mock).mock.calls;
      const versionCalls = setItemCalls.filter((call: string[]) => call[0] === SCHEMA_VERSION_KEY);

      expect(versionCalls.length).toBeGreaterThanOrEqual(4);
      // The last version call should set version to 4
      expect(versionCalls[versionCalls.length - 1]).toEqual([SCHEMA_VERSION_KEY, '4']);
    });

    it('runs only pending migrations from a mid version', async () => {
      // Already at version 2, should only run migrations 3 and 4
      // Migration 3 and 4 call getItem for table data, so return null for those
      (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
        if (key === SCHEMA_VERSION_KEY) {
          return Promise.resolve('2');
        }
        // Return null for table data keys (e.g. @myapp_db_decks)
        return Promise.resolve(null);
      });
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await runMigrations();

      const setItemCalls = (AsyncStorage.setItem as jest.Mock).mock.calls;
      const versionCalls = setItemCalls.filter((call: string[]) => call[0] === SCHEMA_VERSION_KEY);

      expect(versionCalls).toContainEqual([SCHEMA_VERSION_KEY, '3']);
      expect(versionCalls).toContainEqual([SCHEMA_VERSION_KEY, '4']);
      expect(versionCalls).not.toContainEqual([SCHEMA_VERSION_KEY, '1']);
      expect(versionCalls).not.toContainEqual([SCHEMA_VERSION_KEY, '2']);
    });

    it('skips when already at current version', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(CURRENT_SCHEMA_VERSION.toString());

      await runMigrations();

      // setItem should NOT have been called since no migrations are needed
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('skips when schema version is above current version', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('99');

      await runMigrations();

      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('handles migration failure by throwing an error', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(new Error('Write failed'));

      await expect(runMigrations()).rejects.toThrow();
    });

    it('handles AsyncStorage read error gracefully during runMigrations', async () => {
      // getCurrentVersion catches errors and returns 0, so runMigrations
      // will proceed as if version is 0 and run all migrations.
      // First call (getItem for version) rejects, subsequent calls (for migration data) return null
      (AsyncStorage.getItem as jest.Mock)
        .mockRejectedValueOnce(new Error('Storage unavailable'))
        .mockResolvedValue(null);
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      // Should not throw - getCurrentVersion catches the error and returns 0
      await runMigrations();

      // Migrations should still run (from version 0)
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(SCHEMA_VERSION_KEY, '4');
    });
  });

  // -----------------------------------------------------------------------
  // resetSchemaVersion
  // -----------------------------------------------------------------------
  describe('resetSchemaVersion', () => {
    it('removes the version key when in DEV mode', async () => {
      // @ts-ignore
      global.__DEV__ = true;
      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await resetSchemaVersion();

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(SCHEMA_VERSION_KEY);
    });

    it('does not remove the version key when not in DEV mode', async () => {
      // @ts-ignore
      global.__DEV__ = false;

      await resetSchemaVersion();

      expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
    });
  });
});
