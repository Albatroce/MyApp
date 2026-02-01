/**
 * Professional Logging System
 *
 * Provides structured logging with levels and automatic production disabling
 *
 * Usage:
 *   import { logger } from '@/utils/logger';
 *   logger.debug('Debug message', { data });
 *   logger.info('Info message');
 *   logger.warn('Warning message');
 *   logger.error('Error message', error);
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

interface LoggerConfig {
  level: LogLevel;
  enableInProduction: boolean;
  prefix?: string;
}

class Logger {
  private config: LoggerConfig;
  private isProduction: boolean;

  constructor(config?: Partial<LoggerConfig>) {
    this.isProduction = !__DEV__;
    this.config = {
      level: this.isProduction ? LogLevel.WARN : LogLevel.DEBUG,
      enableInProduction: false,
      prefix: '[MyApp]',
      ...config,
    };
  }

  /**
   * Configure logger settings
   */
  configure(config: Partial<LoggerConfig>) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set minimum log level
   */
  setLevel(level: LogLevel) {
    this.config.level = level;
  }

  /**
   * Check if a log level should be output
   */
  private shouldLog(level: LogLevel): boolean {
    if (this.isProduction && !this.config.enableInProduction) {
      // In production, only log WARN and ERROR unless explicitly enabled
      return level >= LogLevel.WARN;
    }
    return level >= this.config.level;
  }

  /**
   * Format log message with timestamp and context
   */
  private formatMessage(level: string, message: string, context?: string): string {
    const timestamp = new Date().toISOString();
    const prefix = this.config.prefix || '';
    const contextStr = context ? ` [${context}]` : '';
    return `${timestamp} ${prefix}${contextStr} [${level}] ${message}`;
  }

  /**
   * Debug level logging - Development only
   */
  debug(message: string, data?: any, context?: string) {
    if (!this.shouldLog(LogLevel.DEBUG)) return;

    const formatted = this.formatMessage('DEBUG', message, context);
    const logFn = console.debug ?? console.log;
    if (data !== undefined) {
      logFn(formatted, data);
    } else {
      logFn(formatted);
    }
  }

  /**
   * Info level logging
   */
  info(message: string, data?: any, context?: string) {
    if (!this.shouldLog(LogLevel.INFO)) return;

    const formatted = this.formatMessage('INFO', message, context);
    const logFn = console.info ?? console.log;
    if (data !== undefined) {
      logFn(formatted, data);
    } else {
      logFn(formatted);
    }
  }

  /**
   * Warning level logging
   */
  warn(message: string, data?: any, context?: string) {
    if (!this.shouldLog(LogLevel.WARN)) return;

    const formatted = this.formatMessage('WARN', message, context);
    if (data !== undefined) {
      console.warn(formatted, data);
    } else {
      console.warn(formatted);
    }
  }

  /**
   * Error level logging
   */
  error(message: string, error?: any, context?: string) {
    if (!this.shouldLog(LogLevel.ERROR)) return;

    const formatted = this.formatMessage('ERROR', message, context);

    if (error !== undefined) {
      if (error instanceof Error) {
        console.error(formatted, {
          message: error.message,
          stack: error.stack,
          name: error.name,
        });
      } else {
        console.error(formatted, error);
      }
    } else {
      console.error(formatted);
    }

    // TODO: In production, send errors to monitoring service (Sentry, etc.)
    // if (this.isProduction) {
    //   this.sendToMonitoring(message, error);
    // }
  }

  /**
   * Create a child logger with a specific context
   */
  createContext(context: string) {
    return {
      debug: (message: string, data?: any) => this.debug(message, data, context),
      info: (message: string, data?: any) => this.info(message, data, context),
      warn: (message: string, data?: any) => this.warn(message, data, context),
      error: (message: string, error?: any) => this.error(message, error, context),
    };
  }
}

// Export singleton instance
export const logger = new Logger();

// Export contextual loggers for common modules
export const dbLogger = logger.createContext('DB');
export const apiLogger = logger.createContext('API');
export const authLogger = logger.createContext('AUTH');
export const uiLogger = logger.createContext('UI');

// Export for testing or custom configurations
export { Logger };
