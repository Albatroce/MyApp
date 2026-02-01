import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbLogger } from '../utils/logger';

interface TableRow {
  [key: string]: unknown;
}

// Prefix for all AsyncStorage keys used by the database
const DB_PREFIX = '@myapp_db_';

class Database {
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) {
      dbLogger.debug('Already initialized, skipping');
      return;
    }

    try {
      dbLogger.debug('Initializing database...');
      // Initialize default settings if not exist
      dbLogger.debug('Checking if settings exist...');
      const settingsExists = await this.getFirst('SELECT * FROM settings WHERE id = ?', [
        'default-settings-id',
      ]);
      dbLogger.debug('Settings check result:', { exists: !!settingsExists });

      if (!settingsExists) {
        dbLogger.debug('Creating default settings...');
        await this.executeSql('INSERT INTO settings (id, activeDays) VALUES (?, ?)', [
          'default-settings-id',
          JSON.stringify([1, 2, 3, 4, 5, 6, 0]),
        ]);
        dbLogger.debug('Default settings created');
      }
      this.initialized = true;
      dbLogger.info('Database initialized successfully');
    } catch (error) {
      dbLogger.error('Database initialization failed', error);
      throw error;
    }
  }

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      // eslint-disable-next-line no-bitwise
      const r = (Math.random() * 16) | 0;
      // eslint-disable-next-line no-bitwise
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Helper methods - AsyncStorage-based implementation
  async executeSql(sql: string, params: unknown[] = []): Promise<unknown> {
    try {
      const result = await this._parseAndExecuteSql(sql, params);
      return result;
    } catch (error) {
      dbLogger.error('SQL Error', { sql, params, error });
      throw error;
    }
  }

  async getAll(sql: string, params: unknown[] = []): Promise<TableRow[]> {
    const results = await this.executeSql(sql, params);
    return Array.isArray(results) ? results : [];
  }

  async getFirst(sql: string, params: unknown[] = []): Promise<TableRow | null> {
    const results = await this.getAll(sql, params);
    return results.length > 0 ? results[0] : null;
  }

  private async _parseAndExecuteSql(
    sql: string,
    params: unknown[]
  ): Promise<TableRow | TableRow[]> {
    const selectMatch = sql.match(/FROM (\w+)/i);
    const insertMatch = sql.match(/INSERT INTO (\w+)/i);
    const updateMatch = sql.match(/UPDATE (\w+)/i);
    const deleteMatch = sql.match(/DELETE FROM (\w+)/i);

    if (selectMatch) {
      return await this._handleSelect(selectMatch[1], sql, params);
    } else if (insertMatch) {
      return await this._handleInsert(insertMatch[1], sql, params);
    } else if (updateMatch) {
      return await this._handleUpdate(updateMatch[1], sql, params);
    } else if (deleteMatch) {
      return await this._handleDelete(deleteMatch[1], sql, params);
    }
    return [];
  }

  private async _handleInsert(table: string, sql: string, params: unknown[]): Promise<TableRow> {
    const key = `${DB_PREFIX}${table}`;
    const items = await this._getTableData(key);
    const columns =
      sql
        .match(/\((.*?)\)\s*VALUES/i)?.[1]
        .split(',')
        .map(c => c.trim()) || [];
    const values: TableRow = {};
    columns.forEach((col, i) => {
      values[col] = params[i];
    });
    items.push(values);
    await AsyncStorage.setItem(key, JSON.stringify(items));
    return values;
  }

  private async _handleSelect(table: string, sql: string, params: unknown[]): Promise<TableRow[]> {
    const key = `${DB_PREFIX}${table}`;
    const items = await this._getTableData(key);
    if (sql.includes('WHERE')) {
      const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
      if (whereMatch) {
        const column = whereMatch[1];
        return items.filter(item => item[column] === params[0]);
      }
    }
    return items;
  }

  private async _handleUpdate(table: string, sql: string, params: unknown[]): Promise<TableRow[]> {
    const key = `${DB_PREFIX}${table}`;
    const items = await this._getTableData(key);
    const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
    if (whereMatch) {
      const column = whereMatch[1];
      const whereValue = params[params.length - 1];
      const updated = items.map(item => {
        if (item[column] === whereValue) {
          const setMatch = sql.match(/SET\s+([\w=,\s?]+)\s+WHERE/i);
          if (setMatch) {
            const setClauses = setMatch[1].split(',');
            setClauses.forEach((clause, i) => {
              const colName = clause.split('=')[0].trim();
              if (i < params.length - 1) {
                item[colName] = params[i];
              }
            });
          }
        }
        return item;
      });
      await AsyncStorage.setItem(key, JSON.stringify(updated));
      return updated;
    }
    return items;
  }

  private async _handleDelete(table: string, sql: string, params: unknown[]): Promise<TableRow[]> {
    const key = `${DB_PREFIX}${table}`;
    const items = await this._getTableData(key);
    const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
    if (whereMatch) {
      const column = whereMatch[1];
      const filtered = items.filter(item => item[column] !== params[0]);
      await AsyncStorage.setItem(key, JSON.stringify(filtered));
      return filtered;
    }
    return items;
  }

  private async _getTableData(key: string): Promise<TableRow[]> {
    try {
      const data = await AsyncStorage.getItem(key);
      if (!data) {
        return [];
      }
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) {
        dbLogger.warn('Invalid table data format, expected array', { key });
        return [];
      }
      return parsed;
    } catch (error) {
      dbLogger.error('Error reading table', { key, error });
      return [];
    }
  }
}

const database = new Database();

export default database;
