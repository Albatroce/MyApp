/**
 * Data Migration Framework for AsyncStorage
 *
 * Handles schema versioning and migrations for the local database.
 * Each migration has a version number and an up() function.
 * Migrations are run in order when the app starts.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../utils/logger';

const migrationLogger = logger.createContext('Migrations');

const SCHEMA_VERSION_KEY = '@myapp_schema_version';
const CURRENT_SCHEMA_VERSION = 4;

interface Migration {
  version: number;
  name: string;
  up: () => Promise<void>;
}

/**
 * List of all migrations in order.
 * Add new migrations at the end with incrementing version numbers.
 */
const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: async () => {
      // Initial schema - sessions table structure
      // This migration ensures the sessions table has the correct structure
      migrationLogger.info('Running migration: initial_schema');

      // No-op for initial version since tables are created on first use
      // This serves as a baseline for future migrations
    },
  },
  {
    version: 2,
    name: 'add_sync_fields_to_session_challenge',
    up: async () => {
      migrationLogger.info('Running migration: add_sync_fields_to_session_challenge');

      const sessionsKey = '@myapp_db_sessions';
      const sessionsData = await AsyncStorage.getItem(sessionsKey);
      if (sessionsData) {
        const sessions = JSON.parse(sessionsData);
        const updated = sessions.map((s: Record<string, unknown>) => ({
          ...s,
          version: (s.version as number) || 1,
          isSynced: s.isSynced ?? false,
          lastSyncedAt: (s.lastSyncedAt as string) || null,
        }));
        await AsyncStorage.setItem(sessionsKey, JSON.stringify(updated));
      }

      const challengesKey = '@myapp_db_challenges';
      const challengesData = await AsyncStorage.getItem(challengesKey);
      if (challengesData) {
        const challenges = JSON.parse(challengesData);
        const updated = challenges.map((c: Record<string, unknown>) => ({
          ...c,
          version: (c.version as number) || 1,
          isSynced: c.isSynced ?? false,
          lastSyncedAt: (c.lastSyncedAt as string) || null,
        }));
        await AsyncStorage.setItem(challengesKey, JSON.stringify(updated));
      }
    },
  },
  {
    version: 3,
    name: 'add_soft_delete_fields',
    up: async () => {
      migrationLogger.info('Running migration: add_soft_delete_fields');

      for (const tableName of ['decks', 'cards', 'sections', 'sessions', 'challenges']) {
        const key = `@myapp_db_${tableName}`;
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const items = JSON.parse(data);
          const updated = items.map((item: Record<string, unknown>) => ({
            ...item,
            deletedAt: (item.deletedAt as string) || null,
          }));
          await AsyncStorage.setItem(key, JSON.stringify(updated));
        }
      }
    },
  },
  {
    version: 4,
    name: 'add_user_id_field',
    up: async () => {
      migrationLogger.info('Running migration: add_user_id_field');

      for (const tableName of [
        'decks',
        'cards',
        'sections',
        'reviews',
        'sessions',
        'challenges',
        'settings',
      ]) {
        const key = `@myapp_db_${tableName}`;
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const items = JSON.parse(data);
          const updated = items.map((item: Record<string, unknown>) => ({
            ...item,
            userId: (item.userId as string) || null,
          }));
          await AsyncStorage.setItem(key, JSON.stringify(updated));
        }
      }
    },
  },
];

/**
 * Gets the current schema version from storage
 */
async function getCurrentVersion(): Promise<number> {
  try {
    const version = await AsyncStorage.getItem(SCHEMA_VERSION_KEY);
    return version ? parseInt(version, 10) : 0;
  } catch (error) {
    migrationLogger.error('Error reading schema version', error);
    return 0;
  }
}

/**
 * Sets the schema version in storage
 */
async function setVersion(version: number): Promise<void> {
  await AsyncStorage.setItem(SCHEMA_VERSION_KEY, version.toString());
}

/**
 * Runs all pending migrations
 * Should be called during app initialization before database.init()
 */
export async function runMigrations(): Promise<void> {
  try {
    const currentVersion = await getCurrentVersion();
    migrationLogger.info('Current schema version', { currentVersion });

    if (currentVersion >= CURRENT_SCHEMA_VERSION) {
      migrationLogger.debug('No migrations needed');
      return;
    }

    const pendingMigrations = migrations.filter(m => m.version > currentVersion);

    if (pendingMigrations.length === 0) {
      migrationLogger.debug('No pending migrations');
      await setVersion(CURRENT_SCHEMA_VERSION);
      return;
    }

    migrationLogger.info('Running migrations', {
      from: currentVersion,
      to: CURRENT_SCHEMA_VERSION,
      count: pendingMigrations.length,
    });

    for (const migration of pendingMigrations) {
      migrationLogger.info(`Running migration ${migration.version}: ${migration.name}`);
      try {
        await migration.up();
        await setVersion(migration.version);
        migrationLogger.info(`Migration ${migration.version} completed`);
      } catch (error) {
        migrationLogger.error(`Migration ${migration.version} failed`, error);
        throw new Error(`Migration ${migration.version} (${migration.name}) failed: ${error}`);
      }
    }

    migrationLogger.info('All migrations completed successfully');
  } catch (error) {
    migrationLogger.error('Migration process failed', error);
    throw error;
  }
}

/**
 * Gets the current schema version (for debugging/display)
 */
export async function getSchemaVersion(): Promise<number> {
  return getCurrentVersion();
}

/**
 * Resets the schema version (for testing only)
 */
export async function resetSchemaVersion(): Promise<void> {
  if (__DEV__) {
    await AsyncStorage.removeItem(SCHEMA_VERSION_KEY);
    migrationLogger.warn('Schema version reset (DEV only)');
  }
}

export { CURRENT_SCHEMA_VERSION };
