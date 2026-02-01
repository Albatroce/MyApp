module.exports = {
  preset: 'react-native',

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/jest-setup.js'],

  // Transform configuration
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },

  // Module name mapper for path aliases
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  // Test match patterns
  testMatch: [
    '**/__tests__/**/*.(test|spec).(js|jsx|ts|tsx)',
    '**/*.test.(js|jsx|ts|tsx)',
    // Note: *.spec.* files in /tests/ are Playwright tests, handled separately
  ],

  // Ignore Playwright tests (in tests/ folder) and Detox E2E tests (in e2e/ folder)
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/tests/',  // Playwright e2e tests
    '<rootDir>/e2e/',    // Detox e2e tests
  ],

  // Coverage configuration
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.spec.{ts,tsx}',
    '!src/**/index.{ts,tsx}',
    '!src/types/**',
  ],

  // Coverage threshold - enforced on every test run with --coverage
  // Note: Global threshold accounts for React Native UI components which are
  // difficult to fully test with react-test-renderer.
  // Critical business logic (learningService, scheduler) maintains higher thresholds.
  coverageThreshold: {
    global: {
      statements: 55,
      branches: 45,
      functions: 40,
      lines: 55,
    },
    // Critical files require higher coverage
    './src/services/learningService.ts': {
      statements: 80,
      branches: 75,
      functions: 80,
      lines: 80,
    },
    './src/utils/scheduler.ts': {
      statements: 90,
      branches: 85,
      functions: 90,
      lines: 90,
    },
  },

  // Coverage reporters
  coverageReporters: [
    'text',           // Console output
    'text-summary',   // Summary in console
    'lcov',          // For CI/CD tools
    'html',          // HTML report in coverage/
    'json-summary',  // For badges
  ],

  // Coverage directory
  coverageDirectory: 'coverage',

  // Test environment
  testEnvironment: 'node',

  // Transform ignore patterns
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*)/)',
  ],

  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],

  // Clear mocks between tests
  clearMocks: true,

  // Restore mocks between tests
  restoreMocks: true,

  // Verbose output
  verbose: true,

  // Max workers (performance)
  maxWorkers: '50%',

  // Test timeout
  testTimeout: 10000,

  // Globals
  globals: {
    __DEV__: true,
  },
};
