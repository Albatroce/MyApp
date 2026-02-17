import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Card } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { SessionSummaryScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const SessionSummaryScreen: React.FC<SessionSummaryScreenProps> = ({
  navigation,
  route,
}) => {
  const { stats } = route.params;
  const { t } = useTranslation();
  const { again, hard, good, easy, totalCards, timeSpent = 0, failedCardIds = [] } = stats;
  const [showErrors, setShowErrors] = useState(false);
  const [failedCards, setFailedCards] = useState<Card[]>([]);
  // E05-T09: Retroactive note annotation
  const [annotatingCardId, setAnnotatingCardId] = useState<string | null>(null);
  const [annotationText, setAnnotationText] = useState('');

  useEffect(() => {
    // Enregistrer la session pour le streak et mettre à jour les challenges
    const recordSession = async () => {
      try {
        await learningService.recordSession(totalCards, timeSpent, 5); // Minimum 5 cartes pour compter

        // Mettre à jour les challenges actifs
        const challenges = await learningService.getAllChallenges();
        const activeChallenges = challenges.filter(c => c.active && !c.completed);

        for (const challenge of activeChallenges) {
          let progress = challenge.progress;

          if (challenge.type === 'streak') {
            const currentStreak = await learningService.getCurrentStreak();
            progress = currentStreak;
          } else if (challenge.type === 'cards') {
            // Compter les nouvelles cartes stabilisées cette semaine
            const weeklyProgress = await learningService.getWeeklyGoalProgress();
            if (weeklyProgress.type === 'cards') {
              progress = weeklyProgress.progress;
            }
          }

          await learningService.updateChallengeProgress(challenge.id, progress);
        }
      } catch (error) {
        uiLogger.error('Error recording session:', error);
      }
    };
    recordSession();
  }, [totalCards, timeSpent]);

  const loadFailedCards = useCallback(async () => {
    if (failedCardIds.length === 0) return;
    try {
      const cards: Card[] = [];
      for (const cardId of failedCardIds) {
        const card = await learningService.getCardById(cardId);
        if (card) {
          cards.push(card);
        }
      }
      setFailedCards(cards);
    } catch (error) {
      uiLogger.error('Error loading failed cards:', error);
    }
  }, [failedCardIds]);

  const handleShowErrors = useCallback(() => {
    if (!showErrors && failedCards.length === 0) {
      loadFailedCards();
    }
    setShowErrors(prev => !prev);
  }, [showErrors, failedCards.length, loadFailedCards]);

  // E05-T09: Save annotation on a failed card's last review
  const handleSaveAnnotation = useCallback(
    async (cardId: string) => {
      if (!annotationText.trim()) {
        setAnnotatingCardId(null);
        setAnnotationText('');
        return;
      }
      try {
        await learningService.updateReviewNote(cardId, annotationText.trim());
        Alert.alert(t('summary.annotationSavedTitle'), t('summary.annotationSaved'));
        setAnnotatingCardId(null);
        setAnnotationText('');
      } catch (error) {
        uiLogger.error('Error saving annotation:', error);
        Alert.alert(t('common.error'), t('summary.annotationError'));
      }
    },
    [annotationText, t]
  );

  const successRate = totalCards > 0 ? (((good + easy) / totalCards) * 100).toFixed(1) : '0.0';
  const goodPlusEasy = good + easy;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('summary.title')}</Text>

        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>{t('summary.summaryTitle')}</Text>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>{t('summary.cardsReviewed')}</Text>
            <Text style={styles.statValue}>{totalCards}</Text>
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>{t('summary.successRate')}</Text>
            <Text style={styles.statValue}>{successRate}%</Text>
          </View>

          {timeSpent > 0 && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{t('summary.timeSpent')}</Text>
              <Text style={styles.statValue}>{Math.round(timeSpent / 60)} min</Text>
            </View>
          )}

          <View style={styles.ratingsContainer}>
            <View style={[styles.ratingItem, styles.again]}>
              <Text style={styles.ratingCount}>{again}</Text>
              <Text style={styles.ratingLabel}>Again</Text>
            </View>
            <View style={[styles.ratingItem, styles.hard]}>
              <Text style={styles.ratingCount}>{hard}</Text>
              <Text style={styles.ratingLabel}>Hard</Text>
            </View>
            <View style={[styles.ratingItem, styles.good]}>
              <Text style={styles.ratingCount}>{good}</Text>
              <Text style={styles.ratingLabel}>Good</Text>
            </View>
            <View style={[styles.ratingItem, styles.easy]}>
              <Text style={styles.ratingCount}>{easy}</Text>
              <Text style={styles.ratingLabel}>Easy</Text>
            </View>
          </View>

          <View style={styles.successSummary}>
            <Text style={styles.successText}>
              {t('summary.cardsSucceeded', { count: goodPlusEasy, total: totalCards })}
            </Text>
          </View>
        </View>

        {/* E03-9: Voir les erreurs button */}
        {failedCardIds.length > 0 && (
          <TouchableOpacity
            style={styles.errorsButton}
            onPress={handleShowErrors}
            testID="show-errors-button">
            <Text style={styles.errorsButtonText}>
              {showErrors
                ? t('summary.hideErrors')
                : t('summary.showErrors', { count: failedCardIds.length })}
            </Text>
          </TouchableOpacity>
        )}

        {showErrors && failedCards.length > 0 && (
          <FlatList
            data={failedCards}
            keyExtractor={item => item.id}
            style={styles.errorsList}
            testID="errors-list"
            renderItem={({ item }) => (
              <View>
                <TouchableOpacity
                  style={styles.errorCard}
                  onPress={() => navigation.navigate('CardDetail', { cardId: item.id })}
                  testID={`error-card-${item.id}`}>
                  <View style={styles.errorCardHeader}>
                    <View style={styles.errorCardContent}>
                      <Text style={styles.errorQuestion} numberOfLines={2}>
                        {item.question}
                      </Text>
                      <Text style={styles.errorAnswer} numberOfLines={1}>
                        {item.answer}
                      </Text>
                    </View>
                    {/* E05-T09: Annotate button */}
                    <TouchableOpacity
                      style={styles.annotateButton}
                      onPress={() => {
                        setAnnotatingCardId(annotatingCardId === item.id ? null : item.id);
                        setAnnotationText('');
                      }}
                      testID={`annotate-button-${item.id}`}>
                      <Text style={styles.annotateButtonText}>{t('summary.annotate')}</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
                {/* E05-T09: Inline annotation input */}
                {annotatingCardId === item.id && (
                  <View style={styles.annotationContainer} testID={`annotation-input-${item.id}`}>
                    <TextInput
                      style={styles.annotationInput}
                      value={annotationText}
                      onChangeText={setAnnotationText}
                      placeholder={t('summary.annotationPlaceholder')}
                      multiline
                      numberOfLines={2}
                      testID="annotation-text-input"
                    />
                    <View style={styles.annotationActions}>
                      <TouchableOpacity
                        style={styles.annotationCancel}
                        onPress={() => {
                          setAnnotatingCardId(null);
                          setAnnotationText('');
                        }}>
                        <Text style={styles.annotationCancelText}>{t('common.cancel')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.annotationSave}
                        onPress={() => handleSaveAnnotation(item.id)}
                        testID="save-annotation-button">
                        <Text style={styles.annotationSaveText}>{t('common.save')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          />
        )}

        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.buttonText}>{t('summary.backHome')}</Text>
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
    marginBottom: 30,
    color: '#333',
  },
  statsContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statLabel: {
    fontSize: 18,
    color: '#666',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  ratingsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    marginBottom: 20,
  },
  ratingItem: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    minWidth: 70,
  },
  again: { backgroundColor: '#ff3b30' },
  hard: { backgroundColor: '#ff9500' },
  good: { backgroundColor: '#34c759' },
  easy: { backgroundColor: '#007aff' },
  ratingCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  ratingLabel: {
    fontSize: 14,
    color: '#fff',
    marginTop: 5,
  },
  successSummary: {
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  successText: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  errorsButton: {
    backgroundColor: '#ff3b30',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  errorsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorsList: {
    maxHeight: 200,
    marginBottom: 15,
  },
  errorCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#ff3b30',
  },
  errorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorCardContent: {
    flex: 1,
  },
  errorQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  errorAnswer: {
    fontSize: 12,
    color: '#666',
  },
  // E05-T09: Annotation styles
  annotateButton: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    marginLeft: 8,
  },
  annotateButtonText: {
    fontSize: 12,
    color: '#007AFF',
  },
  annotationContainer: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  annotationInput: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 8,
    fontSize: 13,
    minHeight: 40,
    textAlignVertical: 'top' as const,
    marginBottom: 8,
  },
  annotationActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  annotationCancel: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  annotationCancelText: {
    fontSize: 13,
    color: '#999',
  },
  annotationSave: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#007AFF',
    borderRadius: 6,
  },
  annotationSaveText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600' as const,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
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
});
