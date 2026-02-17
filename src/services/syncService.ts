import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabase, isSupabaseConfigured } from './supabaseClient';
import { logger } from '../utils/logger';
import { SyncResult, SYNC_TABLE_ORDER, SyncTableName } from '../types/Sync';
import database from './database';

const syncLogger = logger.createContext('Sync');

const LAST_SYNC_KEY = '@myapp_last_sync';
const DEVICE_ID_KEY = '@myapp_device_id';
const SYNC_DEBOUNCE_MS = 5000;

class SyncService {
  private isSyncing = false;
  private deviceId: string | null = null;
  private syncTimer: ReturnType<typeof setTimeout> | null = null;
  private autoSyncInterval: ReturnType<typeof setInterval> | null = null;

  /**
   * Initialize the sync service by loading or generating a device ID.
   */
  async init(): Promise<void> {
    try {
      this.deviceId = await this.getDeviceId();
      syncLogger.info('SyncService initialized', { deviceId: this.deviceId });
    } catch (error) {
      syncLogger.error('Failed to initialize SyncService', error);
    }
  }

  /**
   * Get or create a unique device ID, persisted in AsyncStorage.
   */
  async getDeviceId(): Promise<string> {
    try {
      if (this.deviceId) {
        return this.deviceId;
      }

      const storedId = await AsyncStorage.getItem(DEVICE_ID_KEY);
      if (storedId) {
        this.deviceId = storedId;
        return storedId;
      }

      const newId = this.generateUUID();
      await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
      this.deviceId = newId;
      syncLogger.info('Generated new device ID', { deviceId: newId });
      return newId;
    } catch (error) {
      syncLogger.error('Failed to get/create device ID', error);
      const fallbackId = this.generateUUID();
      this.deviceId = fallbackId;
      return fallbackId;
    }
  }

  /**
   * Read the last sync timestamp from AsyncStorage.
   */
  async getLastSyncTimestamp(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(LAST_SYNC_KEY);
    } catch (error) {
      syncLogger.error('Failed to read last sync timestamp', error);
      return null;
    }
  }

  /**
   * Write the last sync timestamp to AsyncStorage.
   */
  async setLastSyncTimestamp(timestamp: string): Promise<void> {
    try {
      await AsyncStorage.setItem(LAST_SYNC_KEY, timestamp);
    } catch (error) {
      syncLogger.error('Failed to write last sync timestamp', error);
    }
  }

  /**
   * Perform a full sync: push all unsynced local changes, then pull everything from cloud.
   */
  async fullSync(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      pushed: [],
      pulled: [],
      conflicts: [],
      errors: [],
      timestamp: new Date().toISOString(),
    };

    if (!isSupabaseConfigured()) {
      result.errors.push('Supabase is not configured');
      syncLogger.warn('Full sync aborted: Supabase not configured');
      return result;
    }

    if (this.isSyncing) {
      result.errors.push('Sync already in progress');
      syncLogger.warn('Full sync aborted: already syncing');
      return result;
    }

    this.isSyncing = true;
    syncLogger.info('Starting full sync');

    try {
      const pushResult = await this.pushChanges();
      result.pushed = pushResult.pushed;
      result.errors.push(...pushResult.errors);

      const pullResult = await this.pullChanges(null);
      result.pulled = pullResult.pulled;
      result.conflicts = pullResult.conflicts;
      result.errors.push(...pullResult.errors);

      result.success = result.errors.length === 0;
      result.timestamp = new Date().toISOString();
      await this.setLastSyncTimestamp(result.timestamp);

      syncLogger.info('Full sync completed', {
        pushed: result.pushed,
        pulled: result.pulled,
        conflicts: result.conflicts.length,
        errors: result.errors.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.errors.push(`Full sync failed: ${message}`);
      syncLogger.error('Full sync failed', error);
    } finally {
      this.isSyncing = false;
    }

    return result;
  }

  /**
   * Perform an incremental (delta) sync since the last sync timestamp.
   */
  async incrementalSync(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      pushed: [],
      pulled: [],
      conflicts: [],
      errors: [],
      timestamp: new Date().toISOString(),
    };

    if (!isSupabaseConfigured()) {
      result.errors.push('Supabase is not configured');
      syncLogger.warn('Incremental sync aborted: Supabase not configured');
      return result;
    }

    if (this.isSyncing) {
      result.errors.push('Sync already in progress');
      syncLogger.warn('Incremental sync aborted: already syncing');
      return result;
    }

    this.isSyncing = true;
    syncLogger.info('Starting incremental sync');

    try {
      const lastSyncTimestamp = await this.getLastSyncTimestamp();

      const pushResult = await this.pushChanges();
      result.pushed = pushResult.pushed;
      result.errors.push(...pushResult.errors);

      const pullResult = await this.pullChanges(lastSyncTimestamp);
      result.pulled = pullResult.pulled;
      result.conflicts = pullResult.conflicts;
      result.errors.push(...pullResult.errors);

      result.success = result.errors.length === 0;
      result.timestamp = new Date().toISOString();
      await this.setLastSyncTimestamp(result.timestamp);

      syncLogger.info('Incremental sync completed', {
        pushed: result.pushed,
        pulled: result.pulled,
        conflicts: result.conflicts.length,
        errors: result.errors.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.errors.push(`Incremental sync failed: ${message}`);
      syncLogger.error('Incremental sync failed', error);
    } finally {
      this.isSyncing = false;
    }

    return result;
  }

  /**
   * Push all unsynced local records to Supabase for each table.
   */
  private async pushChanges(): Promise<{
    pushed: SyncResult['pushed'];
    errors: string[];
  }> {
    const pushed: SyncResult['pushed'] = [];
    const errors: string[] = [];

    for (const tableName of SYNC_TABLE_ORDER) {
      try {
        const unsyncedRecords = await database.getAll(
          `SELECT * FROM ${tableName} WHERE isSynced = ?`,
          [0]
        );

        if (unsyncedRecords.length === 0) {
          continue;
        }

        syncLogger.debug(`Pushing ${unsyncedRecords.length} records for ${tableName}`);

        const snakeCaseRecords = unsyncedRecords.map(record =>
          this.camelToSnake(record as Record<string, unknown>)
        );

        const client = getSupabase();
        if (!client) {
          errors.push('Supabase client not available');
          continue;
        }

        const { error } = await client
          .from(tableName)
          .upsert(snakeCaseRecords, { onConflict: 'id' });

        if (error) {
          const errorMsg = `Push failed for ${tableName}: ${error.message}`;
          errors.push(errorMsg);
          syncLogger.error(errorMsg, error);
          continue;
        }

        // Mark local records as synced
        const now = new Date().toISOString();
        for (const record of unsyncedRecords) {
          try {
            await database.executeSql(
              `UPDATE ${tableName} SET isSynced = ?, lastSyncedAt = ? WHERE id = ?`,
              [1, now, record.id]
            );
          } catch (updateError) {
            syncLogger.error(
              `Failed to mark record ${record.id} as synced in ${tableName}`,
              updateError
            );
          }
        }

        pushed.push({ table: tableName, count: unsyncedRecords.length });
        syncLogger.info(`Pushed ${unsyncedRecords.length} records for ${tableName}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const errorMsg = `Push error for ${tableName}: ${message}`;
        errors.push(errorMsg);
        syncLogger.error(errorMsg, error);
      }
    }

    return { pushed, errors };
  }

  /**
   * Pull changes from Supabase. If `since` is null, pull everything; otherwise pull only
   * records updated after the given timestamp.
   */
  private async pullChanges(since: string | null): Promise<{
    pulled: SyncResult['pulled'];
    conflicts: SyncResult['conflicts'];
    errors: string[];
  }> {
    const pulled: SyncResult['pulled'] = [];
    const conflicts: SyncResult['conflicts'] = [];
    const errors: string[] = [];

    for (const tableName of SYNC_TABLE_ORDER) {
      try {
        const client = getSupabase();
        if (!client) {
          errors.push('Supabase client not available');
          continue;
        }

        let query = client.from(tableName).select('*');

        if (since !== null) {
          query = query.gt('updated_at', since);
        }

        const { data: remoteRecords, error } = await query;

        if (error) {
          const errorMsg = `Pull failed for ${tableName}: ${error.message}`;
          errors.push(errorMsg);
          syncLogger.error(errorMsg, error);
          continue;
        }

        if (!remoteRecords || remoteRecords.length === 0) {
          continue;
        }

        syncLogger.debug(`Pulled ${remoteRecords.length} records for ${tableName}`);

        let pullCount = 0;

        for (const remoteRecord of remoteRecords) {
          try {
            const camelRecord = this.snakeToCamel(remoteRecord as Record<string, unknown>);

            // Handle soft-deleted records
            if (camelRecord.deletedAt) {
              await this.handleDeletedRecord(tableName, camelRecord.id as string);
              pullCount++;
              continue;
            }

            // Check if the record exists locally
            const localRecord = await database.getFirst(`SELECT * FROM ${tableName} WHERE id = ?`, [
              camelRecord.id,
            ]);

            if (!localRecord) {
              // Insert new record locally
              // Mark as synced since it came from the cloud
              const syncedRecord: Record<string, unknown> = { ...camelRecord, isSynced: true };
              const syncedColumns = Object.keys(syncedRecord);
              const syncedPlaceholders = syncedColumns.map(() => '?').join(', ');
              const syncedValues = syncedColumns.map(col => syncedRecord[col]);

              await database.executeSql(
                `INSERT INTO ${tableName} (${syncedColumns.join(
                  ', '
                )}) VALUES (${syncedPlaceholders})`,
                syncedValues
              );
              pullCount++;
            } else {
              // Conflict resolution: compare versions
              const localVersion = (localRecord.version as number) || 0;
              const remoteVersion = (camelRecord.version as number) || 0;

              if (remoteVersion > localVersion) {
                // Remote wins: update local record
                const columns = Object.keys(camelRecord).filter(col => col !== 'id');
                const setClauses = columns.map(col => `${col} = ?`).join(', ');
                const values = columns.map(col => camelRecord[col]);
                values.push(camelRecord.id);

                await database.executeSql(
                  `UPDATE ${tableName} SET ${setClauses}, isSynced = ? WHERE id = ?`,
                  [...columns.map(col => camelRecord[col]), 1, camelRecord.id]
                );

                conflicts.push({
                  table: tableName,
                  id: camelRecord.id as string,
                  resolution: 'remote',
                });
                pullCount++;
              } else if (localVersion > remoteVersion) {
                // Local wins: skip remote update
                conflicts.push({
                  table: tableName,
                  id: camelRecord.id as string,
                  resolution: 'local',
                });
                syncLogger.debug(
                  `Conflict for ${tableName}/${camelRecord.id}: local wins (v${localVersion} > v${remoteVersion})`
                );
              }
              // If versions are equal, no action needed
            }
          } catch (recordError) {
            const message =
              recordError instanceof Error ? recordError.message : String(recordError);
            errors.push(`Pull record error in ${tableName}: ${message}`);
            syncLogger.error(`Error processing remote record in ${tableName}`, recordError);
          }
        }

        if (pullCount > 0) {
          pulled.push({ table: tableName, count: pullCount });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const errorMsg = `Pull error for ${tableName}: ${message}`;
        errors.push(errorMsg);
        syncLogger.error(errorMsg, error);
      }
    }

    return { pulled, conflicts, errors };
  }

  /**
   * Handle a soft-deleted remote record by removing it from local storage.
   */
  private async handleDeletedRecord(tableName: SyncTableName, recordId: string): Promise<void> {
    try {
      await database.executeSql(`DELETE FROM ${tableName} WHERE id = ?`, [recordId]);
      syncLogger.debug(`Deleted local record ${recordId} from ${tableName} (remote soft-delete)`);
    } catch (error) {
      syncLogger.error(`Failed to delete local record ${recordId} from ${tableName}`, error);
    }
  }

  /**
   * Convert an object's keys from camelCase to snake_case.
   */
  private camelToSnake(obj: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      result[this.camelToSnakeKey(key)] = obj[key];
    }
    return result;
  }

  /**
   * Convert an object's keys from snake_case to camelCase.
   */
  private snakeToCamel(obj: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      result[this.snakeToCamelKey(key)] = obj[key];
    }
    return result;
  }

  /**
   * Convert a single camelCase key to snake_case.
   * e.g. 'deckId' -> 'deck_id'
   */
  private camelToSnakeKey(key: string): string {
    return key.replace(/([A-Z])/g, '_$1').toLowerCase();
  }

  /**
   * Convert a single snake_case key to camelCase.
   * e.g. 'deck_id' -> 'deckId'
   */
  private snakeToCamelKey(key: string): string {
    return key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  /**
   * Debounce sync calls. Clears any existing pending sync timer and sets a new one.
   */
  debouncedSync(): void {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
    }

    this.syncTimer = setTimeout(async () => {
      try {
        await this.incrementalSync();
      } catch (error) {
        syncLogger.error('Debounced sync failed', error);
      }
      this.syncTimer = null;
    }, SYNC_DEBOUNCE_MS);
  }

  /**
   * Start periodic auto-sync at the given interval (default: 5 minutes).
   */
  startAutoSync(intervalMs: number = 300000): void {
    this.stopAutoSync();

    syncLogger.info(`Starting auto-sync with interval ${intervalMs}ms`);

    this.autoSyncInterval = setInterval(async () => {
      try {
        await this.incrementalSync();
      } catch (error) {
        syncLogger.error('Auto-sync failed', error);
      }
    }, intervalMs);
  }

  /**
   * Stop the periodic auto-sync interval.
   */
  stopAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
      syncLogger.info('Auto-sync stopped');
    }
  }

  /**
   * Count all local records across all tables where isSynced is false.
   */
  async getPendingChangesCount(): Promise<number> {
    let total = 0;

    for (const tableName of SYNC_TABLE_ORDER) {
      try {
        const records = await database.getAll(`SELECT * FROM ${tableName} WHERE isSynced = ?`, [0]);
        total += records.length;
      } catch (error) {
        syncLogger.error(`Failed to count pending changes for ${tableName}`, error);
      }
    }

    return total;
  }

  /**
   * Generate a UUID v4 string.
   */
  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      // eslint-disable-next-line no-bitwise
      const r = (Math.random() * 16) | 0;
      // eslint-disable-next-line no-bitwise
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

export const syncService = new SyncService();
export default syncService;
