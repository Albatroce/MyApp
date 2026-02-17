import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Card, Deck } from '../types/Learning';
import { LeechesScreenProps } from '../navigation/types';
import { fsrs } from '../utils/scheduler';
import { useTranslation } from 'react-i18next';

interface LeechCardWithDeck extends Card {
  deckName: string;
  recallProbability: number;
}

export const LeechesScreen: React.FC<LeechesScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [leechCards, setLeechCards] = useState<LeechCardWithDeck[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  const loadLeechCards = useCallback(async () => {
    try {
      const allDecks = await learningService.getAllDecks();
      setDecks(allDecks);

      const deckMap = new Map<string, string>();
      allDecks.forEach(deck => deckMap.set(deck.id, deck.name));

      // Fetch all cards and filter leeches
      const allLeechCards: LeechCardWithDeck[] = [];

      for (const deck of allDecks) {
        if (selectedDeckId && deck.id !== selectedDeckId) continue;

        const cards = await learningService.getCardsByDeckId(deck.id);
        const leeches = cards.filter(card => card.status === 'leech');

        leeches.forEach(card => {
          allLeechCards.push({
            ...card,
            deckName: deck.name,
            recallProbability: fsrs.calculateRecallProbability(card.stability, card.nextDue),
          });
        });
      }

      // Sort by recall probability (lowest first - most problematic)
      allLeechCards.sort((a, b) => a.recallProbability - b.recallProbability);

      setLeechCards(allLeechCards);
    } catch {
      Alert.alert(t('common.error'), t('leeches.loadError'));
    }
  }, [selectedDeckId, t]);

  useEffect(() => {
    loadLeechCards();
  }, [loadLeechCards]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadLeechCards();
    setRefreshing(false);
  }, [loadLeechCards]);

  /**
   * Reintegrate a leech card back to learning status
   */
  const handleReintegrate = useCallback(
    async (card: LeechCardWithDeck) => {
      Alert.alert(t('leeches.reintegrateTitle'), t('leeches.reintegrateConfirm'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('leeches.reintegrateAction'),
          onPress: async () => {
            try {
              // Reset FSRS parameters and change status to learning
              const fsrsParams = fsrs.initializeCard();
              await learningService.updateCard(card.id, {
                status: 'learning',
                stability: fsrsParams.stability,
                difficulty: fsrsParams.difficulty,
                interval: fsrsParams.interval,
                nextDue: fsrsParams.nextDue,
              });
              await loadLeechCards();
              Alert.alert(t('common.success'), t('leeches.reintegrateSuccess'));
            } catch {
              Alert.alert(t('common.error'), t('leeches.reintegrateError'));
            }
          },
        },
      ]);
    },
    [loadLeechCards, t]
  );

  /**
   * Navigate to edit card screen
   */
  const handleEdit = useCallback(
    (card: LeechCardWithDeck) => {
      navigation.navigate('EditCard', { cardId: card.id, deckId: card.deckId });
    },
    [navigation]
  );

  /**
   * Duplicate a card (to create a simpler version)
   */
  const handleDuplicate = useCallback(
    async (card: LeechCardWithDeck) => {
      try {
        await learningService.duplicateCard(card.id);
        await loadLeechCards();
        Alert.alert(t('common.success'), t('leeches.duplicateSuccess'));
      } catch {
        Alert.alert(t('common.error'), t('leeches.duplicateError'));
      }
    },
    [loadLeechCards, t]
  );

  /**
   * Toggle card expansion to show suggestions
   */
  const toggleExpand = useCallback((cardId: string) => {
    setExpandedCardId(prev => (prev === cardId ? null : cardId));
  }, []);

  const renderLeechCard = ({ item: card }: { item: LeechCardWithDeck }) => {
    const isExpanded = expandedCardId === card.id;
    const probabilityColor =
      card.recallProbability < 0.3
        ? '#ff3b30'
        : card.recallProbability < 0.6
        ? '#ff9500'
        : '#34c759';

    return (
      <TouchableOpacity
        style={styles.cardContainer}
        onPress={() => toggleExpand(card.id)}
        testID={`leech-card-${card.id}`}>
        <View style={styles.cardHeader}>
          <View style={styles.cardInfo}>
            <Text style={styles.deckName}>{card.deckName}</Text>
            <View style={[styles.probabilityBadge, { backgroundColor: probabilityColor }]}>
              <Text style={styles.probabilityText}>
                P: {Math.round(card.recallProbability * 100)}%
              </Text>
            </View>
          </View>
          <Text style={styles.leechBadge}>🔴 Leech</Text>
        </View>

        <Text style={styles.question} numberOfLines={isExpanded ? undefined : 2}>
          {card.question}
        </Text>
        <Text style={styles.answer} numberOfLines={isExpanded ? undefined : 2}>
          {card.answer}
        </Text>

        {isExpanded && (
          <View style={styles.expandedSection}>
            {/* E05-6: Suggestions info-bulle */}
            <View style={styles.suggestionsContainer} testID="leech-suggestions">
              <Text style={styles.suggestionsTitle}>{'💡 ' + t('leeches.suggestionsTitle')}</Text>
              {[
                t('leeches.suggestion1'),
                t('leeches.suggestion2'),
                t('leeches.suggestion3'),
                t('leeches.suggestion4'),
                t('leeches.suggestion5'),
              ].map((suggestion, index) => (
                <Text key={index} style={styles.suggestionText}>
                  • {suggestion}
                </Text>
              ))}
            </View>

            {/* Card stats */}
            <View style={styles.statsContainer}>
              <Text style={styles.statText}>
                {t('leeches.stabilityLabel', { value: card.stability.toFixed(2) })}
              </Text>
              <Text style={styles.statText}>
                {t('leeches.difficultyLabel', { value: card.difficulty.toFixed(2) })}
              </Text>
              <Text style={styles.statText}>
                {t('leeches.intervalLabel', { value: card.interval })}
              </Text>
            </View>

            {/* Action buttons */}
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={[styles.actionButton, styles.editButton]}
                onPress={() => handleEdit(card)}
                testID={`edit-leech-${card.id}`}>
                <Text style={styles.actionButtonText}>{t('leeches.editButton')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.duplicateButton]}
                onPress={() => handleDuplicate(card)}
                testID={`duplicate-leech-${card.id}`}>
                <Text style={styles.actionButtonText}>{t('leeches.duplicateButton')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.reintegrateButton]}
                onPress={() => handleReintegrate(card)}
                testID={`reintegrate-leech-${card.id}`}>
                <Text style={styles.actionButtonText}>{t('leeches.reintegrateButton')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content} testID="leeches-screen">
        <Text style={styles.title}>{t('leeches.title')}</Text>
        <Text style={styles.subtitle}>{t('leeches.subtitle', { count: leechCards.length })}</Text>

        {/* Deck filter */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterButton, !selectedDeckId && styles.filterButtonActive]}
            onPress={() => setSelectedDeckId(null)}
            testID="filter-all">
            <Text style={[styles.filterText, !selectedDeckId && styles.filterTextActive]}>
              {t('leeches.all')}
            </Text>
          </TouchableOpacity>
          {decks.map(deck => (
            <TouchableOpacity
              key={deck.id}
              style={[styles.filterButton, selectedDeckId === deck.id && styles.filterButtonActive]}
              onPress={() => setSelectedDeckId(deck.id)}
              testID={`filter-deck-${deck.id}`}>
              <Text
                style={[styles.filterText, selectedDeckId === deck.id && styles.filterTextActive]}>
                {deck.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {leechCards.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyText}>{t('leeches.empty')}</Text>
            <Text style={styles.emptySubtext}>{t('leeches.emptySubtext')}</Text>
          </View>
        ) : (
          <FlatList
            data={leechCards}
            renderItem={renderLeechCard}
            keyExtractor={item => item.id}
            style={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            testID="leeches-list"
          />
        )}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          testID="back-button">
          <Text style={styles.backButtonText}>{t('common.back')}</Text>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: '#e0e0e0',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 12,
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  cardContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#ff3b30',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deckName: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  probabilityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  probabilityText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
  },
  leechBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  answer: {
    fontSize: 14,
    color: '#666',
  },
  expandedSection: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  suggestionsContainer: {
    backgroundColor: '#fff9e6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#996600',
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    paddingVertical: 8,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  statText: {
    fontSize: 11,
    color: '#666',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#007AFF',
  },
  duplicateButton: {
    backgroundColor: '#ff9500',
  },
  reintegrateButton: {
    backgroundColor: '#34c759',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  backButton: {
    marginTop: 15,
    padding: 15,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
