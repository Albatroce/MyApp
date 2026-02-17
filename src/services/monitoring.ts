/**
 * Monitoring Service
 *
 * Provides error tracking and performance monitoring abstraction.
 * Currently uses console logging, but can be easily integrated with
 * external services like Sentry, Crashlytics, or New Relic.
 *
 * To integrate with Sentry:
 * 1. npm install @sentry/react-native
 * 2. Follow Sentry React Native setup guide
 * 3. Uncomment the Sentry-specific code below
 *
 * To integrate with Crashlytics:
 * 1. npm install @react-native-firebase/crashlytics
 * 2. Follow Firebase Crashlytics setup guide
 * 3. Uncomment the Crashlytics-specific code below
 */

import { logger } from '../utils/logger';

// Uncomment when integrating with Sentry:
// import * as Sentry from '@sentry/react-native';

// Uncomment when integrating with Crashlytics:
// import crashlytics from '@react-native-firebase/crashlytics';

const monitoringLogger = logger.createContext('Monitoring');

interface UserContext {
  id?: string;
  email?: string;
  username?: string;
}

interface BreadcrumbData {
  category: string;
  message: string;
  data?: Record<string, unknown>;
  level?: 'debug' | 'info' | 'warning' | 'error';
}

interface PerformanceTransaction {
  name: string;
  startTime: number;
  finish: () => void;
}

/**
 * Monitoring service for error tracking and performance monitoring
 */
class MonitoringService {
  private isInitialized = false;
  private isEnabled = true;

  /**
   * Initialize the monitoring service
   * Call this early in the app lifecycle (e.g., in App.tsx)
   */
  async init(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Sentry initialization (uncomment when ready):
      // Sentry.init({
      //   dsn: 'YOUR_SENTRY_DSN',
      //   environment: __DEV__ ? 'development' : 'production',
      //   enableAutoSessionTracking: true,
      //   tracesSampleRate: 0.2,
      // });

      // Crashlytics initialization (uncomment when ready):
      // await crashlytics().setCrashlyticsCollectionEnabled(!__DEV__);

      this.isInitialized = true;
      monitoringLogger.info('Monitoring service initialized');
    } catch (error) {
      monitoringLogger.error('Failed to initialize monitoring', error);
    }
  }

  /**
   * Enable or disable monitoring (useful for user privacy preferences)
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    monitoringLogger.info('Monitoring enabled state changed', { enabled });
  }

  /**
   * Set user context for error tracking
   */
  setUser(user: UserContext | null): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.setUser(user);

    // Crashlytics:
    // if (user?.id) crashlytics().setUserId(user.id);

    monitoringLogger.debug('User context set', { userId: user?.id });
  }

  /**
   * Add a breadcrumb (navigation/action trail for debugging)
   */
  addBreadcrumb(breadcrumb: BreadcrumbData): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.addBreadcrumb({
    //   category: breadcrumb.category,
    //   message: breadcrumb.message,
    //   data: breadcrumb.data,
    //   level: breadcrumb.level || 'info',
    // });

    monitoringLogger.debug('Breadcrumb', breadcrumb);
  }

  /**
   * Capture an exception/error
   */
  captureException(error: Error, context?: Record<string, unknown>): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.captureException(error, { extra: context });

    // Crashlytics:
    // crashlytics().recordError(error);

    monitoringLogger.error('Exception captured', {
      message: error.message,
      stack: error.stack,
      ...context,
    });
  }

  /**
   * Capture a message/event
   */
  captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info'): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.captureMessage(message, level);

    switch (level) {
      case 'error':
        monitoringLogger.error(message);
        break;
      case 'warning':
        monitoringLogger.warn(message);
        break;
      default:
        monitoringLogger.info(message);
    }
  }

  /**
   * Start a performance transaction
   */
  startTransaction(name: string, _operation: string = 'task'): PerformanceTransaction {
    const startTime = Date.now();

    // Sentry:
    // const transaction = Sentry.startTransaction({ name, op: operation });

    return {
      name,
      startTime,
      finish: () => {
        const duration = Date.now() - startTime;

        // Sentry:
        // transaction.finish();

        monitoringLogger.debug('Transaction completed', { name, duration: `${duration}ms` });
      },
    };
  }

  /**
   * Set a custom tag for all future events
   */
  setTag(key: string, value: string): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.setTag(key, value);

    // Crashlytics:
    // crashlytics().setAttribute(key, value);

    monitoringLogger.debug('Tag set', { key, value });
  }

  /**
   * Set custom context data
   */
  setContext(name: string, context: Record<string, unknown>): void {
    if (!this.isEnabled) return;

    // Sentry:
    // Sentry.setContext(name, context);

    monitoringLogger.debug('Context set', { name, context });
  }

  /**
   * Track a screen view (for analytics)
   */
  trackScreen(screenName: string): void {
    this.addBreadcrumb({
      category: 'navigation',
      message: `Viewed ${screenName}`,
      level: 'info',
    });
  }

  /**
   * Track a user action (for analytics)
   */
  trackAction(action: string, data?: Record<string, unknown>): void {
    this.addBreadcrumb({
      category: 'user.action',
      message: action,
      data,
      level: 'info',
    });
  }
}

// Export singleton instance
export const monitoring = new MonitoringService();

// Re-export for convenience
export type { UserContext, BreadcrumbData, PerformanceTransaction };
