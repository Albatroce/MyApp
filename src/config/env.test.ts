/**
 * Tests for Environment Configuration
 */

// Mock react-native-config before importing ENV
jest.mock('react-native-config', () => ({
  APP_ENV: 'test',
  API_BASE_URL: 'https://test.api.example.com',
}));

describe('ENV Configuration', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('should export ENV with configured values', () => {
    const { ENV } = require('./env');

    expect(ENV).toBeDefined();
    expect(ENV.appEnv).toBe('test');
    expect(ENV.apiBaseUrl).toBe('https://test.api.example.com');
  });

  it('should export default ENV', () => {
    const ENV = require('./env').default;

    expect(ENV).toBeDefined();
    expect(ENV.appEnv).toBeDefined();
  });
});

describe('ENV Configuration with defaults', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.doMock('react-native-config', () => ({}));
  });

  it('should use default values when config is empty', () => {
    const { ENV } = require('./env');

    expect(ENV.appEnv).toBe('development');
    expect(ENV.apiBaseUrl).toBe('https://dev.api.example.com');
  });
});
