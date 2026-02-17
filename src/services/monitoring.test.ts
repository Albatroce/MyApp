/**
 * Tests for MonitoringService
 *
 * Tests the monitoring singleton's initialization, enable/disable behavior,
 * user context, breadcrumbs, exception/message capture, transactions,
 * tags, context, and analytics tracking methods.
 */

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

import { monitoring } from '../services/monitoring';

// Capture the mock logger methods that were created during module load
// These are the exact same objects that monitoringLogger references inside monitoring.ts
const mockedLoggerModule = require('../utils/logger');
const mockLoggerMethods = mockedLoggerModule.logger.createContext.mock.results[0].value;

describe('MonitoringService', () => {
  beforeEach(() => {
    // Reset singleton state between tests
    (monitoring as any).isInitialized = false;
    (monitoring as any).isEnabled = true;

    // Clear all mock call history
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------
  // 1. init sets initialized state (calling init twice doesn't throw)
  // ---------------------------------------------------------------
  describe('init', () => {
    it('should set initialized state and calling init twice does not throw', async () => {
      expect((monitoring as any).isInitialized).toBe(false);

      await monitoring.init();
      expect((monitoring as any).isInitialized).toBe(true);
      expect(mockLoggerMethods.info).toHaveBeenCalledWith('Monitoring service initialized');

      // Calling init a second time should not throw and should not re-log
      mockLoggerMethods.info.mockClear();
      await monitoring.init();
      expect((monitoring as any).isInitialized).toBe(true);
      expect(mockLoggerMethods.info).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 2. setEnabled(false) disables monitoring
  // ---------------------------------------------------------------
  describe('setEnabled', () => {
    it('should disable monitoring when called with false', () => {
      monitoring.setEnabled(false);
      expect((monitoring as any).isEnabled).toBe(false);
      expect(mockLoggerMethods.info).toHaveBeenCalledWith('Monitoring enabled state changed', {
        enabled: false,
      });
    });

    // ---------------------------------------------------------------
    // 3. setEnabled(true) re-enables monitoring
    // ---------------------------------------------------------------
    it('should re-enable monitoring when called with true', () => {
      monitoring.setEnabled(false);
      mockLoggerMethods.info.mockClear();

      monitoring.setEnabled(true);
      expect((monitoring as any).isEnabled).toBe(true);
      expect(mockLoggerMethods.info).toHaveBeenCalledWith('Monitoring enabled state changed', {
        enabled: true,
      });
    });
  });

  // ---------------------------------------------------------------
  // 4. setUser with user context (no-op when disabled)
  // ---------------------------------------------------------------
  describe('setUser', () => {
    it('should set user context when enabled', () => {
      const user = { id: 'user-1', email: 'test@example.com', username: 'tester' };
      monitoring.setUser(user);

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('User context set', {
        userId: 'user-1',
      });
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.setUser({ id: 'user-2' });
      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });

    // ---------------------------------------------------------------
    // 5. setUser with null clears user
    // ---------------------------------------------------------------
    it('should clear user context when called with null', () => {
      monitoring.setUser(null);

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('User context set', {
        userId: undefined,
      });
    });
  });

  // ---------------------------------------------------------------
  // 6. addBreadcrumb records breadcrumb when enabled
  // 7. addBreadcrumb is no-op when disabled
  // ---------------------------------------------------------------
  describe('addBreadcrumb', () => {
    it('should record breadcrumb when enabled', () => {
      const breadcrumb = {
        category: 'test',
        message: 'Test breadcrumb',
        data: { key: 'value' },
        level: 'info' as const,
      };

      monitoring.addBreadcrumb(breadcrumb);

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Breadcrumb', breadcrumb);
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.addBreadcrumb({ category: 'test', message: 'Ignored' });

      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 8. captureException logs error with context
  // 9. captureException is no-op when disabled
  // ---------------------------------------------------------------
  describe('captureException', () => {
    it('should log error with context when enabled', () => {
      const error = new Error('Something went wrong');
      const context = { screen: 'HomeScreen', action: 'load' };

      monitoring.captureException(error, context);

      expect(mockLoggerMethods.error).toHaveBeenCalledWith('Exception captured', {
        message: 'Something went wrong',
        stack: error.stack,
        screen: 'HomeScreen',
        action: 'load',
      });
    });

    it('should log error without extra context', () => {
      const error = new Error('Plain error');

      monitoring.captureException(error);

      expect(mockLoggerMethods.error).toHaveBeenCalledWith('Exception captured', {
        message: 'Plain error',
        stack: error.stack,
      });
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.captureException(new Error('Ignored error'));

      expect(mockLoggerMethods.error).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 10. captureMessage with 'info' level
  // 11. captureMessage with 'warning' level
  // 12. captureMessage with 'error' level
  // 13. captureMessage is no-op when disabled
  // ---------------------------------------------------------------
  describe('captureMessage', () => {
    it('should log with info level by default', () => {
      monitoring.captureMessage('Info message');

      expect(mockLoggerMethods.info).toHaveBeenCalledWith('Info message');
      expect(mockLoggerMethods.warn).not.toHaveBeenCalled();
      expect(mockLoggerMethods.error).not.toHaveBeenCalled();
    });

    it('should log with info level when explicitly specified', () => {
      monitoring.captureMessage('Explicit info', 'info');

      expect(mockLoggerMethods.info).toHaveBeenCalledWith('Explicit info');
    });

    it('should log with warning level', () => {
      monitoring.captureMessage('Warning message', 'warning');

      expect(mockLoggerMethods.warn).toHaveBeenCalledWith('Warning message');
      expect(mockLoggerMethods.info).not.toHaveBeenCalled();
      expect(mockLoggerMethods.error).not.toHaveBeenCalled();
    });

    it('should log with error level', () => {
      monitoring.captureMessage('Error message', 'error');

      expect(mockLoggerMethods.error).toHaveBeenCalledWith('Error message');
      expect(mockLoggerMethods.info).not.toHaveBeenCalled();
      expect(mockLoggerMethods.warn).not.toHaveBeenCalled();
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.captureMessage('Ignored message', 'error');

      expect(mockLoggerMethods.info).not.toHaveBeenCalled();
      expect(mockLoggerMethods.warn).not.toHaveBeenCalled();
      expect(mockLoggerMethods.error).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 14. startTransaction returns transaction with name and startTime
  // 15. startTransaction finish() completes without error
  // ---------------------------------------------------------------
  describe('startTransaction', () => {
    it('should return a transaction with name and startTime', () => {
      const now = 1700000000000;
      jest.spyOn(Date, 'now').mockReturnValue(now);

      const transaction = monitoring.startTransaction('load-deck', 'navigation');

      expect(transaction.name).toBe('load-deck');
      expect(transaction.startTime).toBe(now);
      expect(typeof transaction.finish).toBe('function');

      jest.restoreAllMocks();
    });

    it('should use default operation when not specified', () => {
      const transaction = monitoring.startTransaction('default-op');

      expect(transaction.name).toBe('default-op');
      expect(typeof transaction.startTime).toBe('number');
    });

    it('should complete finish() without error and log duration', () => {
      const startTime = 1700000000000;
      const endTime = 1700000000500;

      jest.spyOn(Date, 'now').mockReturnValueOnce(startTime).mockReturnValueOnce(endTime);

      const transaction = monitoring.startTransaction('timed-task', 'task');

      expect(() => transaction.finish()).not.toThrow();

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Transaction completed', {
        name: 'timed-task',
        duration: '500ms',
      });

      jest.restoreAllMocks();
    });
  });

  // ---------------------------------------------------------------
  // 16. setTag records tag when enabled
  // 17. setTag is no-op when disabled
  // ---------------------------------------------------------------
  describe('setTag', () => {
    it('should record tag when enabled', () => {
      monitoring.setTag('version', '1.2.3');

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Tag set', {
        key: 'version',
        value: '1.2.3',
      });
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.setTag('version', '1.2.3');

      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 18. setContext records context when enabled
  // 19. setContext is no-op when disabled
  // ---------------------------------------------------------------
  describe('setContext', () => {
    it('should record context when enabled', () => {
      const contextData = { deckCount: 5, cardCount: 100 };
      monitoring.setContext('appState', contextData);

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Context set', {
        name: 'appState',
        context: contextData,
      });
    });

    it('should be a no-op when disabled', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.setContext('appState', { deckCount: 5 });

      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 20. trackScreen adds navigation breadcrumb
  // ---------------------------------------------------------------
  describe('trackScreen', () => {
    it('should add a navigation breadcrumb with the screen name', () => {
      monitoring.trackScreen('HomeScreen');

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Breadcrumb', {
        category: 'navigation',
        message: 'Viewed HomeScreen',
        level: 'info',
      });
    });

    it('should be a no-op when disabled (via addBreadcrumb guard)', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.trackScreen('SettingsScreen');

      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------
  // 21. trackAction adds user.action breadcrumb
  // ---------------------------------------------------------------
  describe('trackAction', () => {
    it('should add a user.action breadcrumb with action and data', () => {
      const actionData = { deckId: 'deck-1' };
      monitoring.trackAction('create_card', actionData);

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Breadcrumb', {
        category: 'user.action',
        message: 'create_card',
        data: actionData,
        level: 'info',
      });
    });

    it('should add a user.action breadcrumb without data', () => {
      monitoring.trackAction('open_settings');

      expect(mockLoggerMethods.debug).toHaveBeenCalledWith('Breadcrumb', {
        category: 'user.action',
        message: 'open_settings',
        data: undefined,
        level: 'info',
      });
    });

    it('should be a no-op when disabled (via addBreadcrumb guard)', () => {
      monitoring.setEnabled(false);
      jest.clearAllMocks();

      monitoring.trackAction('ignored_action', { data: true });

      expect(mockLoggerMethods.debug).not.toHaveBeenCalled();
    });
  });
});
