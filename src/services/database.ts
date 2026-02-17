import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbLogger } from '../utils/logger';
import { runMigrations } from './migrations';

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

      // Run any pending migrations first
      await runMigrations();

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
    // Normalize whitespace so the regex works on multi-line SQL
    const normalizedSql = sql.replace(/\s+/g, ' ');
    const columns =
      normalizedSql
        .match(/\((.*?)\)\s*VALUES/i)?.[1]
        ?.split(',')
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
    let items = await this._getTableData(key);
    let paramIndex = 0;

    // Check for DISTINCT
    const isDistinct = /SELECT\s+DISTINCT/i.test(sql);

    // Handle WHERE clause with multiple conditions
    if (sql.includes('WHERE')) {
      items = this._applyWhereClause(items, sql, params, paramIndex);
      // Count how many params were used by WHERE clause
      const whereParamCount = (sql.match(/\?/g) || []).length;
      const orderByMatch = sql.match(/ORDER\s+BY/i);
      const limitMatch = sql.match(/LIMIT\s+\?/i);
      if (orderByMatch) {
        paramIndex = whereParamCount - (limitMatch ? 1 : 0);
      }
    }

    // Handle ORDER BY clause
    const orderByMatch = sql.match(/ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?/i);
    if (orderByMatch) {
      const orderColumn = orderByMatch[1];
      const orderDirection = (orderByMatch[2] || 'ASC').toUpperCase();
      items = this._sortItems(items, orderColumn, orderDirection);
    }

    // Handle LIMIT clause
    const limitMatch = sql.match(/LIMIT\s+(\d+|\?)/i);
    if (limitMatch) {
      let limitValue: number;
      if (limitMatch[1] === '?') {
        // Find the last param (LIMIT is typically last)
        limitValue = Number(params[params.length - 1]) || items.length;
      } else {
        limitValue = parseInt(limitMatch[1], 10);
      }
      items = items.slice(0, limitValue);
    }

    // Handle DISTINCT - extract unique values for specified column
    if (isDistinct) {
      const columnMatch = sql.match(/SELECT\s+DISTINCT\s+(\w+)/i);
      if (columnMatch) {
        const distinctColumn = columnMatch[1];
        const seen = new Set<unknown>();
        items = items.filter(item => {
          const value = item[distinctColumn];
          if (seen.has(value)) {
            return false;
          }
          seen.add(value);
          return true;
        });
      }
    }

    return items;
  }

  /**
   * Apply WHERE clause filters to items
   * Supports: =, !=, <, >, <=, >=, AND conditions
   */
  private _applyWhereClause(
    items: TableRow[],
    sql: string,
    params: unknown[],
    _startParamIndex: number
  ): TableRow[] {
    // Extract WHERE clause only (stop at ORDER BY or LIMIT)
    const whereClauseMatch = sql.match(/WHERE\s+(.+?)(?:\s+ORDER\s+BY|\s+LIMIT|$)/i);
    if (!whereClauseMatch) {
      return items;
    }

    const whereClause = whereClauseMatch[1].trim();

    // Count params used in WHERE clause only (not ORDER BY or LIMIT params)
    const whereParamCount = (whereClause.match(/\?/g) || []).length;
    const whereParams = params.slice(0, whereParamCount);

    // Split by AND (simple implementation)
    const conditions = whereClause.split(/\s+AND\s+/i);

    return items.filter(item => {
      // Reset param index for each item evaluation
      let localParamIndex = 0;

      return conditions.every(condition => {
        // Match: column operator value/placeholder
        const condMatch = condition.match(/(\w+)\s*(=|!=|<>|<=|>=|<|>)\s*(\?|"[^"]*"|'[^']*'|\d+)/);
        if (!condMatch) {
          return true; // Skip unparseable conditions
        }

        const column = condMatch[1];
        const operator = condMatch[2];
        let value: unknown;

        if (condMatch[3] === '?') {
          value = whereParams[localParamIndex++];
        } else if (condMatch[3].startsWith('"') || condMatch[3].startsWith("'")) {
          // Remove quotes from literal string
          value = condMatch[3].slice(1, -1);
        } else {
          // Numeric literal
          value = parseFloat(condMatch[3]);
        }

        const itemValue = item[column];

        switch (operator) {
          case '=':
            return itemValue === value;
          case '!=':
          case '<>':
            return itemValue !== value;
          case '<':
            return (itemValue as number) < (value as number);
          case '>':
            return (itemValue as number) > (value as number);
          case '<=':
            return (itemValue as number) <= (value as number);
          case '>=':
            return (itemValue as number) >= (value as number);
          default:
            return true;
        }
      });
    });
  }

  /**
   * Sort items by column and direction
   */
  private _sortItems(items: TableRow[], column: string, direction: string): TableRow[] {
    return [...items].sort((a, b) => {
      const aVal = a[column];
      const bVal = b[column];

      // Handle null/undefined
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return direction === 'ASC' ? -1 : 1;
      if (bVal == null) return direction === 'ASC' ? 1 : -1;

      // String comparison
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const comparison = aVal.localeCompare(bVal);
        return direction === 'ASC' ? comparison : -comparison;
      }

      // Numeric/date comparison
      const aNum = typeof aVal === 'string' ? new Date(aVal).getTime() : Number(aVal);
      const bNum = typeof bVal === 'string' ? new Date(bVal).getTime() : Number(bVal);

      if (isNaN(aNum) || isNaN(bNum)) {
        // Fallback to string comparison
        const comparison = String(aVal).localeCompare(String(bVal));
        return direction === 'ASC' ? comparison : -comparison;
      }

      return direction === 'ASC' ? aNum - bNum : bNum - aNum;
    });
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
