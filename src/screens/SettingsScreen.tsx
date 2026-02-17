import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Settings, NotificationSettings } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { SettingsScreenProps } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useSync } from '../contexts/SyncContext';
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';

const DAY_KEYS = [
  { value: 0, labelKey: 'settings.days.sunday', shortKey: 'settings.days.sunShort' },
  { value: 1, labelKey: 'settings.days.monday', shortKey: 'settings.days.monShort' },
  { value: 2, labelKey: 'settings.days.tuesday', shortKey: 'settings.days.tueShort' },
  { value: 3, labelKey: 'settings.days.wednesday', shortKey: 'settings.days.wedShort' },
  { value: 4, labelKey: 'settings.days.thursday', shortKey: 'settings.days.thuShort' },
  { value: 5, labelKey: 'settings.days.friday', shortKey: 'settings.days.friShort' },
  { value: 6, labelKey: 'settings.days.saturday', shortKey: 'settings.days.satShort' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const { state: authState, signOut } = useAuth();
  const { state: syncState, triggerSync } = useSync();
  const { setThemeSetting } = useTheme();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [maxReviews, setMaxReviews] = useState<string>('20');
  const [maxNew, setMaxNew] = useState<string>('10');
  const [weeklyGoalType, setWeeklyGoalType] = useState<'cards' | 'time'>('cards');
  const [weeklyGoalValue, setWeeklyGoalValue] = useState<string>('50');
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('light');
  const [timeboxDuration, setTimeboxDuration] = useState<string>('10');
  const [language, setLanguage] = useState<string>(i18n.language || 'fr');
  const [notificationTime, setNotificationTime] = useState<string>('');
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(
    null
  );

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const currentSettings = await learningService.getSettings();
    setSettings(currentSettings);
    setMaxReviews(currentSettings.maxReviewsPerDay.toString());
    setMaxNew(currentSettings.maxNewPerDay.toString());
    setWeeklyGoalType(currentSettings.weeklyGoalType || 'cards');
    setWeeklyGoalValue((currentSettings.weeklyGoalValue || 50).toString());
    setActiveDays(currentSettings.activeDays || [1, 2, 3, 4, 5, 6, 0]);
    setTheme(currentSettings.theme || 'light');
    setTimeboxDuration((currentSettings.timeboxDuration || 10).toString());
    setNotificationTime(currentSettings.notificationTime || '');
    setLanguage(currentSettings.language || 'fr');

    // Initialiser les paramètres de notifications avec valeurs par défaut si nécessaire
    const defaultNotificationSettings: NotificationSettings = {
      cardsToReview: { enabled: true, threshold: 10 },
      noTestFor36h: { enabled: true, interval: 36 },
      weeklySummary: { enabled: true, dayOfWeek: 6 }, // Samedi par défaut
    };
    setNotificationSettings(currentSettings.notificationSettings || defaultNotificationSettings);
  };

  const handleSave = async () => {
    if (!settings) return;

    const maxReviewsNum = parseInt(maxReviews, 10);
    const maxNewNum = parseInt(maxNew, 10);

    if (isNaN(maxReviewsNum) || maxReviewsNum < 1) {
      Alert.alert(t('common.error'), t('settings.errorMaxReviews'));
      return;
    }

    if (isNaN(maxNewNum) || maxNewNum < 0) {
      Alert.alert(t('common.error'), t('settings.errorMaxNew'));
      return;
    }

    const weeklyGoalValueNum = parseInt(weeklyGoalValue, 10);
    if (isNaN(weeklyGoalValueNum) || weeklyGoalValueNum < 1) {
      Alert.alert(t('common.error'), t('settings.errorWeeklyGoal'));
      return;
    }

    const timeboxDurationNum = parseInt(timeboxDuration, 10);
    if (isNaN(timeboxDurationNum) || timeboxDurationNum < 1 || timeboxDurationNum > 120) {
      Alert.alert(t('common.error'), t('settings.errorTimeboxDuration'));
      return;
    }

    const updatedSettings: Partial<Settings> = {
      maxReviewsPerDay: maxReviewsNum,
      maxNewPerDay: maxNewNum,
      rectoVersoEnabled: settings.rectoVersoEnabled,
      defaultSessionMode: settings.defaultSessionMode,
      weeklyGoalType,
      weeklyGoalValue: weeklyGoalValueNum,
      activeDays,
      theme,
      timeboxDuration: timeboxDurationNum,
      notificationTime: notificationTime || undefined,
      notificationSettings: notificationSettings || undefined,
    };

    await learningService.saveSettings(updatedSettings);
    Alert.alert(t('common.success'), t('settings.saveSuccess'));
    navigation.goBack();
  };

  const toggleRectoVerso = async (value: boolean) => {
    if (!settings) return;
    const updated = { ...settings, rectoVersoEnabled: value };
    setSettings(updated);
    await learningService.saveSettings({ rectoVersoEnabled: value });
  };

  const changeSessionMode = async (mode: 'complete' | 'timeboxed') => {
    if (!settings) return;
    const updated = { ...settings, defaultSessionMode: mode };
    setSettings(updated);
    await learningService.saveSettings({ defaultSessionMode: mode });
  };

  const toggleActiveDay = async (day: number) => {
    if (!settings) return;
    const newActiveDays = activeDays.includes(day)
      ? activeDays.filter(d => d !== day)
      : [...activeDays, day].sort();
    setActiveDays(newActiveDays);
    await learningService.saveSettings({ activeDays: newActiveDays });
  };

  const changeTheme = async (newTheme: 'light' | 'dark' | 'auto') => {
    if (!settings) return;
    setTheme(newTheme);
    setThemeSetting(newTheme);
    await learningService.saveSettings({ theme: newTheme });
  };

  const changeLanguage = async (lng: string) => {
    setLanguage(lng);
    await i18n.changeLanguage(lng);
    await learningService.saveSettings({ language: lng });
  };

  const updateNotificationConfig = async (
    key: keyof NotificationSettings,
    updates: Partial<NotificationSettings[keyof NotificationSettings]>
  ) => {
    if (!notificationSettings) return;
    const updated = {
      ...notificationSettings,
      [key]: { ...notificationSettings[key], ...updates },
    };
    setNotificationSettings(updated);
    await learningService.saveSettings({ notificationSettings: updated });
  };

  /**
   * EXP-3: Export full profile as JSON
   */
  const handleExportProfile = async () => {
    try {
      const jsonContent = await learningService.exportFullProfile();
      const profile = JSON.parse(jsonContent);

      uiLogger.info('=== FULL PROFILE EXPORT ===');
      uiLogger.debug('Profile JSON:', jsonContent);

      Alert.alert(
        t('settings.exportSuccess'),
        t('settings.exportProfileDetails', {
          decks: profile.decks.length,
          cards: profile.cards.length,
          reviews: profile.reviews.length,
        }),
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert(t('common.error'), t('settings.exportError'));
      uiLogger.error('Profile export error:', error);
    }
  };

  /**
   * EXP-2: Export review logs to CSV
   */
  const handleExportReviewLogs = async () => {
    try {
      const csvContent = await learningService.exportReviewLogsToCSV();
      const lineCount = csvContent.split('\n').length - 1; // -1 for header

      uiLogger.info('=== REVIEW LOGS CSV ===');
      uiLogger.debug('CSV content:', csvContent);

      Alert.alert(
        t('settings.exportSuccess'),
        t('settings.exportReviewDetails', { count: lineCount }),
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert(t('common.error'), t('settings.exportLogsError'));
      uiLogger.error('Review logs export error:', error);
    }
  };

  /**
   * STK-4: Create backup
   */
  const handleCreateBackup = async () => {
    try {
      const result = await learningService.createBackup();

      if (result.success && result.data) {
        uiLogger.info('=== BACKUP CREATED ===');
        uiLogger.debug('Backup data:', result.data);

        const backup = JSON.parse(result.data);
        Alert.alert(
          t('settings.backupCreated'),
          t('settings.backupDetails', {
            decks: backup.decks.length,
            cards: backup.cards.length,
            reviews: backup.reviews.length,
          }),
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(t('common.error'), result.error || t('common.error'));
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('settings.backupError'));
      uiLogger.error('Backup error:', error);
    }
  };

  /**
   * STK-4: Restore from backup
   */
  const handleRestoreBackup = async () => {
    Alert.alert(t('settings.restoreTitle'), t('settings.restoreMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.viewInstructions'),
        onPress: () => {
          Alert.alert(t('settings.restoreInstructions'), t('settings.restoreInstructionsDetail'));
        },
      },
    ]);
  };

  const handleExportData = async () => {
    Alert.alert(t('settings.exportTitle'), t('settings.exportChoose'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.exportProfile'), onPress: handleExportProfile },
      { text: t('settings.exportReviewLogs'), onPress: handleExportReviewLogs },
    ]);
  };

  if (!settings) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content} testID="settings-screen-loading">
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} testID="settings-screen">
        <View style={styles.content}>
          <Text style={styles.title}>{t('settings.title')}</Text>

          {/* Account Section */}
          <View style={styles.section} testID="account-section">
            <Text style={styles.sectionTitle}>{t('settings.account')}</Text>
            {authState.isAuthenticated && authState.user ? (
              <>
                <Text style={styles.sectionDescription}>
                  {t('settings.loggedInAs', { email: authState.user.email })}
                </Text>
                <View style={styles.syncStatusRow}>
                  <Text style={styles.syncStatusText}>
                    {syncState.isSyncing
                      ? t('settings.syncing')
                      : syncState.lastSyncAt
                      ? t('settings.lastSync', {
                          date: new Date(syncState.lastSyncAt).toLocaleString(),
                        })
                      : t('settings.notSynced')}
                  </Text>
                  {syncState.pendingChanges > 0 && (
                    <Text style={styles.pendingText}>
                      {t('settings.pendingChanges', { count: syncState.pendingChanges })}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.syncButton}
                  onPress={triggerSync}
                  disabled={syncState.isSyncing}
                  testID="sync-button">
                  {syncState.isSyncing ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.exportButtonText}>{t('settings.syncNow')}</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.signOutButton}
                  onPress={() => {
                    Alert.alert(t('settings.signOutTitle'), t('settings.signOutConfirm'), [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('settings.signOut'),
                        style: 'destructive',
                        onPress: signOut,
                      },
                    ]);
                  }}
                  testID="sign-out-button">
                  <Text style={styles.signOutText}>{t('settings.signOut')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sectionDescription}>{t('settings.offlineMode')}</Text>
                <Text style={styles.accountHint}>{t('settings.accountHint')}</Text>
              </>
            )}
          </View>

          {/* US: Choix du nombre maximum de révisions quotidiennes */}
          <View style={styles.section} testID="daily-reviews-section">
            <Text style={styles.sectionTitle}>{t('settings.dailyReviews')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.dailyReviewsDesc')}</Text>
            <TextInput
              style={styles.input}
              value={maxReviews}
              onChangeText={setMaxReviews}
              keyboardType="numeric"
              placeholder="20"
              testID="max-reviews-input"
            />
          </View>

          {/* US: Choix du nombre de nouvelles cartes quotidiennes */}
          <View style={styles.section} testID="new-cards-section">
            <Text style={styles.sectionTitle}>{t('settings.newCards')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.newCardsDesc')}</Text>
            <TextInput
              style={styles.input}
              value={maxNew}
              onChangeText={setMaxNew}
              keyboardType="numeric"
              placeholder="10"
              testID="max-new-input"
            />
          </View>

          {/* US: Activation/désactivation du mode recto/verso */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.rectoVerso')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.rectoVersoDesc')}</Text>
            <View style={styles.switchContainer}>
              <Switch
                value={settings.rectoVersoEnabled}
                onValueChange={toggleRectoVerso}
                trackColor={{ false: '#767577', true: '#34c759' }}
                thumbColor={settings.rectoVersoEnabled ? '#fff' : '#f4f3f4'}
              />
              <Text style={styles.switchLabel}>
                {settings.rectoVersoEnabled ? t('common.enabled') : t('common.disabled')}
              </Text>
            </View>
          </View>

          {/* US: Choix du mode de session par défaut */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.sessionMode')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.sessionModeDesc')}</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  settings.defaultSessionMode === 'complete' && styles.modeButtonActive,
                ]}
                onPress={() => changeSessionMode('complete')}>
                <Text
                  style={[
                    styles.modeButtonText,
                    settings.defaultSessionMode === 'complete' && styles.modeButtonTextActive,
                  ]}>
                  {t('settings.complete')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  settings.defaultSessionMode === 'timeboxed' && styles.modeButtonActive,
                ]}
                onPress={() => changeSessionMode('timeboxed')}>
                <Text
                  style={[
                    styles.modeButtonText,
                    settings.defaultSessionMode === 'timeboxed' && styles.modeButtonTextActive,
                  ]}>
                  {t('settings.timeboxed')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* E03-T02: Durée de la session timeboxée */}
          <View style={styles.section} testID="timebox-duration-section">
            <Text style={styles.sectionTitle}>{t('settings.timeboxDuration')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.timeboxDurationDesc')}</Text>
            <TextInput
              style={styles.input}
              value={timeboxDuration}
              onChangeText={setTimeboxDuration}
              keyboardType="numeric"
              placeholder="10"
              testID="timebox-duration-input"
            />
          </View>

          {/* US: Objectif hebdomadaire configurable */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.weeklyGoal')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.weeklyGoalDesc')}</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[styles.modeButton, weeklyGoalType === 'cards' && styles.modeButtonActive]}
                onPress={() => setWeeklyGoalType('cards')}>
                <Text
                  style={[
                    styles.modeButtonText,
                    weeklyGoalType === 'cards' && styles.modeButtonTextActive,
                  ]}>
                  {t('settings.cards')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, weeklyGoalType === 'time' && styles.modeButtonActive]}
                onPress={() => setWeeklyGoalType('time')}>
                <Text
                  style={[
                    styles.modeButtonText,
                    weeklyGoalType === 'time' && styles.modeButtonTextActive,
                  ]}>
                  {t('settings.time')}
                </Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, { marginTop: 12 }]}
              value={weeklyGoalValue}
              onChangeText={setWeeklyGoalValue}
              keyboardType="numeric"
              placeholder="50"
            />
          </View>

          {/* US: Choisir les jours actifs de la semaine */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.activeDays')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.activeDaysDesc')}</Text>
            <View style={styles.daysContainer}>
              {DAY_KEYS.map(day => (
                <TouchableOpacity
                  key={day.value}
                  style={[
                    styles.dayButton,
                    activeDays.includes(day.value) && styles.dayButtonActive,
                  ]}
                  onPress={() => toggleActiveDay(day.value)}>
                  <Text
                    style={[
                      styles.dayButtonText,
                      activeDays.includes(day.value) && styles.dayButtonTextActive,
                    ]}>
                    {t(day.shortKey)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {activeDays.length === 0 && (
              <Text style={styles.warningText}>{t('settings.noDayWarning')}</Text>
            )}
          </View>

          {/* US: Choix du thème clair/sombre */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.theme')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.themeDesc')}</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'light' && styles.modeButtonActive]}
                onPress={() => changeTheme('light')}>
                <Text
                  style={[styles.modeButtonText, theme === 'light' && styles.modeButtonTextActive]}>
                  {t('settings.light')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'dark' && styles.modeButtonActive]}
                onPress={() => changeTheme('dark')}>
                <Text
                  style={[styles.modeButtonText, theme === 'dark' && styles.modeButtonTextActive]}>
                  {t('settings.dark')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'auto' && styles.modeButtonActive]}
                onPress={() => changeTheme('auto')}>
                <Text
                  style={[styles.modeButtonText, theme === 'auto' && styles.modeButtonTextActive]}>
                  {t('settings.auto')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* US: Choix de la langue */}
          <View style={styles.section} testID="language-section">
            <Text style={styles.sectionTitle}>{t('settings.language')}</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[styles.modeButton, language === 'fr' && styles.modeButtonActive]}
                onPress={() => changeLanguage('fr')}
                testID="language-fr-button">
                <Text
                  style={[styles.modeButtonText, language === 'fr' && styles.modeButtonTextActive]}>
                  Français
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, language === 'en' && styles.modeButtonActive]}
                onPress={() => changeLanguage('en')}
                testID="language-en-button">
                <Text
                  style={[styles.modeButtonText, language === 'en' && styles.modeButtonTextActive]}>
                  English
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* US: Section Notifications */}
          {notificationSettings && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('settings.notifications')}</Text>
              <Text style={styles.sectionDescription}>{t('settings.notificationsDesc')}</Text>

              {/* E07-T04: Notification time */}
              <View style={styles.notificationItem}>
                <Text style={styles.notificationTitle}>{t('settings.notificationTime')}</Text>
                <Text style={styles.notificationDescription}>
                  {t('settings.notificationTimeDesc')}
                </Text>
                <TextInput
                  style={styles.input}
                  value={notificationTime}
                  onChangeText={setNotificationTime}
                  placeholder="18:00"
                  testID="notification-time-input"
                />
              </View>

              {/* Notification : Cartes à revoir */}
              <View style={styles.notificationItem}>
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>{t('settings.cardsToReview')}</Text>
                  <Switch
                    value={notificationSettings.cardsToReview.enabled}
                    onValueChange={value =>
                      updateNotificationConfig('cardsToReview', { enabled: value })
                    }
                    trackColor={{ false: '#767577', true: '#34c759' }}
                    thumbColor={notificationSettings.cardsToReview.enabled ? '#fff' : '#f4f3f4'}
                  />
                </View>
                <Text style={styles.notificationDescription}>
                  {t('settings.cardsToReviewDesc')}
                </Text>
                {notificationSettings.cardsToReview.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>{t('settings.cardsThreshold')}</Text>
                    <TextInput
                      style={styles.input}
                      value={notificationSettings.cardsToReview.threshold?.toString() || '10'}
                      onChangeText={text => {
                        const num = parseInt(text, 10);
                        if (!isNaN(num) && num > 0) {
                          updateNotificationConfig('cardsToReview', { threshold: num });
                        }
                      }}
                      keyboardType="numeric"
                      placeholder="10"
                    />
                  </View>
                )}
              </View>

              {/* Notification : Pas de test depuis 36h */}
              <View style={styles.notificationItem}>
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>{t('settings.inactivityReminder')}</Text>
                  <Switch
                    value={notificationSettings.noTestFor36h.enabled}
                    onValueChange={value =>
                      updateNotificationConfig('noTestFor36h', { enabled: value })
                    }
                    trackColor={{ false: '#767577', true: '#34c759' }}
                    thumbColor={notificationSettings.noTestFor36h.enabled ? '#fff' : '#f4f3f4'}
                  />
                </View>
                <Text style={styles.notificationDescription}>{t('settings.inactivityDesc')}</Text>
                {notificationSettings.noTestFor36h.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>{t('settings.delayHours')}</Text>
                    <TextInput
                      style={styles.input}
                      value={notificationSettings.noTestFor36h.interval?.toString() || '36'}
                      onChangeText={text => {
                        const num = parseInt(text, 10);
                        if (!isNaN(num) && num > 0) {
                          updateNotificationConfig('noTestFor36h', { interval: num });
                        }
                      }}
                      keyboardType="numeric"
                      placeholder="36"
                    />
                  </View>
                )}
              </View>

              {/* Notification : Résumé hebdomadaire */}
              <View style={styles.notificationItem}>
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>{t('settings.weeklySummary')}</Text>
                  <Switch
                    value={notificationSettings.weeklySummary.enabled}
                    onValueChange={value =>
                      updateNotificationConfig('weeklySummary', { enabled: value })
                    }
                    trackColor={{ false: '#767577', true: '#34c759' }}
                    thumbColor={notificationSettings.weeklySummary.enabled ? '#fff' : '#f4f3f4'}
                  />
                </View>
                <Text style={styles.notificationDescription}>
                  {t('settings.weeklySummaryDesc')}
                </Text>
                {notificationSettings.weeklySummary.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>{t('settings.dayOfWeek')}</Text>
                    <View style={styles.daysContainer}>
                      {DAY_KEYS.map(day => (
                        <TouchableOpacity
                          key={day.value}
                          style={[
                            styles.dayButton,
                            notificationSettings.weeklySummary.dayOfWeek === day.value &&
                              styles.dayButtonActive,
                          ]}
                          onPress={() =>
                            updateNotificationConfig('weeklySummary', { dayOfWeek: day.value })
                          }>
                          <Text
                            style={[
                              styles.dayButtonText,
                              notificationSettings.weeklySummary.dayOfWeek === day.value &&
                                styles.dayButtonTextActive,
                            ]}>
                            {t(day.labelKey)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* US: Sauvegarde manuelle locale */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('settings.backupTitle')}</Text>
            <Text style={styles.sectionDescription}>{t('settings.backupDesc')}</Text>

            {/* STK-4: Backup/Restore */}
            <TouchableOpacity
              style={styles.exportButton}
              onPress={handleCreateBackup}
              testID="create-backup-button">
              <Text style={styles.exportButtonText}>{t('settings.createBackup')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportButton, styles.restoreButton]}
              onPress={handleRestoreBackup}
              testID="restore-backup-button">
              <Text style={styles.exportButtonText}>{t('settings.restoreBackup')}</Text>
            </TouchableOpacity>

            {/* EXP-2, EXP-3: Export options */}
            <TouchableOpacity
              style={[styles.exportButton, styles.exportOptionsButton]}
              onPress={handleExportData}
              testID="export-data-button">
              <Text style={styles.exportButtonText}>{t('settings.exportData')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            testID="save-settings-button">
            <Text style={styles.saveButtonText}>{t('common.save')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  switchLabel: {
    marginLeft: 12,
    fontSize: 16,
    color: '#333',
  },
  modeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modeButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  modeButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  modeButtonTextActive: {
    color: '#fff',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  dayButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 2,
    borderColor: '#ddd',
    minWidth: 50,
    alignItems: 'center',
  },
  dayButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dayButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  warningText: {
    fontSize: 12,
    color: '#ff9500',
    marginTop: 10,
    fontStyle: 'italic',
  },
  exportButton: {
    backgroundColor: '#34c759',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  restoreButton: {
    backgroundColor: '#ff9500',
  },
  exportOptionsButton: {
    backgroundColor: '#5856d6',
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  notificationItem: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  notificationDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  notificationConfig: {
    marginTop: 12,
  },
  notificationLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  syncStatusRow: {
    marginBottom: 12,
  },
  syncStatusText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  pendingText: {
    fontSize: 12,
    color: '#ff9500',
    fontStyle: 'italic',
  },
  syncButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  signOutButton: {
    alignItems: 'center',
    padding: 10,
  },
  signOutText: {
    color: '#ff3b30',
    fontSize: 16,
    fontWeight: '600',
  },
  accountHint: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
});
