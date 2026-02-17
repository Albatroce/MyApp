import notificationService from './notificationService';
import PushNotification from 'react-native-push-notification';
import { NotificationSettings } from '../types/Learning';

// Reset mocks and service state before each test
beforeEach(() => {
  jest.clearAllMocks();
  // Reset the singleton's internal configured state
  (notificationService as any).isConfigured = false;
});

describe('NotificationService', () => {
  describe('configure', () => {
    it('should configure PushNotification on first call', () => {
      // Reset the internal state by creating a fresh reference
      // The singleton is already imported, so we test its configure method
      notificationService.configure();
      expect(PushNotification.configure).toHaveBeenCalledTimes(1);
    });

    it('should not throw when called multiple times', () => {
      notificationService.configure();
      notificationService.configure();
      // Should only configure once (idempotent)
      expect(PushNotification.configure).toHaveBeenCalledTimes(1);
    });
  });

  describe('scheduleCardsToReviewNotification', () => {
    it('should send notification when due cards exceed threshold', () => {
      notificationService.scheduleCardsToReviewNotification(15, 10);

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('Cartes'),
          message: expect.stringContaining('15 cartes'),
        })
      );
    });

    it('should cancel notification when due cards are below threshold', () => {
      notificationService.scheduleCardsToReviewNotification(5, 10);

      expect(PushNotification.localNotification).not.toHaveBeenCalled();
      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('1');
    });

    it('should handle singular card count in message', () => {
      notificationService.scheduleCardsToReviewNotification(1, 1);

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('1 carte '),
        })
      );
    });
  });

  describe('scheduleInactivityReminder', () => {
    it('should schedule a future notification', () => {
      const beforeTime = Date.now();
      notificationService.scheduleInactivityReminder(36);

      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('2');
      expect(PushNotification.localNotificationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '2',
          title: expect.stringContaining('Rappel'),
          message: expect.stringContaining('36h'),
          date: expect.any(Date),
        })
      );

      // Verify the scheduled date is approximately 36 hours in the future
      const scheduledDate = (PushNotification.localNotificationSchedule as jest.Mock).mock
        .calls[0][0].date;
      const expectedTime = beforeTime + 36 * 60 * 60 * 1000;
      expect(scheduledDate.getTime()).toBeGreaterThanOrEqual(expectedTime - 1000);
      expect(scheduledDate.getTime()).toBeLessThanOrEqual(expectedTime + 1000);
    });
  });

  describe('scheduleWeeklySummary', () => {
    it('should schedule a weekly notification with default message', () => {
      notificationService.scheduleWeeklySummary(6); // Saturday

      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('3');
      expect(PushNotification.localNotificationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '3',
          title: expect.stringContaining('Résumé'),
          message: expect.stringContaining('progression'),
          repeatType: 'week',
        })
      );
    });

    it('should include stats in notification message when provided', () => {
      notificationService.scheduleWeeklySummary(6, {
        cardsReviewed: 42,
        streak: 7,
        goalProgress: 85.5,
      });

      expect(PushNotification.localNotificationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('42 cartes'),
        })
      );
    });

    it('should schedule notification at 6 PM', () => {
      notificationService.scheduleWeeklySummary(0); // Sunday

      const scheduledDate = (PushNotification.localNotificationSchedule as jest.Mock).mock
        .calls[0][0].date;
      expect(scheduledDate.getHours()).toBe(18);
      expect(scheduledDate.getMinutes()).toBe(0);
    });
  });

  describe('resetInactivityTimer', () => {
    it('should cancel and reschedule inactivity reminder', () => {
      notificationService.resetInactivityTimer(24);

      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('2');
      expect(PushNotification.localNotificationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '2',
          message: expect.stringContaining('24h'),
        })
      );
    });
  });

  describe('updateNotifications', () => {
    const baseSettings: NotificationSettings = {
      cardsToReview: { enabled: true, threshold: 10 },
      noTestFor36h: { enabled: true, interval: 36 },
      weeklySummary: { enabled: true, dayOfWeek: 6 },
    };

    it('should schedule all notifications when all are enabled', () => {
      notificationService.updateNotifications(baseSettings, 15);

      // Cards to review
      expect(PushNotification.localNotification).toHaveBeenCalled();
      // Inactivity
      expect(PushNotification.localNotificationSchedule).toHaveBeenCalled();
    });

    it('should cancel cards notification when disabled', () => {
      const settings: NotificationSettings = {
        ...baseSettings,
        cardsToReview: { enabled: false },
      };

      notificationService.updateNotifications(settings, 15);
      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('1');
    });

    it('should cancel inactivity notification when disabled', () => {
      const settings: NotificationSettings = {
        ...baseSettings,
        noTestFor36h: { enabled: false },
      };

      notificationService.updateNotifications(settings, 15);
      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('2');
    });

    it('should cancel weekly summary when disabled', () => {
      const settings: NotificationSettings = {
        ...baseSettings,
        weeklySummary: { enabled: false },
      };

      notificationService.updateNotifications(settings, 15);
      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith('3');
    });

    it('should not trigger cards notification when below threshold', () => {
      notificationService.updateNotifications(baseSettings, 5);
      expect(PushNotification.localNotification).not.toHaveBeenCalled();
    });
  });

  describe('cancelAllNotifications', () => {
    it('should cancel all local notifications', () => {
      notificationService.cancelAllNotifications();
      expect(PushNotification.cancelAllLocalNotifications).toHaveBeenCalled();
    });
  });

  describe('getScheduledNotifications', () => {
    it('should return scheduled notifications', async () => {
      const result = await notificationService.getScheduledNotifications();
      expect(PushNotification.getScheduledLocalNotifications).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('sendTestNotification', () => {
    it('should send a test notification', () => {
      notificationService.sendTestNotification();
      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('Test'),
        })
      );
    });
  });
});
