/**
 * Unit Tests for SyncService
 *
 * Tests the syncService singleton with mocked AsyncStorage, Supabase client,
 * database, and logger dependencies.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncService } from '../../src/services/syncService';
import {
  getSupabase,
  isSupabaseConfigured,
} from '../../src/services/supabaseClient';
import database from '../../src/services/database';
import { SYNC_TABLE_ORDER } from '../../src/types/Sync';

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('../../src/services/supabaseClient', () => ({
  getSupabase: jest.fn(),
  isSupabaseConfigured: jest.fn(),
}));

jest.mock('../../src/services/database', () => ({
  __esModule: true,
  default: {
    getAll: jest.fn(),
    getFirst: jest.fn(),
    executeSql: jest.fn(),
  },
}));

jest.mock('../../src/utils/logger', () => ({
  logger: {
    createContext: jest.fn(() => ({
      info: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    })),
  },
}));

// ── Typed mock references ────────────────────────────────────────────────────

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockGetSupabase = getSupabase as jest.Mock;
const mockIsConfigured = isSupabaseConfigured as jest.Mock;
const mockDatabase = database as jest.Mocked<typeof database>;

// ── Helper to reset the singleton's private state between tests ──────────────

function resetSyncService(): void {
  (syncService as any).isSyncing = false;
  (syncService as any).deviceId = null;
  (syncService as any).syncTimer = null;
  (syncService as any).autoSyncInterval = null;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('SyncService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSyncService();
    mockIsConfigured.mockReturnValue(false);
    mockGetSupabase.mockReturnValue(null);
  });

  // ────────────────────────────────────────────────────────────────────────
  // init()
  // ────────────────────────────────────────────────────────────────────────

  describe('init', () => {
    it('should load the device ID from AsyncStorage', async () => {
      const storedDeviceId = 'stored-device-id-123';
      mockAsyncStorage.getItem.mockResolvedValue(storedDeviceId);

      await syncService.init();

      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@myapp_device_id');
      expect((syncService as any).deviceId).toBe(storedDeviceId);
    });

    it('should generate a new device ID when none is stored', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await syncService.init();

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@myapp_device_id',
        expect.any(String)
      );
      expect((syncService as any).deviceId).toBeTruthy();
    });

    it('should not throw when AsyncStorage rejects', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage failure'));

      await expect(syncService.init()).resolves.toBeUndefined();

      // A fallback UUID should still be assigned
      expect((syncService as any).deviceId).toBeTruthy();
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // getDeviceId()
  // ────────────────────────────────────────────────────────────────────────

  describe('getDeviceId', () => {
    it('should return the cached device ID when already loaded', async () => {
      (syncService as any).deviceId = 'cached-id';

      const id = await syncService.getDeviceId();

      expect(id).toBe('cached-id');
      // Should NOT have called AsyncStorage because cached value was available
      expect(mockAsyncStorage.getItem).not.toHaveBeenCalled();
    });

    it('should load from AsyncStorage when not cached', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('stored-id');

      const id = await syncService.getDeviceId();

      expect(id).toBe('stored-id');
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@myapp_device_id');
    });

    it('should generate and persist a new UUID when nothing is stored', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const id = await syncService.getDeviceId();

      expect(id).toBeTruthy();
      // Should match UUID v4 pattern: 8-4-4-4-12 hex chars
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@myapp_device_id',
        id
      );
    });

    it('should return a fallback UUID when AsyncStorage throws', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('read error'));

      const id = await syncService.getDeviceId();

      expect(id).toBeTruthy();
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // getLastSyncTimestamp / setLastSyncTimestamp
  // ────────────────────────────────────────────────────────────────────────

  describe('getLastSyncTimestamp', () => {
    it('should return the stored timestamp', async () => {
      const ts = '2026-01-15T10:30:00.000Z';
      mockAsyncStorage.getItem.mockResolvedValue(ts);

      const result = await syncService.getLastSyncTimestamp();

      expect(result).toBe(ts);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@myapp_last_sync');
    });

    it('should return null when no timestamp is stored', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await syncService.getLastSyncTimestamp();

      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('read error'));

      const result = await syncService.getLastSyncTimestamp();

      expect(result).toBeNull();
    });
  });

  describe('setLastSyncTimestamp', () => {
    it('should write the timestamp to AsyncStorage', async () => {
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const ts = '2026-01-15T12:00:00.000Z';
      await syncService.setLastSyncTimestamp(ts);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@myapp_last_sync',
        ts
      );
    });

    it('should not throw on AsyncStorage error', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('write error'));

      await expect(
        syncService.setLastSyncTimestamp('2026-01-01T00:00:00.000Z')
      ).resolves.toBeUndefined();
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // fullSync()
  // ────────────────────────────────────────────────────────────────────────

  describe('fullSync', () => {
    it('should return an error when Supabase is not configured', async () => {
      mockIsConfigured.mockReturnValue(false);

      const result = await syncService.fullSync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Supabase is not configured');
      expect(result.pushed).toEqual([]);
      expect(result.pulled).toEqual([]);
    });

    it('should return an error when a sync is already in progress', async () => {
      mockIsConfigured.mockReturnValue(true);
      (syncService as any).isSyncing = true;

      const result = await syncService.fullSync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Sync already in progress');
    });

    it('should reset isSyncing flag after completion', async () => {
      mockIsConfigured.mockReturnValue(true);

      // Mock getSupabase to return a mock client for push/pull
      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);

      // No unsynced records
      mockDatabase.getAll.mockResolvedValue([]);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await syncService.fullSync();

      expect((syncService as any).isSyncing).toBe(false);
    });

    it('should reset isSyncing flag even when pushChanges throws', async () => {
      mockIsConfigured.mockReturnValue(true);

      // Force an error during push: getAll throws
      mockDatabase.getAll.mockRejectedValue(new Error('db explosion'));

      const result = await syncService.fullSync();

      expect((syncService as any).isSyncing).toBe(false);
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should succeed when there are no records to push or pull', async () => {
      mockIsConfigured.mockReturnValue(true);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);
      mockDatabase.getAll.mockResolvedValue([]);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await syncService.fullSync();

      expect(result.success).toBe(true);
      expect(result.pushed).toEqual([]);
      expect(result.pulled).toEqual([]);
      expect(result.errors).toEqual([]);
      expect(result.timestamp).toBeTruthy();
    });

    it('should save the last sync timestamp on success', async () => {
      mockIsConfigured.mockReturnValue(true);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);
      mockDatabase.getAll.mockResolvedValue([]);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await syncService.fullSync();

      expect(result.success).toBe(true);
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@myapp_last_sync',
        expect.any(String)
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // incrementalSync()
  // ────────────────────────────────────────────────────────────────────────

  describe('incrementalSync', () => {
    it('should return an error when Supabase is not configured', async () => {
      mockIsConfigured.mockReturnValue(false);

      const result = await syncService.incrementalSync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Supabase is not configured');
    });

    it('should return an error when a sync is already in progress', async () => {
      mockIsConfigured.mockReturnValue(true);
      (syncService as any).isSyncing = true;

      const result = await syncService.incrementalSync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Sync already in progress');
    });

    it('should reset isSyncing flag after completion', async () => {
      mockIsConfigured.mockReturnValue(true);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);
      mockDatabase.getAll.mockResolvedValue([]);
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await syncService.incrementalSync();

      expect((syncService as any).isSyncing).toBe(false);
    });

    it('should read the last sync timestamp for incremental pull', async () => {
      mockIsConfigured.mockReturnValue(true);

      const lastSync = '2026-01-10T00:00:00.000Z';
      mockAsyncStorage.getItem.mockResolvedValue(lastSync);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);
      mockDatabase.getAll.mockResolvedValue([]);

      await syncService.incrementalSync();

      // getItem called for both the lastSync timestamp and (possibly) device id
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@myapp_last_sync');
    });

    it('should succeed when there are no records to push or pull', async () => {
      mockIsConfigured.mockReturnValue(true);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);
      mockDatabase.getAll.mockResolvedValue([]);
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await syncService.incrementalSync();

      expect(result.success).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should reset isSyncing flag even when an error is thrown', async () => {
      mockIsConfigured.mockReturnValue(true);

      mockDatabase.getAll.mockRejectedValue(new Error('db error'));

      const result = await syncService.incrementalSync();

      expect((syncService as any).isSyncing).toBe(false);
      expect(result.success).toBe(false);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // pushChanges (tested indirectly through fullSync)
  // ────────────────────────────────────────────────────────────────────────

  describe('push changes (via fullSync)', () => {
    it('should push unsynced records and mark them as synced', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const unsyncedRecord = { id: 'card-1', deckId: 'deck-1', isSynced: 0 };

      // First table (settings) returns nothing, second table (decks) returns nothing,
      // etc. We want cards to have unsynced records.
      // getAll is called for push (each table) and pull (none since client returns []).
      mockDatabase.getAll.mockImplementation(async (sql: string) => {
        if (sql.includes('cards') && sql.includes('isSynced')) {
          return [unsyncedRecord];
        }
        return [];
      });

      mockDatabase.executeSql.mockResolvedValue(undefined);

      const mockClient = createMockSupabaseClient([]);
      mockGetSupabase.mockReturnValue(mockClient);

      const result = await syncService.fullSync();

      // Should have pushed cards
      const cardPush = result.pushed.find((p) => p.table === 'cards');
      expect(cardPush).toBeDefined();
      expect(cardPush!.count).toBe(1);

      // Should have marked the record as synced
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE cards SET isSynced'),
        expect.arrayContaining([1, expect.any(String), 'card-1'])
      );
    });

    it('should report an error when getSupabase returns null during push', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      // Return unsynced records but getSupabase returns null
      mockDatabase.getAll.mockImplementation(async (sql: string) => {
        if (sql.includes('decks') && sql.includes('isSynced')) {
          return [{ id: 'deck-1', name: 'Test', isSynced: 0 }];
        }
        return [];
      });

      mockGetSupabase.mockReturnValue(null);

      const result = await syncService.fullSync();

      expect(result.errors).toContain('Supabase client not available');
    });

    it('should report an error when upsert fails', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      mockDatabase.getAll.mockImplementation(async (sql: string) => {
        if (sql.includes('decks') && sql.includes('isSynced')) {
          return [{ id: 'deck-1', name: 'Test', isSynced: 0 }];
        }
        return [];
      });

      const mockClient = createMockSupabaseClient([], {
        message: 'upsert failed',
      });
      mockGetSupabase.mockReturnValue(mockClient);

      const result = await syncService.fullSync();

      expect(result.errors.some((e) => e.includes('Push failed for decks'))).toBe(
        true
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // pullChanges (tested indirectly through fullSync)
  // ────────────────────────────────────────────────────────────────────────

  describe('pull changes (via fullSync)', () => {
    it('should insert new remote records locally', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      // No unsynced local records to push
      mockDatabase.getAll.mockResolvedValue([]);

      // getFirst returns null => record does not exist locally
      mockDatabase.getFirst.mockResolvedValue(null);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      const remoteRecords = [
        { id: 'remote-deck-1', name: 'Remote Deck', updated_at: '2026-01-15T00:00:00.000Z' },
      ];

      const mockClient = createMockSupabaseClientForPull({
        decks: remoteRecords,
      });
      mockGetSupabase.mockReturnValue(mockClient);

      const result = await syncService.fullSync();

      // Should have pulled decks
      const deckPull = result.pulled.find((p) => p.table === 'decks');
      expect(deckPull).toBeDefined();
      expect(deckPull!.count).toBe(1);

      // Should have inserted the record
      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO decks'),
        expect.any(Array)
      );
    });

    it('should resolve conflicts as remote wins when remote version is higher', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      // Local record exists with version 1
      mockDatabase.getFirst.mockResolvedValue({
        id: 'deck-1',
        name: 'Local Deck',
        version: 1,
      });

      // Remote has version 2
      const remoteRecords = [
        { id: 'deck-1', name: 'Updated Remote Deck', version: 2, updated_at: '2026-01-15T00:00:00.000Z' },
      ];

      const mockClient = createMockSupabaseClientForPull({
        decks: remoteRecords,
      });
      mockGetSupabase.mockReturnValue(mockClient);

      const result = await syncService.fullSync();

      expect(result.conflicts).toContainEqual({
        table: 'decks',
        id: 'deck-1',
        resolution: 'remote',
      });
    });

    it('should resolve conflicts as local wins when local version is higher', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      mockDatabase.getAll.mockResolvedValue([]);

      // Local record with version 3
      mockDatabase.getFirst.mockResolvedValue({
        id: 'deck-1',
        name: 'Local Deck',
        version: 3,
      });

      // Remote has version 1
      const remoteRecords = [
        { id: 'deck-1', name: 'Old Remote Deck', version: 1, updated_at: '2026-01-15T00:00:00.000Z' },
      ];

      const mockClient = createMockSupabaseClientForPull({
        decks: remoteRecords,
      });
      mockGetSupabase.mockReturnValue(mockClient);

      const result = await syncService.fullSync();

      expect(result.conflicts).toContainEqual({
        table: 'decks',
        id: 'deck-1',
        resolution: 'local',
      });
    });

    it('should handle soft-deleted remote records by deleting locally', async () => {
      mockIsConfigured.mockReturnValue(true);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      mockDatabase.getAll.mockResolvedValue([]);
      mockDatabase.executeSql.mockResolvedValue(undefined);

      // Remote record has a deletedAt field (snake_case: deleted_at)
      const remoteRecords = [
        { id: 'deck-1', name: 'Deleted Deck', deleted_at: '2026-01-15T00:00:00.000Z' },
      ];

      const mockClient = createMockSupabaseClientForPull({
        decks: remoteRecords,
      });
      mockGetSupabase.mockReturnValue(mockClient);

      await syncService.fullSync();

      expect(mockDatabase.executeSql).toHaveBeenCalledWith(
        'DELETE FROM decks WHERE id = ?',
        ['deck-1']
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // getPendingChangesCount()
  // ────────────────────────────────────────────────────────────────────────

  describe('getPendingChangesCount', () => {
    it('should sum unsynced records across all tables', async () => {
      let callIndex = 0;
      mockDatabase.getAll.mockImplementation(async () => {
        callIndex++;
        // Return varying counts per table
        if (callIndex === 1) return [{ id: '1' }, { id: '2' }]; // 2
        if (callIndex === 2) return [{ id: '3' }]; // 1
        return []; // 0 for the rest
      });

      const count = await syncService.getPendingChangesCount();

      expect(count).toBe(3);
      // Should have called getAll once for each table in SYNC_TABLE_ORDER
      expect(mockDatabase.getAll).toHaveBeenCalledTimes(SYNC_TABLE_ORDER.length);
    });

    it('should return 0 when all tables have no unsynced records', async () => {
      mockDatabase.getAll.mockResolvedValue([]);

      const count = await syncService.getPendingChangesCount();

      expect(count).toBe(0);
    });

    it('should continue counting even when one table query fails', async () => {
      let callIndex = 0;
      mockDatabase.getAll.mockImplementation(async () => {
        callIndex++;
        if (callIndex === 2) {
          throw new Error('table missing');
        }
        if (callIndex === 3) {
          return [{ id: 'a' }]; // 1 record
        }
        return [];
      });

      const count = await syncService.getPendingChangesCount();

      // Should still have the 1 record from call #3 despite call #2 failing
      expect(count).toBe(1);
    });

    it('should query each table with correct SQL', async () => {
      mockDatabase.getAll.mockResolvedValue([]);

      await syncService.getPendingChangesCount();

      for (const tableName of SYNC_TABLE_ORDER) {
        expect(mockDatabase.getAll).toHaveBeenCalledWith(
          `SELECT * FROM ${tableName} WHERE isSynced = ?`,
          [0]
        );
      }
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // debouncedSync()
  // ────────────────────────────────────────────────────────────────────────

  describe('debouncedSync', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should set a timer', () => {
      syncService.debouncedSync();

      expect((syncService as any).syncTimer).not.toBeNull();
    });

    it('should clear the previous timer when called again', () => {
      syncService.debouncedSync();
      const firstTimer = (syncService as any).syncTimer;

      syncService.debouncedSync();
      const secondTimer = (syncService as any).syncTimer;

      // Timers should be different references (first was cleared)
      expect(secondTimer).not.toBe(firstTimer);
    });

    it('should call incrementalSync after the debounce period (5000ms)', () => {
      mockIsConfigured.mockReturnValue(false); // Keep it simple; sync returns quickly

      const spy = jest.spyOn(syncService, 'incrementalSync');

      syncService.debouncedSync();

      // Before timeout: should not have been called
      expect(spy).not.toHaveBeenCalled();

      // Advance time past the debounce threshold
      jest.advanceTimersByTime(5000);

      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });

    it('should only fire once when called multiple times within the debounce window', () => {
      mockIsConfigured.mockReturnValue(false);

      const spy = jest.spyOn(syncService, 'incrementalSync');

      syncService.debouncedSync();
      jest.advanceTimersByTime(2000);
      syncService.debouncedSync(); // resets the timer
      jest.advanceTimersByTime(2000);
      syncService.debouncedSync(); // resets again
      jest.advanceTimersByTime(5000); // now 5000ms after last call

      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });

    it('should set syncTimer to null after the timer fires', async () => {
      mockIsConfigured.mockReturnValue(false);

      syncService.debouncedSync();
      jest.advanceTimersByTime(5000);

      // Allow microtasks (async incrementalSync) to flush
      await Promise.resolve();

      expect((syncService as any).syncTimer).toBeNull();
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // startAutoSync / stopAutoSync
  // ────────────────────────────────────────────────────────────────────────

  describe('startAutoSync / stopAutoSync', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      syncService.stopAutoSync();
      jest.useRealTimers();
    });

    it('should set an auto-sync interval', () => {
      syncService.startAutoSync(60000);

      expect((syncService as any).autoSyncInterval).not.toBeNull();
    });

    it('should call incrementalSync on each interval tick', () => {
      mockIsConfigured.mockReturnValue(false);
      const spy = jest.spyOn(syncService, 'incrementalSync');

      syncService.startAutoSync(10000);

      jest.advanceTimersByTime(10000);
      expect(spy).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(10000);
      expect(spy).toHaveBeenCalledTimes(2);

      spy.mockRestore();
    });

    it('should use the default interval of 300000ms (5 minutes)', () => {
      mockIsConfigured.mockReturnValue(false);
      const spy = jest.spyOn(syncService, 'incrementalSync');

      syncService.startAutoSync(); // no argument => 300000ms

      jest.advanceTimersByTime(300000);
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });

    it('should clear the previous interval when startAutoSync is called again', () => {
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

      syncService.startAutoSync(10000);
      const firstInterval = (syncService as any).autoSyncInterval;

      syncService.startAutoSync(20000);

      expect(clearIntervalSpy).toHaveBeenCalledWith(firstInterval);

      clearIntervalSpy.mockRestore();
    });

    it('stopAutoSync should clear the interval', () => {
      syncService.startAutoSync(10000);
      expect((syncService as any).autoSyncInterval).not.toBeNull();

      syncService.stopAutoSync();

      expect((syncService as any).autoSyncInterval).toBeNull();
    });

    it('stopAutoSync should be safe to call when no interval is active', () => {
      expect(() => syncService.stopAutoSync()).not.toThrow();
      expect((syncService as any).autoSyncInterval).toBeNull();
    });
  });
});

// ── Mock helpers ──────────────────────────────────────────────────────────────

/**
 * Creates a mock Supabase client where `from(table).upsert()` and
 * `from(table).select()` return the specified data or error.
 *
 * For push: upsert resolves with given error (or no error).
 * For pull: select resolves with empty data.
 */
function createMockSupabaseClient(
  _data: any[] = [],
  upsertError: { message: string } | null = null
) {
  return {
    from: jest.fn(() => ({
      upsert: jest.fn().mockResolvedValue({
        error: upsertError,
      }),
      select: jest.fn().mockReturnValue({
        gt: jest.fn().mockResolvedValue({ data: [], error: null }),
        then: (resolve: any) => Promise.resolve({ data: [], error: null }).then(resolve),
        catch: (fn: any) => Promise.resolve({ data: [], error: null }).catch(fn),
        finally: (fn: any) => Promise.resolve({ data: [], error: null }).finally(fn),
      }),
    })),
  };
}

/**
 * Creates a mock Supabase client tailored for pull tests, where specific tables
 * return specific remote records.
 */
function createMockSupabaseClientForPull(
  tableData: Record<string, any[]>
) {
  return {
    from: jest.fn((tableName: string) => {
      const records = tableData[tableName] || [];
      return {
        upsert: jest.fn().mockResolvedValue({ error: null }),
        select: jest.fn().mockReturnValue({
          gt: jest.fn().mockResolvedValue({ data: records, error: null }),
          then: (resolve: any) => Promise.resolve({ data: records, error: null }).then(resolve),
          catch: (fn: any) => Promise.resolve({ data: records, error: null }).catch(fn),
          finally: (fn: any) => Promise.resolve({ data: records, error: null }).finally(fn),
        }),
      };
    }),
  };
}
