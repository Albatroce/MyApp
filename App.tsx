/**
 * MyApp - Flashcard Learning Application
 * @format
 */

import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppNavigator } from './src/navigation/AppNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { AuthProvider } from './src/contexts/AuthContext';
import { SyncProvider } from './src/contexts/SyncContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import learningService from './src/services/learningService';
import notificationService from './src/services/notificationService';
import { uiLogger } from './src/utils/logger';
import i18n from './src/i18n';

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  useEffect(() => {
    // Initialize the learning service and notification service on app start
    const initApp = async () => {
      try {
        await learningService.init();

        const settings = await learningService.getSettings();

        // Load saved language preference
        if (settings.language && settings.language !== i18n.language) {
          await i18n.changeLanguage(settings.language);
        }

        // Configure push notifications
        notificationService.configure();

        // Update notifications based on current settings and due cards
        if (settings.notificationSettings) {
          const dueCards = await learningService.getDueCards();
          const engagementStats = await learningService.getEngagementStats();

          notificationService.updateNotifications(
            settings.notificationSettings,
            dueCards.length,
            {
              cardsReviewed: engagementStats.last7Days.reduce((sum, d) => sum + d.cards, 0),
              streak: engagementStats.currentStreak,
              goalProgress: engagementStats.weeklyGoalProgress,
            },
            settings.notificationTime
          );
        }

        uiLogger.info('App initialized successfully');
      } catch (error) {
        uiLogger.error('Failed to initialize app:', error);
      }
    };
    initApp();
  }, []);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.container}>
        <SafeAreaProvider>
          <ThemeProvider>
            <AuthProvider>
              <SyncProvider>
                <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
                <AppNavigator />
              </SyncProvider>
            </AuthProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
