import React, { useEffect, useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Deck } from '../types/Learning';
import { getStreakLevel } from '../utils/streakLevels';
import { uiLogger } from '../utils/logger';
import { HomeScreenProps } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useSync } from '../contexts/SyncContext';
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';

// Memoized deck item component to prevent unnecessary re-renders
interface DeckItemProps {
  deck: Deck;
  onPress: (deckId: string) => void;
  onDelete: (deckId: string, deckName: string) => void;
}

const DeckItem = memo<DeckItemProps>(({ deck, onPress, onDelete }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.deckItem} accessible={true} accessibilityRole="button">
      <TouchableOpacity
        style={styles.deckContent}
        onPress={() => onPress(deck.id)}
        accessibilityLabel={t('home.openDeck', { name: deck.name })}
        accessibilityHint={t('home.openDeckHint')}>
        <Text style={styles.deckName}>{deck.name}</Text>
        <Text style={styles.deckDescription}>{deck.description || t('common.noDescription')}</Text>
        <Text style={styles.deckStats}>
          {t('home.tags', { tags: deck.tags.join(', ') || t('common.noTags') })}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => onDelete(deck.id, deck.name)}
        accessibilityLabel={t('home.deleteDeckA11y', { name: deck.name })}
        accessibilityHint={t('common.delete')}>
        <Text style={styles.deleteText}>{t('deck.deleteShort')}</Text>
      </TouchableOpacity>
    </View>
  );
});

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { state: authState } = useAuth();
  const { state: syncState } = useSync();
  const { colors } = useTheme();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [streak, setStreak] = useState(0);
  const [weeklyProgress, setWeeklyProgress] = useState({
    progress: 0,
    value: 0,
    type: 'cards' as 'cards' | 'time',
  });

  const loadDecks = useCallback(async () => {
    const allDecks = await learningService.getAllDecks();
    setDecks(allDecks);
  }, []);

  const loadEngagementStats = useCallback(async () => {
    try {
      const currentStreak = await learningService.getCurrentStreak();
      if (typeof currentStreak === 'number') {
        setStreak(currentStreak);
      }

      const weekly = await learningService.getWeeklyGoalProgress();
      if (weekly && typeof weekly === 'object' && 'progress' in weekly && 'value' in weekly) {
        setWeeklyProgress(weekly);
      }

      // Afficher le prochain jour actif si aujourd'hui n'est pas actif
      try {
        const settings = await learningService.getSettings();
        if (settings && Array.isArray(settings.activeDays)) {
          const today = new Date().getDay();
          if (!settings.activeDays.includes(today) && settings.activeDays.length > 0) {
            // Trouver le prochain jour actif
            const sortedActiveDays = [...settings.activeDays].sort((a, b) => a - b);
            const nextDay = sortedActiveDays.find(d => d > today) || sortedActiveDays[0];
            const dayNames = [
              t('settings.days.sunday'),
              t('settings.days.monday'),
              t('settings.days.tuesday'),
              t('settings.days.wednesday'),
              t('settings.days.thursday'),
              t('settings.days.friday'),
              t('settings.days.saturday'),
            ];
            if (typeof nextDay === 'number') {
              uiLogger.info(`Prochaine session attendue : ${dayNames[nextDay]}`);
            }
          }
        }
      } catch (settingsError) {
        // Settings loading failed, but don't break the whole function
        uiLogger.debug('Could not load settings for engagement stats:', settingsError);
      }
    } catch (error) {
      uiLogger.error('Error loading engagement stats:', error);
    }
  }, [t]);

  useEffect(() => {
    loadDecks();
    loadEngagementStats();
  }, [loadDecks, loadEngagementStats]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadDecks();
      loadEngagementStats();
    });
    return unsubscribe;
  }, [navigation, loadDecks, loadEngagementStats]);

  const handleDeleteDeck = useCallback(
    (deckId: string, deckName: string) => {
      Alert.alert(t('home.deleteDeck'), t('home.deleteDeckConfirm', { name: deckName }), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            await learningService.deleteDeck(deckId);
            loadDecks();
          },
        },
      ]);
    },
    [t, loadDecks]
  );

  const handleDeckPress = useCallback(
    (deckId: string) => {
      navigation.navigate('DeckDetail', { deckId });
    },
    [navigation]
  );

  const renderDeck = useCallback(
    ({ item }: { item: Deck }) => (
      <DeckItem deck={item} onPress={handleDeckPress} onDelete={handleDeleteDeck} />
    ),
    [handleDeckPress, handleDeleteDeck]
  );

  const keyExtractor = useCallback((item: Deck) => item.id, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content} testID="home-screen">
        <Text style={[styles.title, { color: colors.text }]} testID="home-title">
          {t('home.title')}
        </Text>

        {authState.isAuthenticated && (
          <View style={styles.syncIndicator} testID="sync-indicator">
            {syncState.isSyncing ? <ActivityIndicator size="small" color="#007AFF" /> : null}
            <Text style={styles.syncText}>
              {syncState.isSyncing
                ? t('home.syncing')
                : syncState.pendingChanges > 0
                ? t('home.pendingChanges', { count: syncState.pendingChanges })
                : t('home.synced')}
            </Text>
          </View>
        )}

        {streak >= 0 && (
          <View style={styles.streakContainer} testID="streak-section">
            {(() => {
              const streakLevel = getStreakLevel(streak);
              return (
                <>
                  <Text style={[styles.streakEmoji, { color: streakLevel.color }]}>
                    {streakLevel.emoji}
                  </Text>
                  <Text
                    style={[styles.streakText, { color: streakLevel.color }]}
                    testID="streak-count">
                    {t('home.streak', { count: streak })}
                  </Text>
                  <Text style={[styles.streakVerbatim, { color: streakLevel.color }]}>
                    {streakLevel.verbatim}
                  </Text>
                </>
              );
            })()}
          </View>
        )}

        {weeklyProgress.value > 0 && (
          <View style={styles.weeklyGoalContainer}>
            <Text style={styles.weeklyGoalText}>
              {t('home.weeklyGoal', {
                progress: weeklyProgress.progress,
                value: weeklyProgress.value,
                unit:
                  weeklyProgress.type === 'cards'
                    ? t('home.weeklyGoalCards')
                    : t('home.weeklyGoalMin'),
              })}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(
                      (weeklyProgress.progress / weeklyProgress.value) * 100,
                      100
                    )}%`,
                  },
                ]}
              />
            </View>
            {weeklyProgress.progress >= weeklyProgress.value * 0.8 &&
              weeklyProgress.progress < weeklyProgress.value && (
                <Text style={styles.weeklyGoalMessage}>
                  {t('home.weeklyGoalMessage', {
                    percent: Math.round((weeklyProgress.progress / weeklyProgress.value) * 100),
                  })}
                </Text>
              )}
          </View>
        )}

        <FlatList
          data={decks}
          keyExtractor={keyExtractor}
          renderItem={renderDeck}
          ListEmptyComponent={
            <Text style={styles.emptyText} testID="empty-decks-message">
              {t('home.emptyDecks')}
            </Text>
          }
          testID="deck-list"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('CreateDeck')}
          testID="create-deck-button"
          accessibilityLabel={t('home.createDeckA11y')}
          accessibilityRole="button">
          <Text style={styles.buttonText}>{t('home.createDeck')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={async () => {
            const settings = await learningService.getSettings();
            navigation.navigate('Session', {
              mode: settings.defaultSessionMode,
              maxCards: settings.defaultSessionMode === 'timeboxed' ? 10 : undefined,
            });
          }}
          testID="start-session-button"
          accessibilityLabel={t('home.startSessionA11y')}
          accessibilityRole="button">
          <Text style={styles.buttonText}>{t('home.startSession')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.settingsButton]}
          onPress={() => navigation.navigate('Settings')}
          testID="settings-button"
          accessibilityLabel={t('home.settingsA11y')}
          accessibilityRole="button">
          <Text style={styles.buttonText}>{t('home.settings')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.engagementButton]}
          onPress={() => navigation.navigate('Engagement')}
          testID="engagement-button"
          accessibilityLabel={t('home.engagementA11y')}
          accessibilityRole="button">
          <Text style={styles.buttonText}>{t('home.engagement')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    gap: 6,
  },
  syncText: {
    fontSize: 13,
    color: '#888',
  },
  deckItem: {
    backgroundColor: '#fff',
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  deckContent: {
    flex: 1,
  },
  deckName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  deckDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  deckStats: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: '#ff3b30',
    padding: 10,
    borderRadius: 5,
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginVertical: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  settingsButton: {
    backgroundColor: '#666',
  },
  engagementButton: {
    backgroundColor: '#ff9500',
  },
  streakContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  streakEmoji: {
    fontSize: 48,
    marginBottom: 10,
  },
  streakText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  streakVerbatim: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  weeklyGoalContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  weeklyGoalText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#eee',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34c759',
  },
  weeklyGoalMessage: {
    fontSize: 14,
    color: '#34c759',
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
