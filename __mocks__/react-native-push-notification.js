// Mock for react-native-push-notification in Jest
const PushNotification = {
  configure: jest.fn(),
  localNotification: jest.fn(),
  localNotificationSchedule: jest.fn(),
  cancelLocalNotification: jest.fn(),
  cancelAllLocalNotifications: jest.fn(),
  createChannel: jest.fn((channel, callback) => callback(true)),
  checkPermissions: jest.fn((callback) => callback({ alert: true, badge: true, sound: true })),
  requestPermissions: jest.fn(() => Promise.resolve({ alert: true, badge: true, sound: true })),
  getScheduledLocalNotifications: jest.fn((callback) => callback([])),
  removeAllDeliveredNotifications: jest.fn(),
  getDeliveredNotifications: jest.fn((callback) => callback([])),
  popInitialNotification: jest.fn((callback) => callback(null)),
  abandonPermissions: jest.fn(),
  setApplicationIconBadgeNumber: jest.fn(),
};

module.exports = PushNotification;
module.exports.default = PushNotification;
module.exports.Importance = {
  DEFAULT: 3,
  HIGH: 4,
  LOW: 2,
  MIN: 1,
  NONE: 0,
};
