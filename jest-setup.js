/**
 * Jest Setup File
 *
 * This file is executed before each test file.
 * It sets up mocks for React Native modules that aren't available in the test environment.
 */

// Suppress console warnings in tests (optional)
// console.warn = jest.fn();
// console.error = jest.fn();

// Mock react-native-gesture-handler (virtual - not installed)
jest.mock(
  'react-native-gesture-handler',
  () => ({
    gestureHandlerRootHOC: component => component,
    GestureHandlerRootView: ({ children }) => children,
    Swipeable: ({ children }) => children,
    DrawerLayout: ({ children }) => children,
    State: {},
    PanGestureHandler: ({ children }) => children,
    TapGestureHandler: ({ children }) => children,
    FlingGestureHandler: ({ children }) => children,
    ForceTouchGestureHandler: ({ children }) => children,
    LongPressGestureHandler: ({ children }) => children,
    ScrollView: ({ children }) => children,
    NativeViewGestureHandler: ({ children }) => children,
    RectButton: ({ children }) => children,
    BorderlessButton: ({ children }) => children,
    BaseButton: ({ children }) => children,
    TouchableHighlight: ({ children }) => children,
    TouchableOpacity: ({ children }) => children,
    TouchableWithoutFeedback: ({ children }) => children,
    Directions: {},
  }),
  { virtual: true }
);

// Mock @react-navigation/native
jest.mock('@react-navigation/native', () => {
  return {
    NavigationContainer: ({ children }) => children,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      dispatch: jest.fn(),
      reset: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => jest.fn()),
      removeListener: jest.fn(),
      isFocused: jest.fn(() => true),
      canGoBack: jest.fn(() => true),
    }),
    useRoute: () => ({
      params: {},
      key: 'test-route-key',
      name: 'TestScreen',
    }),
    useNavigationState: () => ({
      routes: [],
      index: 0,
    }),
    useFocusEffect: jest.fn(callback => callback()),
    useIsFocused: () => true,
    CommonActions: {
      navigate: jest.fn(),
      reset: jest.fn(),
      goBack: jest.fn(),
    },
  };
});

// Mock @react-navigation/native-stack
jest.mock('@react-navigation/native-stack', () => {
  const React = require('react');
  return {
    createNativeStackNavigator: () => ({
      Navigator: ({ children }) => {
        return React.Children.toArray(children)[0] || null;
      },
      Screen: ({ component: Component, ...props }) => {
        return Component ? React.createElement(Component, props) : null;
      },
    }),
  };
});

// Mock @react-navigation/stack (virtual - not installed)
jest.mock(
  '@react-navigation/stack',
  () => {
    const React = require('react');
    return {
      createStackNavigator: () => ({
        Navigator: ({ children }) => children,
        Screen: ({ component: Component, ...props }) => {
          return Component ? React.createElement(Component, props) : null;
        },
      }),
      TransitionPresets: {
        SlideFromRightIOS: {},
        ModalSlideFromBottomIOS: {},
        ModalPresentationIOS: {},
        FadeFromBottomAndroid: {},
        RevealFromBottomAndroid: {},
        ScaleFromCenterAndroid: {},
        DefaultTransition: {},
        ModalTransition: {},
      },
    };
  },
  { virtual: true }
);

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  return {
    SafeAreaView: ({ children, style }) =>
      React.createElement('View', { style, testID: 'safe-area-view' }, children),
    SafeAreaProvider: ({ children }) => children,
    useSafeAreaInsets: () => ({
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    }),
    useSafeAreaFrame: () => ({
      x: 0,
      y: 0,
      width: 390,
      height: 844,
    }),
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    },
  };
});

// Mock react-native-screens
jest.mock('react-native-screens', () => ({
  enableScreens: jest.fn(),
  screensEnabled: jest.fn(() => true),
  Screen: ({ children }) => children,
  ScreenContainer: ({ children }) => children,
  NativeScreen: ({ children }) => children,
  NativeScreenContainer: ({ children }) => children,
  ScreenStack: ({ children }) => children,
  ScreenStackHeaderConfig: () => null,
  ScreenStackHeaderSubview: ({ children }) => children,
  SearchBar: () => null,
  FullWindowOverlay: ({ children }) => children,
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: jest.fn().mockResolvedValue(null),
    getItem: jest.fn().mockResolvedValue(null),
    removeItem: jest.fn().mockResolvedValue(null),
    multiSet: jest.fn().mockResolvedValue(null),
    multiGet: jest.fn().mockResolvedValue([]),
    multiRemove: jest.fn().mockResolvedValue(null),
    getAllKeys: jest.fn().mockResolvedValue([]),
    clear: jest.fn().mockResolvedValue(null),
    mergeItem: jest.fn().mockResolvedValue(null),
  },
}));

// Mock @react-native-picker/picker (virtual - may not be installed)
jest.mock(
  '@react-native-picker/picker',
  () => {
    const React = require('react');
    const MockPicker = ({ children, selectedValue, onValueChange, style, testID }) => {
      return React.createElement(
        'View',
        { style, testID: testID || 'picker' },
        children
      );
    };
    MockPicker.Item = ({ label, value }) => {
      return React.createElement('View', { testID: `picker-item-${value}` }, label);
    };
    return { Picker: MockPicker };
  },
  { virtual: true }
);

// Mock react-native-config (virtual - may not be installed properly)
jest.mock(
  'react-native-config',
  () => ({
    API_BASE_URL: 'https://test-api.example.com',
    APP_ENV: 'test',
    LOG_LEVEL: 'debug',
  }),
  { virtual: true }
);

// Mock react-native-fs (virtual - not installed)
jest.mock(
  'react-native-fs',
  () => ({
    DocumentDirectoryPath: '/mock/documents',
    CachesDirectoryPath: '/mock/caches',
    writeFile: jest.fn().mockResolvedValue(undefined),
    readFile: jest.fn().mockResolvedValue(''),
    exists: jest.fn().mockResolvedValue(true),
    mkdir: jest.fn().mockResolvedValue(undefined),
    unlink: jest.fn().mockResolvedValue(undefined),
    readDir: jest.fn().mockResolvedValue([]),
  }),
  { virtual: true }
);

// Mock react-native-share (virtual - not installed)
jest.mock(
  'react-native-share',
  () => ({
    default: {
      open: jest.fn().mockResolvedValue({ success: true }),
      shareSingle: jest.fn().mockResolvedValue({ success: true }),
    },
  }),
  { virtual: true }
);

// Mock react-native-document-picker (virtual - not installed)
jest.mock(
  'react-native-document-picker',
  () => ({
    pick: jest.fn().mockResolvedValue([{ uri: 'file://test.csv', name: 'test.csv' }]),
    pickSingle: jest.fn().mockResolvedValue({ uri: 'file://test.csv', name: 'test.csv' }),
    types: {
      allFiles: '*/*',
      images: 'image/*',
      plainText: 'text/plain',
      csv: 'text/csv',
    },
  }),
  { virtual: true }
);

// Mock react-i18next - returns French translations so tests see the same strings as before
jest.mock('react-i18next', () => {
  const fr = require('./src/i18n/fr.json');

  // Resolve a dotted key like 'common.error' from the nested JSON
  const resolve = (key) => {
    const parts = key.split('.');
    let val = fr;
    for (const p of parts) {
      if (val == null || typeof val !== 'object') return key;
      val = val[p];
    }
    return val;
  };

  const t = (key, opts) => {
    // Handle plural keys
    let resolved = resolve(key);
    if (opts && typeof opts.count === 'number' && opts.count >= 2) {
      const plural = resolve(key + '_plural');
      if (typeof plural === 'string') {
        resolved = plural;
      }
    }
    if (typeof resolved !== 'string') return key;
    // Interpolate {{var}} placeholders
    if (opts) {
      return resolved.replace(/\{\{(\w+)\}\}/g, (_, k) =>
        opts[k] !== undefined ? String(opts[k]) : `{{${k}}}`
      );
    }
    return resolved;
  };

  return {
    useTranslation: () => ({
      t,
      i18n: {
        language: 'fr',
        changeLanguage: jest.fn().mockResolvedValue(undefined),
        exists: jest.fn(() => true),
      },
    }),
    initReactI18next: { type: '3rdParty', init: jest.fn() },
    Trans: ({ children }) => children,
    I18nextProvider: ({ children }) => children,
  };
});

// Global test utilities
global.setImmediate = global.setImmediate || ((fn, ...args) => setTimeout(fn, 0, ...args));

// Mock timers for tests that need them
// jest.useFakeTimers();

// Cleanup after each test
afterEach(() => {
  jest.clearAllMocks();
});
