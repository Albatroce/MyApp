// SQLite mock for Jest
class MockDatabase {
  constructor() {
    this.tables = {};
    this.initialized = false;
  }

  transaction(callback) {
    const mockTx = {
      executeSql: (sql, args = [], success = () => {}, error = () => {}) => {
        // Simulate successful result with callback style
        try {
          success(mockTx, this._createMockResult(sql, args));
        } catch (e) {
          error(mockTx, e);
        }
      },
    };
    callback(mockTx);
  }

  // Promise-based executeSql (when enablePromise(true))
  // The promise-based API returns [[result]] format
  executeSql(sql, args = []) {
    const result = this._createMockResult(sql, args);
    // Return as [[result]] - the result is wrapped twice
    return Promise.resolve([result]);
  }

  _createMockResult(sql, args) {
    const sqlUpperCase = sql.toUpperCase();

    // Create realistic mock data based on the query
    let rows = [];

    if (sqlUpperCase.includes('COUNT')) {
      rows = [{ count: 0 }];
    } else if (sqlUpperCase.includes('SELECT') && sqlUpperCase.includes('settings')) {
      rows = [{ key: 'setting', value: 'value' }];
    }

    return {
      rows: {
        _array: rows,
        length: rows.length,
        item: index => rows[index] || null,
      },
      rowsAffected: 0,
      insertId: 1,
    };
  }

  close() {
    return Promise.resolve();
  }
}

module.exports = {
  openDatabase: jest.fn(() => Promise.resolve(new MockDatabase())),
  deleteDatabase: jest.fn(() => Promise.resolve()),
  enablePromise: jest.fn(),
};
