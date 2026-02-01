import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import learningService from '../services/learningService';
import { Settings, NotificationSettings } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { SettingsScreenProps } from '../navigation/types';

const DAYS = [
  { value: 0, label: 'Dimanche', short: 'Dim' },
  { value: 1, label: 'Lundi', short: 'Lun' },
  { value: 2, label: 'Mardi', short: 'Mar' },
  { value: 3, label: 'Mercredi', short: 'Mer' },
  { value: 4, label: 'Jeudi', short: 'Jeu' },
  { value: 5, label: 'Vendredi', short: 'Ven' },
  { value: 6, label: 'Samedi', short: 'Sam' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [maxReviews, setMaxReviews] = useState<string>('20');
  const [maxNew, setMaxNew] = useState<string>('10');
  const [weeklyGoalType, setWeeklyGoalType] = useState<'cards' | 'time'>('cards');
  const [weeklyGoalValue, setWeeklyGoalValue] = useState<string>('50');
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('light');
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
      Alert.alert('Erreur', 'Le nombre maximum de révisions doit être au moins 1');
      return;
    }

    if (isNaN(maxNewNum) || maxNewNum < 0) {
      Alert.alert('Erreur', 'Le nombre maximum de nouvelles cartes doit être au moins 0');
      return;
    }

    const weeklyGoalValueNum = parseInt(weeklyGoalValue, 10);
    if (isNaN(weeklyGoalValueNum) || weeklyGoalValueNum < 1) {
      Alert.alert('Erreur', "L'objectif hebdomadaire doit être au moins 1");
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
      notificationSettings: notificationSettings || undefined,
    };

    await learningService.saveSettings(updatedSettings);
    Alert.alert('Succès', 'Paramètres enregistrés avec succès');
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
    await learningService.saveSettings({ theme: newTheme });
    // Note: L'application du thème nécessiterait un contexte de thème global
    // Pour l'instant, on sauvegarde juste la préférence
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

  const handleExportData = async () => {
    try {
      // Export JSON
      const decks = await learningService.getAllDecks();
      const allCards = [];

      for (const deck of decks) {
        const cards = await learningService.getCardsByDeckId(deck.id);
        allCards.push(...cards);
      }

      // Récupérer les sessions (nécessite une méthode dans learningService)
      const stats = await learningService.getEngagementStats();

      const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        decks,
        cards: allCards,
        settings: await learningService.getSettings(),
        stats,
      };

      const jsonContent = JSON.stringify(exportData, null, 2);

      // Export CSV
      // const csvContent = await learningService.exportCardsToCSV();

      // Afficher les contenus pour que l'utilisateur puisse les copier
      // Dans une vraie app, on utiliserait react-native-fs pour sauvegarder dans /Documents
      Alert.alert(
        'Export réussi',
        `Données exportées :\n- ${decks.length} deck(s)\n- ${allCards.length} carte(s)\n\nLes données sont disponibles dans la console pour développement.\n\nPour une sauvegarde complète, utilisez l'export CSV depuis chaque deck.`,
        [
          { text: 'OK' },
          {
            text: 'Voir JSON',
            onPress: () => {
              uiLogger.info('=== EXPORT JSON ===');
              uiLogger.debug('Export JSON content:', jsonContent);
              Alert.alert('JSON', 'Le contenu JSON a été affiché dans la console');
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erreur', "Impossible d'exporter les données");
      uiLogger.error('Export error:', error);
    }
  };

  if (!settings) {
    return (
      <SafeAreaView style={styles.container} testID="settings-screen-loading">
        <View style={styles.content}>
          <Text style={styles.title}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} testID="settings-screen">
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>Paramètres</Text>

          {/* US: Choix du nombre maximum de révisions quotidiennes */}
          <View style={styles.section} testID="daily-reviews-section">
            <Text style={styles.sectionTitle}>Révisions quotidiennes</Text>
            <Text style={styles.sectionDescription}>
              Nombre maximum de cartes à réviser par jour
            </Text>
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
            <Text style={styles.sectionTitle}>Nouvelles cartes</Text>
            <Text style={styles.sectionDescription}>
              Nombre maximum de nouvelles cartes à introduire par jour
            </Text>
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
            <Text style={styles.sectionTitle}>Mode recto/verso</Text>
            <Text style={styles.sectionDescription}>
              Tester chaque carte dans les deux sens (Q→R et R→Q)
            </Text>
            <View style={styles.switchContainer}>
              <Switch
                value={settings.rectoVersoEnabled}
                onValueChange={toggleRectoVerso}
                trackColor={{ false: '#767577', true: '#34c759' }}
                thumbColor={settings.rectoVersoEnabled ? '#fff' : '#f4f3f4'}
              />
              <Text style={styles.switchLabel}>
                {settings.rectoVersoEnabled ? 'Activé' : 'Désactivé'}
              </Text>
            </View>
          </View>

          {/* US: Choix du mode de session par défaut */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mode de session par défaut</Text>
            <Text style={styles.sectionDescription}>Type de session proposé par défaut</Text>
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
                  Session complète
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
                  Session timeboxée
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* US: Objectif hebdomadaire configurable */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Objectif hebdomadaire</Text>
            <Text style={styles.sectionDescription}>Définissez votre objectif pour la semaine</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[styles.modeButton, weeklyGoalType === 'cards' && styles.modeButtonActive]}
                onPress={() => setWeeklyGoalType('cards')}>
                <Text
                  style={[
                    styles.modeButtonText,
                    weeklyGoalType === 'cards' && styles.modeButtonTextActive,
                  ]}>
                  Cartes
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
                  Temps (min)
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
            <Text style={styles.sectionTitle}>Jours actifs</Text>
            <Text style={styles.sectionDescription}>
              Sélectionnez les jours où vous souhaitez recevoir des cartes "dues"
            </Text>
            <View style={styles.daysContainer}>
              {DAYS.map(day => (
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
                    {day.short}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {activeDays.length === 0 && (
              <Text style={styles.warningText}>
                ⚠️ Aucun jour sélectionné. Les sessions ne seront pas disponibles.
              </Text>
            )}
          </View>

          {/* US: Choix du thème clair/sombre */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Thème</Text>
            <Text style={styles.sectionDescription}>Choisissez l'apparence de l'application</Text>
            <View style={styles.modeContainer}>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'light' && styles.modeButtonActive]}
                onPress={() => changeTheme('light')}>
                <Text
                  style={[styles.modeButtonText, theme === 'light' && styles.modeButtonTextActive]}>
                  Clair
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'dark' && styles.modeButtonActive]}
                onPress={() => changeTheme('dark')}>
                <Text
                  style={[styles.modeButtonText, theme === 'dark' && styles.modeButtonTextActive]}>
                  Sombre
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, theme === 'auto' && styles.modeButtonActive]}
                onPress={() => changeTheme('auto')}>
                <Text
                  style={[styles.modeButtonText, theme === 'auto' && styles.modeButtonTextActive]}>
                  Auto
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* US: Section Notifications */}
          {notificationSettings && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notifications</Text>
              <Text style={styles.sectionDescription}>
                Configurez les notifications pour rester motivé dans vos révisions
              </Text>

              {/* Notification : Cartes à revoir */}
              <View style={styles.notificationItem}>
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>Cartes à revoir</Text>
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
                  Notification lorsque le nombre de cartes à revoir dépasse un seuil
                </Text>
                {notificationSettings.cardsToReview.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>Seuil (nombre de cartes) :</Text>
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
                  <Text style={styles.notificationTitle}>Rappel d'inactivité</Text>
                  <Switch
                    value={notificationSettings.noTestFor36h.enabled}
                    onValueChange={value =>
                      updateNotificationConfig('noTestFor36h', { enabled: value })
                    }
                    trackColor={{ false: '#767577', true: '#34c759' }}
                    thumbColor={notificationSettings.noTestFor36h.enabled ? '#fff' : '#f4f3f4'}
                  />
                </View>
                <Text style={styles.notificationDescription}>
                  Notification si aucun test n'a été lancé depuis un certain temps
                </Text>
                {notificationSettings.noTestFor36h.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>Délai (heures) :</Text>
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
                  <Text style={styles.notificationTitle}>Résumé hebdomadaire</Text>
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
                  Notification en fin de semaine pour voir vos résultats
                </Text>
                {notificationSettings.weeklySummary.enabled && (
                  <View style={styles.notificationConfig}>
                    <Text style={styles.notificationLabel}>Jour de la semaine :</Text>
                    <View style={styles.daysContainer}>
                      {DAYS.map(day => (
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
                            {day.label}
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
            <Text style={styles.sectionTitle}>Sauvegarder mes données</Text>
            <Text style={styles.sectionDescription}>
              Exportez toutes vos données (JSON + CSV) pour sauvegarde locale
            </Text>
            <TouchableOpacity style={styles.exportButton} onPress={handleExportData}>
              <Text style={styles.exportButtonText}>Exporter toutes les données</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            testID="save-settings-button">
            <Text style={styles.saveButtonText}>Enregistrer</Text>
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
});
