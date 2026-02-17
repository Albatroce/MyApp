/**
 * E07-5: Push Notification Service
 * Handles scheduling and managing local push notifications for:
 * - Cards to review reminders (when threshold exceeded)
 * - Inactivity reminders (no test for X hours)
 * - Weekly summary notifications
 */

import { Platform } from 'react-native';
import PushNotification, { Importance } from 'react-native-push-notification';
import { NotificationSettings } from '../types/Learning';
import { logger } from '../utils/logger';

// Notification channel IDs (Android)
const CHANNEL_ID = 'myapp-learning';
const CHANNEL_NAME = 'Learning Reminders';

// Notification IDs for cancellation
const NOTIFICATION_IDS = {
  CARDS_TO_REVIEW: 1,
  INACTIVITY_REMINDER: 2,
  WEEKLY_SUMMARY: 3,
};

class NotificationService {
  private isConfigured = false;

  /**
   * Initialize the notification service
   * Must be called on app startup
   */
  configure(): void {
    if (this.isConfigured) {
      return;
    }

    try {
      PushNotification.configure({
        // Called when a notification is opened or received
        onNotification: function (notification) {
          logger.info('Notification received:', notification);
        },

        // Called when the user registers for remote notifications (iOS)
        onRegister: function (token) {
          logger.debug('Notification token:', token);
        },

        // Called when there's an error with registration
        onRegistrationError: function (err) {
          logger.error('Notification registration error:', err);
        },

        // iOS permissions
        permissions: {
          alert: true,
          badge: true,
          sound: true,
        },

        // Request permissions on iOS
        requestPermissions: Platform.OS === 'ios',

        // Pop initial notification for foreground notifications
        popInitialNotification: true,
      });

      // Create notification channel for Android
      if (Platform.OS === 'android') {
        PushNotification.createChannel(
          {
            channelId: CHANNEL_ID,
            channelName: CHANNEL_NAME,
            channelDescription: 'Notifications for learning reminders',
            playSound: true,
            soundName: 'default',
            importance: Importance.HIGH,
            vibrate: true,
          },
          created => logger.debug(`Notification channel created: ${created}`)
        );
      }

      this.isConfigured = true;
      logger.info('NotificationService configured successfully');
    } catch (error) {
      logger.error('Failed to configure NotificationService:', error);
    }
  }

  /**
   * Request notification permissions (iOS)
   */
  async requestPermissions(): Promise<boolean> {
    return new Promise(resolve => {
      if (Platform.OS === 'android') {
        resolve(true);
        return;
      }

      PushNotification.checkPermissions(permissions => {
        if (permissions.alert) {
          resolve(true);
        } else {
          PushNotification.requestPermissions().then(result => {
            resolve(!!result.alert);
          });
        }
      });
    });
  }

  /**
   * Schedule a notification for cards to review
   * @param dueCardCount Number of cards due for review
   * @param threshold Threshold that triggers the notification
   */
  scheduleCardsToReviewNotification(dueCardCount: number, threshold: number): void {
    if (dueCardCount < threshold) {
      this.cancelNotification(NOTIFICATION_IDS.CARDS_TO_REVIEW);
      return;
    }

    PushNotification.localNotification({
      id: String(NOTIFICATION_IDS.CARDS_TO_REVIEW),
      channelId: CHANNEL_ID,
      title: '📚 Cartes à réviser',
      message: `Vous avez ${dueCardCount} carte${
        dueCardCount > 1 ? 's' : ''
      } à réviser ! Ne laissez pas votre streak faiblir.`,
      playSound: true,
      soundName: 'default',
      importance: 'high',
      priority: 'high',
      vibrate: true,
      vibration: 300,
    });

    logger.info(`Cards to review notification sent: ${dueCardCount} cards`);
  }

  /**
   * Schedule an inactivity reminder notification
   * @param intervalHours Hours of inactivity before notification
   */
  scheduleInactivityReminder(intervalHours: number): void {
    // Cancel any existing inactivity reminder
    this.cancelNotification(NOTIFICATION_IDS.INACTIVITY_REMINDER);

    const fireDate = new Date(Date.now() + intervalHours * 60 * 60 * 1000);

    PushNotification.localNotificationSchedule({
      id: String(NOTIFICATION_IDS.INACTIVITY_REMINDER),
      channelId: CHANNEL_ID,
      title: '⏰ Rappel de révision',
      message: `Vous n'avez pas révisé depuis ${intervalHours}h. Une petite session pour maintenir votre streak ?`,
      date: fireDate,
      allowWhileIdle: true,
      playSound: true,
      soundName: 'default',
      importance: 'high',
      priority: 'high',
      vibrate: true,
      vibration: 300,
    });

    logger.info(`Inactivity reminder scheduled for ${fireDate.toISOString()}`);
  }

  /**
   * Schedule weekly summary notification
   * @param dayOfWeek Day of week (0 = Sunday, 6 = Saturday)
   * @param stats Weekly stats to include in notification
   */
  scheduleWeeklySummary(
    dayOfWeek: number,
    stats?: { cardsReviewed: number; streak: number; goalProgress: number },
    notificationTime?: string
  ): void {
    // Cancel any existing weekly summary
    this.cancelNotification(NOTIFICATION_IDS.WEEKLY_SUMMARY);

    // Calculate next occurrence of the specified day
    const now = new Date();
    const currentDay = now.getDay();
    let daysUntil = dayOfWeek - currentDay;
    if (daysUntil <= 0) {
      daysUntil += 7;
    }

    const fireDate = new Date(now);
    fireDate.setDate(now.getDate() + daysUntil);
    // E07-T04: Use configurable notification time or default to 18:00
    const hours = notificationTime ? parseInt(notificationTime.split(':')[0], 10) : 18;
    const minutes = notificationTime ? parseInt(notificationTime.split(':')[1], 10) : 0;
    fireDate.setHours(isNaN(hours) ? 18 : hours, isNaN(minutes) ? 0 : minutes, 0, 0);

    let message = 'Découvrez votre progression de la semaine !';
    if (stats) {
      message = `Cette semaine: ${stats.cardsReviewed} cartes révisées, streak: ${
        stats.streak
      } jours, objectif: ${stats.goalProgress.toFixed(0)}%`;
    }

    PushNotification.localNotificationSchedule({
      id: String(NOTIFICATION_IDS.WEEKLY_SUMMARY),
      channelId: CHANNEL_ID,
      title: '📊 Résumé hebdomadaire',
      message,
      date: fireDate,
      allowWhileIdle: true,
      playSound: true,
      soundName: 'default',
      importance: 'default',
      priority: 'default',
      repeatType: 'week',
    });

    logger.info(`Weekly summary scheduled for ${fireDate.toISOString()}`);
  }

  /**
   * Reset inactivity timer (call after each session)
   * @param intervalHours Hours of inactivity before notification
   */
  resetInactivityTimer(intervalHours: number): void {
    this.scheduleInactivityReminder(intervalHours);
  }

  /**
   * Update all notifications based on current settings
   * @param settings Current notification settings
   * @param dueCardCount Current number of due cards
   * @param weeklyStats Optional weekly statistics
   */
  updateNotifications(
    settings: NotificationSettings,
    dueCardCount: number,
    weeklyStats?: { cardsReviewed: number; streak: number; goalProgress: number },
    notificationTime?: string
  ): void {
    // Cards to review notification
    if (settings.cardsToReview.enabled && settings.cardsToReview.threshold) {
      if (dueCardCount >= settings.cardsToReview.threshold) {
        this.scheduleCardsToReviewNotification(dueCardCount, settings.cardsToReview.threshold);
      }
    } else {
      this.cancelNotification(NOTIFICATION_IDS.CARDS_TO_REVIEW);
    }

    // Inactivity reminder
    if (settings.noTestFor36h.enabled && settings.noTestFor36h.interval) {
      this.scheduleInactivityReminder(settings.noTestFor36h.interval);
    } else {
      this.cancelNotification(NOTIFICATION_IDS.INACTIVITY_REMINDER);
    }

    // Weekly summary
    if (settings.weeklySummary.enabled && settings.weeklySummary.dayOfWeek !== undefined) {
      this.scheduleWeeklySummary(settings.weeklySummary.dayOfWeek, weeklyStats, notificationTime);
    } else {
      this.cancelNotification(NOTIFICATION_IDS.WEEKLY_SUMMARY);
    }
  }

  /**
   * Cancel a specific notification
   * @param notificationId The notification ID to cancel
   */
  cancelNotification(notificationId: number): void {
    PushNotification.cancelLocalNotification(String(notificationId));
    logger.debug(`Cancelled notification: ${notificationId}`);
  }

  /**
   * Cancel all scheduled notifications
   */
  cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
    logger.info('All notifications cancelled');
  }

  /**
   * Get all scheduled notifications (for debugging)
   */
  getScheduledNotifications(): Promise<Array<{ id: string; date: Date; message: string }>> {
    return new Promise(resolve => {
      PushNotification.getScheduledLocalNotifications(notifications => {
        resolve(
          notifications.map(n => ({
            id: n.id,
            date: new Date(n.date),
            message: n.message,
          }))
        );
      });
    });
  }

  /**
   * Send a test notification (for debugging)
   */
  sendTestNotification(): void {
    PushNotification.localNotification({
      channelId: CHANNEL_ID,
      title: '🧪 Test Notification',
      message: 'Les notifications fonctionnent correctement !',
      playSound: true,
      soundName: 'default',
    });
    logger.info('Test notification sent');
  }
}

// Export singleton instance
const notificationService = new NotificationService();
export default notificationService;
