import React, { useEffect, useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  Alert,
} from 'react-native';
import learningService from '../services/learningService';
import { Deck } from '../types/Learning';
import { getStreakLevel } from '../utils/streakLevels';
import { uiLogger } from '../utils/logger';
import { HomeScreenProps } from '../navigation/types';

// Memoized deck item component to prevent unnecessary re-renders
interface DeckItemProps {
  deck: Deck;
  onPress: (deckId: string) => void;
  onDelete: (deckId: string, deckName: string) => void;
}

const DeckItem = memo<DeckItemProps>(({ deck, onPress, onDelete }) => (
  <View style={styles.deckItem} accessible={true} accessibilityRole="button">
    <TouchableOpacity
      style={styles.deckContent}
      onPress={() => onPress(deck.id)}
      accessibilityLabel={`Ouvrir le deck ${deck.name}`}
      accessibilityHint="Appuyez pour voir les cartes de ce deck">
      <Text style={styles.deckName}>{deck.name}</Text>
      <Text style={styles.deckDescription}>{deck.description || 'Aucune description'}</Text>
      <Text style={styles.deckStats}>Tags: {deck.tags.join(', ') || 'Aucun'}</Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={styles.deleteButton}
      onPress={() => onDelete(deck.id, deck.name)}
      accessibilityLabel={`Supprimer le deck ${deck.name}`}
      accessibilityHint="Appuyez pour supprimer ce deck">
      <Text style={styles.deleteText}>Suppr</Text>
    </TouchableOpacity>
  </View>
));

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [streak, setStreak] = useState(0);
  const [weeklyProgress, setWeeklyProgress] = useState({
    progress: 0,
    value: 0,
    type: 'cards' as 'cards' | 'time',
  });

  useEffect(() => {
    loadDecks();
    loadEngagementStats();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadDecks();
      loadEngagementStats();
    });
    return unsubscribe;
  }, [navigation]);

  const loadDecks = async () => {
    const allDecks = await learningService.getAllDecks();
    setDecks(allDecks);
  };

  const loadEngagementStats = async () => {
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
              'Dimanche',
              'Lundi',
              'Mardi',
              'Mercredi',
              'Jeudi',
              'Vendredi',
              'Samedi',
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
  };

  const handleDeleteDeck = useCallback((deckId: string, deckName: string) => {
    Alert.alert('Supprimer le deck', `Êtes-vous sûr de vouloir supprimer "${deckName}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await learningService.deleteDeck(deckId);
          loadDecks();
        },
      },
    ]);
  }, []);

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
    <SafeAreaView style={styles.container} testID="home-screen">
      <View style={styles.content}>
        <Text style={styles.title} testID="home-title">
          Mes Decks
        </Text>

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
                    {streak} jour{streak > 1 ? 's' : ''}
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
              Objectif hebdo: {weeklyProgress.progress} / {weeklyProgress.value}{' '}
              {weeklyProgress.type === 'cards' ? 'cartes' : 'min'}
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
                  Tu es à {Math.round((weeklyProgress.progress / weeklyProgress.value) * 100)}% de
                  ton objectif hebdo !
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
              Aucun deck créé
            </Text>
          }
          testID="deck-list"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('CreateDeck')}
          testID="create-deck-button"
          accessibilityLabel="Créer un nouveau deck"
          accessibilityRole="button">
          <Text style={styles.buttonText}>Créer un Deck</Text>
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
          accessibilityLabel="Lancer une session de révision"
          accessibilityRole="button">
          <Text style={styles.buttonText}>Lancer une Session</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.settingsButton]}
          onPress={() => navigation.navigate('Settings')}
          testID="settings-button"
          accessibilityLabel="Ouvrir les paramètres"
          accessibilityRole="button">
          <Text style={styles.buttonText}>Paramètres</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.engagementButton]}
          onPress={() => navigation.navigate('Engagement')}
          testID="engagement-button"
          accessibilityLabel="Voir mon engagement et mes statistiques"
          accessibilityRole="button">
          <Text style={styles.buttonText}>Mon engagement</Text>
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
