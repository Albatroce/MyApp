/**
 * Tests for Logger utility
 */

import { Logger, LogLevel, logger, dbLogger, apiLogger } from './logger';

describe('Logger', () => {
  let consoleSpy: {
    log: jest.SpyInstance;
    debug: jest.SpyInstance;
    info: jest.SpyInstance;
    warn: jest.SpyInstance;
    error: jest.SpyInstance;
  };

  beforeEach(() => {
    // Spy on console methods
    consoleSpy = {
      log: jest.spyOn(console, 'log').mockImplementation(),
      debug: jest.spyOn(console, 'debug').mockImplementation(),
      info: jest.spyOn(console, 'info').mockImplementation(),
      warn: jest.spyOn(console, 'warn').mockImplementation(),
      error: jest.spyOn(console, 'error').mockImplementation(),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('LogLevel enum', () => {
    it('should have correct numeric values', () => {
      expect(LogLevel.DEBUG).toBe(0);
      expect(LogLevel.INFO).toBe(1);
      expect(LogLevel.WARN).toBe(2);
      expect(LogLevel.ERROR).toBe(3);
      expect(LogLevel.NONE).toBe(4);
    });

    it('should have levels in ascending order of severity', () => {
      expect(LogLevel.DEBUG).toBeLessThan(LogLevel.INFO);
      expect(LogLevel.INFO).toBeLessThan(LogLevel.WARN);
      expect(LogLevel.WARN).toBeLessThan(LogLevel.ERROR);
      expect(LogLevel.ERROR).toBeLessThan(LogLevel.NONE);
    });
  });

  describe('Logger class', () => {
    describe('constructor', () => {
      it('should create logger with default config', () => {
        const testLogger = new Logger();
        // In __DEV__ mode (test environment), level should be DEBUG
        testLogger.debug('test message');
        expect(consoleSpy.debug).toHaveBeenCalled();
      });

      it('should accept custom config', () => {
        const testLogger = new Logger({
          level: LogLevel.ERROR,
          prefix: '[Custom]',
        });
        testLogger.debug('should not log');
        testLogger.info('should not log');
        testLogger.warn('should not log');
        expect(consoleSpy.debug).not.toHaveBeenCalled();
        expect(consoleSpy.info).not.toHaveBeenCalled();
        expect(consoleSpy.warn).not.toHaveBeenCalled();
      });
    });

    describe('configure', () => {
      it('should update config', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.configure({ level: LogLevel.ERROR });
        testLogger.debug('should not log');
        expect(consoleSpy.debug).not.toHaveBeenCalled();
      });

      it('should merge with existing config', () => {
        const testLogger = new Logger({ prefix: '[Test]', level: LogLevel.DEBUG });
        testLogger.configure({ level: LogLevel.INFO });
        // Prefix should still be [Test]
        testLogger.info('test');
        expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[Test]'));
      });
    });

    describe('setLevel', () => {
      it('should change log level', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.setLevel(LogLevel.WARN);
        testLogger.debug('should not log');
        testLogger.info('should not log');
        expect(consoleSpy.debug).not.toHaveBeenCalled();
        expect(consoleSpy.info).not.toHaveBeenCalled();
      });
    });

    describe('debug', () => {
      it('should log debug message', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.debug('debug message');
        expect(consoleSpy.debug).toHaveBeenCalledWith(expect.stringContaining('[DEBUG]'));
      });

      it('should log debug message with data', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const data = { key: 'value' };
        testLogger.debug('debug message', data);
        expect(consoleSpy.debug).toHaveBeenCalledWith(expect.stringContaining('[DEBUG]'), data);
      });

      it('should log debug message with context', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.debug('debug message', undefined, 'TestContext');
        expect(consoleSpy.debug).toHaveBeenCalledWith(expect.stringContaining('[TestContext]'));
      });

      it('should not log when level is higher than DEBUG', () => {
        const testLogger = new Logger({ level: LogLevel.INFO });
        testLogger.debug('should not appear');
        expect(consoleSpy.debug).not.toHaveBeenCalled();
      });
    });

    describe('info', () => {
      it('should log info message', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.info('info message');
        expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[INFO]'));
      });

      it('should log info message with data', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const data = { count: 42 };
        testLogger.info('info message', data);
        expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[INFO]'), data);
      });

      it('should not log when level is higher than INFO', () => {
        const testLogger = new Logger({ level: LogLevel.WARN });
        testLogger.info('should not appear');
        expect(consoleSpy.info).not.toHaveBeenCalled();
      });
    });

    describe('warn', () => {
      it('should log warning message', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.warn('warning message');
        expect(consoleSpy.warn).toHaveBeenCalledWith(expect.stringContaining('[WARN]'));
      });

      it('should log warning message with data', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const data = { warning: 'details' };
        testLogger.warn('warning message', data);
        expect(consoleSpy.warn).toHaveBeenCalledWith(expect.stringContaining('[WARN]'), data);
      });

      it('should not log when level is higher than WARN', () => {
        const testLogger = new Logger({ level: LogLevel.ERROR });
        testLogger.warn('should not appear');
        expect(consoleSpy.warn).not.toHaveBeenCalled();
      });
    });

    describe('error', () => {
      it('should log error message', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.error('error message');
        expect(consoleSpy.error).toHaveBeenCalledWith(expect.stringContaining('[ERROR]'));
      });

      it('should log error with Error object', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const error = new Error('Test error');
        testLogger.error('error occurred', error);
        expect(consoleSpy.error).toHaveBeenCalledWith(
          expect.stringContaining('[ERROR]'),
          expect.objectContaining({
            message: 'Test error',
            name: 'Error',
            stack: expect.any(String),
          })
        );
      });

      it('should log error with non-Error object', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const errorData = { code: 500, reason: 'Server error' };
        testLogger.error('error occurred', errorData);
        expect(consoleSpy.error).toHaveBeenCalledWith(
          expect.stringContaining('[ERROR]'),
          errorData
        );
      });

      it('should not log when level is NONE', () => {
        const testLogger = new Logger({ level: LogLevel.NONE });
        testLogger.error('should not appear');
        expect(consoleSpy.error).not.toHaveBeenCalled();
      });
    });

    describe('createContext', () => {
      it('should create contextual logger', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const contextLogger = testLogger.createContext('MyModule');

        contextLogger.debug('debug');
        expect(consoleSpy.debug).toHaveBeenCalledWith(expect.stringContaining('[MyModule]'));

        contextLogger.info('info');
        expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[MyModule]'));

        contextLogger.warn('warn');
        expect(consoleSpy.warn).toHaveBeenCalledWith(expect.stringContaining('[MyModule]'));

        contextLogger.error('error');
        expect(consoleSpy.error).toHaveBeenCalledWith(expect.stringContaining('[MyModule]'));
      });

      it('should pass data to contextual logger methods', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        const contextLogger = testLogger.createContext('DataModule');
        const data = { test: true };

        contextLogger.debug('message', data);
        expect(consoleSpy.debug).toHaveBeenCalledWith(expect.any(String), data);
      });
    });

    describe('message formatting', () => {
      it('should include timestamp in ISO format', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.info('test');
        const call = consoleSpy.info.mock.calls[0][0];
        // ISO date format: 2024-01-30T12:00:00.000Z
        expect(call).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      });

      it('should include prefix', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG, prefix: '[TestApp]' });
        testLogger.info('test');
        expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[TestApp]'));
      });

      it('should include log level', () => {
        const testLogger = new Logger({ level: LogLevel.DEBUG });
        testLogger.warn('test');
        expect(consoleSpy.warn).toHaveBeenCalledWith(expect.stringContaining('[WARN]'));
      });
    });
  });

  describe('Singleton instances', () => {
    it('logger should be defined', () => {
      expect(logger).toBeDefined();
    });

    it('dbLogger should log with DB context', () => {
      dbLogger.info('database operation');
      expect(consoleSpy.info).toHaveBeenCalledWith(expect.stringContaining('[DB]'));
    });

    it('apiLogger should log with API context', () => {
      apiLogger.warn('api warning');
      expect(consoleSpy.warn).toHaveBeenCalledWith(expect.stringContaining('[API]'));
    });
  });
});
