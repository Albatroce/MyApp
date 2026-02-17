import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import notificationService from '../services/notificationService';
import { Card, Review } from '../types/Learning';
import { fsrs } from '../utils/scheduler';
import { SessionScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

/** Delay before a failed card reappears in session (10-15 cards) */
const RETEST_DELAY_MIN = 10;
const RETEST_DELAY_MAX = 15;

/** Threshold for positive feedback (percentage of good/easy ratings) */
const POSITIVE_FEEDBACK_THRESHOLD = 80;

/** Messages for positive feedback during session - loaded from i18n */
const POSITIVE_MESSAGES_KEYS = [
  'session.positiveMessages.0',
  'session.positiveMessages.1',
  'session.positiveMessages.2',
  'session.positiveMessages.3',
  'session.positiveMessages.4',
];

export const SessionScreen: React.FC<SessionScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [cards, setCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionStats, setSessionStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const [selectedConfidence, setSelectedConfidence] = useState<Review['confidence'] | null>(null);
  const [positiveFeedback, setPositiveFeedback] = useState<string | null>(null);
  const [sessionStartTime] = useState<number>(Date.now());
  const [timeLimit, setTimeLimit] = useState<number | null>(null); // in minutes
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  // E05-T03: Note after failure
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const pendingRating = useRef<'again' | 'hard' | 'good' | 'easy' | null>(null);

  // Track retested cards to avoid infinite loops
  const retriedCardIds = useRef<Set<string>>(new Set());
  // Track failed card IDs for "Voir les erreurs" in summary
  const failedCardIds = useRef<Set<string>>(new Set());
  // E02-T06: Track which card indices are shown in reverse (A→Q)
  const reversedIndices = useRef<Set<number>>(new Set());

  const loadSessionCards = async () => {
    const settings = await learningService.getSettings();

    // E03-T09: Check for saved session state (recovery after interruption)
    const savedState = await learningService.getSessionState();
    if (savedState && Date.now() - savedState.timestamp < 30 * 60 * 1000) {
      // Session state is less than 30 minutes old - offer recovery
      const recoveredCards: Card[] = [];
      for (const cardId of savedState.cardIds) {
        const card = await learningService.getCardById(cardId);
        if (card) recoveredCards.push(card);
      }

      if (recoveredCards.length > 0) {
        Alert.alert(
          t('session.interrupted'),
          t('session.interruptedMessage', { count: recoveredCards.length }),
          [
            {
              text: t('session.newSession'),
              style: 'cancel',
              onPress: async () => {
                await learningService.clearSessionState();
                await startFreshSession(settings);
              },
            },
            {
              text: t('session.resume'),
              onPress: () => {
                setCards(recoveredCards);
                setCurrentIndex(savedState.currentIndex);
                setSessionStats(savedState.stats);
                savedState.failedCardIds.forEach(id => failedCardIds.current.add(id));
                if (settings.defaultSessionMode === 'timeboxed') {
                  const duration = settings.timeboxDuration || 10;
                  setTimeLimit(duration);
                  setRemainingTime(duration * 60);
                }
              },
            },
          ]
        );
        return;
      }
    }

    // No saved state or expired - clear and start fresh
    await learningService.clearSessionState();
    await startFreshSession(settings);
  };

  const startFreshSession = async (
    settings: Awaited<ReturnType<typeof learningService.getSettings>>
  ) => {
    const dueCards = await learningService.getDueCards();
    const newCards = await learningService.getNewCards();

    // Limit new cards
    const limitedNewCards = newCards.slice(0, settings.maxNewPerDay);

    // Combine due cards and new cards
    const baseCards = [...dueCards, ...limitedNewCards];

    // E02-T06: For cards with direction === 'both', add a reversed copy
    const sessionCards: Card[] = [];
    reversedIndices.current.clear();
    for (const card of baseCards) {
      sessionCards.push(card);
      if (card.direction === 'both' && settings.rectoVersoEnabled) {
        reversedIndices.current.add(sessionCards.length); // next index will be reversed
        sessionCards.push({ ...card }); // reversed copy
      }
    }
    setCards(sessionCards);

    // Set time limit if in timeboxed mode (configurable, default 10 minutes)
    if (settings.defaultSessionMode === 'timeboxed') {
      const duration = settings.timeboxDuration || 10;
      setTimeLimit(duration);
      setRemainingTime(duration * 60);
    }
  };

  useEffect(() => {
    loadSessionCards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Timer effect for timeboxed sessions
  useEffect(() => {
    if (timeLimit === null || remainingTime === null) return;

    const timer = setInterval(() => {
      setRemainingTime(prev => {
        if (prev === null || prev <= 0) {
          clearInterval(timer);
          // End session when time is up - clear saved state
          learningService.clearSessionState();
          const finalStats = {
            ...sessionStats,
            totalCards: currentIndex,
            failedCardIds: Array.from(failedCardIds.current),
          };
          navigation.navigate('SessionSummary', { stats: finalStats });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLimit, remainingTime, sessionStats, currentIndex, navigation]);

  /**
   * Check if we should show positive feedback based on recent performance
   * Shows feedback after every 5 cards if success rate >= 80%
   */
  const checkPositiveFeedback = useCallback(
    (stats: typeof sessionStats) => {
      const total = stats.again + stats.hard + stats.good + stats.easy;
      if (total > 0 && total % 5 === 0) {
        const successRate = ((stats.good + stats.easy) / total) * 100;
        if (successRate >= POSITIVE_FEEDBACK_THRESHOLD) {
          const key =
            POSITIVE_MESSAGES_KEYS[Math.floor(Math.random() * POSITIVE_MESSAGES_KEYS.length)];
          setPositiveFeedback(t(key));
          // Clear feedback after 2 seconds
          setTimeout(() => setPositiveFeedback(null), 2000);
        }
      }
    },
    [t]
  );

  /**
   * Inserts a failed card back into the session at a random position
   * between RETEST_DELAY_MIN and RETEST_DELAY_MAX cards ahead
   */
  const scheduleRetest = useCallback(
    (card: Card) => {
      // Don't retest if already retested once
      if (retriedCardIds.current.has(card.id)) return;

      retriedCardIds.current.add(card.id);

      setCards(prevCards => {
        const delay =
          RETEST_DELAY_MIN + Math.floor(Math.random() * (RETEST_DELAY_MAX - RETEST_DELAY_MIN + 1));
        const insertIndex = Math.min(currentIndex + delay, prevCards.length);

        // Create a copy of the card for retest
        const retestCard = { ...card };

        // Insert the card at the calculated position
        const newCards = [...prevCards];
        newCards.splice(insertIndex, 0, retestCard);
        return newCards;
      });
    },
    [currentIndex]
  );

  /**
   * Core rating logic: updates card, creates review, advances session
   */
  const processRating = useCallback(
    async (rating: 'again' | 'hard' | 'good' | 'easy', notes?: string) => {
      if (!cards[currentIndex]) return;

      const card = cards[currentIndex];

      // Update stats
      const newStats = { ...sessionStats, [rating]: sessionStats[rating] + 1 };
      setSessionStats(newStats);

      // Check for positive feedback after every 5 cards
      checkPositiveFeedback(newStats);

      const { newStability, newDifficulty, interval, newStatus } = fsrs.updateParameters(
        card.stability,
        card.difficulty,
        rating,
        card.interval
      );
      const nextDue = fsrs.getNextDueDate(interval);

      await learningService.updateCard(card.id, {
        stability: newStability,
        difficulty: newDifficulty,
        interval,
        nextDue,
        status: newStatus,
      });

      // Create review log with confidence and optional note
      await learningService.createReview({
        cardId: card.id,
        date: new Date().toISOString(),
        rating,
        confidence: selectedConfidence || undefined,
        notes: notes || undefined,
      });

      // E03-6/E05-4: Schedule retest for failed cards
      if (rating === 'again') {
        failedCardIds.current.add(card.id);
        scheduleRetest(card);
      }

      // Reset state for next card
      setSelectedConfidence(null);
      setShowNoteInput(false);
      setReviewNote('');

      // Move to next card or end session
      if (currentIndex < cards.length - 1) {
        const nextIndex = currentIndex + 1;
        setCurrentIndex(nextIndex);
        setShowAnswer(false);

        // E03-T09: Save session state for recovery
        await learningService.saveSessionState({
          cardIds: cards.map(c => c.id),
          currentIndex: nextIndex,
          stats: newStats,
          timestamp: Date.now(),
          failedCardIds: Array.from(failedCardIds.current),
        });
      } else {
        // Session complete - clear saved state
        await learningService.clearSessionState();

        const sessionTime = Math.floor((Date.now() - sessionStartTime) / 1000);
        const finalStats = {
          ...newStats,
          totalCards: cards.length,
          timeSpent: sessionTime,
          failedCardIds: Array.from(failedCardIds.current),
        };

        const settings = await learningService.getSettings();
        if (settings.notificationSettings?.noTestFor36h.enabled) {
          notificationService.resetInactivityTimer(
            settings.notificationSettings.noTestFor36h.interval || 36
          );
        }

        navigation.navigate('SessionSummary', { stats: finalStats });
      }
    },
    [
      cards,
      currentIndex,
      sessionStats,
      navigation,
      selectedConfidence,
      checkPositiveFeedback,
      scheduleRetest,
      sessionStartTime,
    ]
  );

  const handleRating = useCallback(
    async (rating: 'again' | 'hard' | 'good' | 'easy') => {
      // E05-T08: Confidence alert - warn if low confidence but good/easy rating
      if (selectedConfidence === 'low' && (rating === 'good' || rating === 'easy')) {
        const ratingLabel = rating === 'good' ? 'Good' : 'Easy';
        Alert.alert(
          t('session.confidenceAlertTitle'),
          t('session.confidenceAlert', { rating: ratingLabel }),
          [
            { text: t('session.confidenceAlertModify'), style: 'cancel' },
            { text: t('common.confirm'), onPress: () => processRating(rating) },
          ]
        );
        return;
      }

      // E05-T03: Show note input for 'again' ratings
      if (rating === 'again') {
        setShowNoteInput(true);
        pendingRating.current = rating;
        return;
      }

      await processRating(rating);
    },
    [selectedConfidence, processRating, t]
  );

  // E05-T03: Submit note and process the pending 'again' rating
  const handleSubmitNote = useCallback(async () => {
    const rating = pendingRating.current;
    if (rating) {
      await processRating(rating, reviewNote || undefined);
      pendingRating.current = null;
    }
  }, [processRating, reviewNote]);

  /**
   * E03-7: Skip/Pass a card - doesn't count as reviewed, returns next session
   */
  const handleSkip = useCallback(async () => {
    if (!cards[currentIndex]) return;

    // Simply move to next card without recording review
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
      setSelectedConfidence(null);
    } else {
      // End session - clear saved state
      await learningService.clearSessionState();
      const sessionTime = Math.floor((Date.now() - sessionStartTime) / 1000);
      const finalStats = {
        ...sessionStats,
        totalCards: cards.length,
        timeSpent: sessionTime,
        failedCardIds: Array.from(failedCardIds.current),
      };
      navigation.navigate('SessionSummary', { stats: finalStats });
    }
  }, [cards, currentIndex, sessionStats, navigation, sessionStartTime]);

  const handleRevealAnswer = useCallback(() => {
    setShowAnswer(true);
  }, []);

  if (cards.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content} testID="session-screen-empty">
          <Text style={styles.title} testID="no-cards-message">
            {t('session.noCards')}
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.goBack()}
            testID="back-button">
            <Text style={styles.buttonText}>{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentCard = cards[currentIndex];
  // E02-T06: Determine if current card is shown reversed
  const isReversed = reversedIndices.current.has(currentIndex);
  const displayQuestion = isReversed ? currentCard.answer : currentCard.question;
  const displayAnswer = isReversed ? currentCard.question : currentCard.answer;

  // Format remaining time as MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content} testID="session-screen">
        {/* Header with progress and timer */}
        <View style={styles.header}>
          <Text style={styles.progress} testID="session-progress">
            {currentIndex + 1} / {cards.length}
          </Text>
          {remainingTime !== null && (
            <Text
              style={[styles.timer, remainingTime < 60 && styles.timerWarning]}
              testID="session-timer">
              ⏱ {formatTime(remainingTime)}
            </Text>
          )}
        </View>

        {/* E03-T05: Visual progress bar */}
        <View style={styles.progressBar} testID="session-progress-bar">
          <View
            style={[
              styles.progressFill,
              { width: `${cards.length > 0 ? ((currentIndex + 1) / cards.length) * 100 : 0}%` },
            ]}
          />
        </View>

        {/* Positive feedback overlay */}
        {positiveFeedback && (
          <View style={styles.feedbackOverlay} testID="positive-feedback">
            <Text style={styles.feedbackText}>{positiveFeedback}</Text>
          </View>
        )}

        <View style={styles.card} testID="flashcard">
          <Text style={styles.question} testID="card-question">
            {displayQuestion}
          </Text>
          {isReversed && <Text style={styles.reversedIndicator}>{t('session.reversed')}</Text>}

          {showAnswer ? (
            <>
              <Text style={styles.answer} testID="card-answer">
                {displayAnswer}
              </Text>

              {/* E05-2: Confidence selector */}
              <View style={styles.confidenceContainer} testID="confidence-selector">
                <Text style={styles.confidenceLabel}>{t('session.confidence')}</Text>
                <View style={styles.confidenceButtons}>
                  <TouchableOpacity
                    style={[
                      styles.confidenceButton,
                      selectedConfidence === 'low' && styles.confidenceSelected,
                    ]}
                    onPress={() => setSelectedConfidence('low')}
                    testID="confidence-low">
                    <Text style={styles.confidenceButtonText}>{t('session.confidenceLow')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.confidenceButton,
                      selectedConfidence === 'medium' && styles.confidenceSelected,
                    ]}
                    onPress={() => setSelectedConfidence('medium')}
                    testID="confidence-medium">
                    <Text style={styles.confidenceButtonText}>{t('session.confidenceMedium')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.confidenceButton,
                      selectedConfidence === 'high' && styles.confidenceSelected,
                    ]}
                    onPress={() => setSelectedConfidence('high')}
                    testID="confidence-high">
                    <Text style={styles.confidenceButtonText}>{t('session.confidenceHigh')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.buttons} testID="rating-buttons" accessibilityRole="toolbar">
                <TouchableOpacity
                  style={[styles.ratingButton, styles.again]}
                  onPress={() => handleRating('again')}
                  testID="rating-again"
                  accessibilityLabel={t('session.againA11y')}
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Again</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.hard]}
                  onPress={() => handleRating('hard')}
                  testID="rating-hard"
                  accessibilityLabel={t('session.hardA11y')}
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Hard</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.good]}
                  onPress={() => handleRating('good')}
                  testID="rating-good"
                  accessibilityLabel={t('session.goodA11y')}
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Good</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.easy]}
                  onPress={() => handleRating('easy')}
                  testID="rating-easy"
                  accessibilityLabel={t('session.easyA11y')}
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Easy</Text>
                </TouchableOpacity>
              </View>

              {/* E05-T03: Note input after 'again' rating */}
              {showNoteInput && (
                <View style={styles.noteContainer} testID="note-input-container">
                  <Text style={styles.noteLabel}>{t('session.noteLabel')}</Text>
                  <TextInput
                    style={styles.noteInput}
                    value={reviewNote}
                    onChangeText={setReviewNote}
                    placeholder={t('session.notePlaceholder')}
                    multiline
                    numberOfLines={2}
                    testID="review-note-input"
                  />
                  <TouchableOpacity
                    style={styles.noteSubmitButton}
                    onPress={handleSubmitNote}
                    testID="submit-note-button">
                    <Text style={styles.noteSubmitText}>
                      {reviewNote.trim() ? t('session.submitNote') : t('session.continueWithout')}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* E05-T04: Mark as leech manually */}
              {!showNoteInput && (
                <TouchableOpacity
                  style={styles.markLeechButton}
                  onPress={async () => {
                    if (!cards[currentIndex]) return;
                    await learningService.updateCard(cards[currentIndex].id, { status: 'leech' });
                    Alert.alert(t('session.markedLeech'), t('session.markedLeechMessage'));
                  }}
                  testID="mark-leech-button">
                  <Text style={styles.markLeechText}>{t('session.markLeech')}</Text>
                </TouchableOpacity>
              )}

              {/* E03-7: Skip button */}
              {!showNoteInput && (
                <TouchableOpacity
                  style={styles.skipButton}
                  onPress={handleSkip}
                  testID="skip-button"
                  accessibilityLabel={t('session.skipA11y')}
                  accessibilityRole="button">
                  <Text style={styles.skipText}>{t('session.skip')}</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <TouchableOpacity
              style={styles.revealButton}
              onPress={handleRevealAnswer}
              testID="reveal-answer-button"
              accessibilityLabel={t('session.revealA11y')}
              accessibilityRole="button">
              <Text style={styles.revealText}>{t('session.revealAnswer')}</Text>
            </TouchableOpacity>
          )}
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  progress: {
    fontSize: 18,
    color: '#666',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#eee',
    borderRadius: 3,
    overflow: 'hidden' as const,
    marginBottom: 15,
  },
  progressFill: {
    height: '100%' as const,
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  timer: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '600',
  },
  timerWarning: {
    color: '#ff3b30',
  },
  feedbackOverlay: {
    position: 'absolute',
    top: 80,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(52, 199, 89, 0.95)',
    padding: 15,
    borderRadius: 10,
    zIndex: 100,
    alignItems: 'center',
  },
  feedbackText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  question: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  answer: {
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
  },
  revealButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  revealText: {
    color: '#fff',
    fontSize: 18,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ratingButton: {
    padding: 10,
    borderRadius: 5,
    minWidth: 70,
    alignItems: 'center',
  },
  again: { backgroundColor: '#ff3b30' },
  hard: { backgroundColor: '#ff9500' },
  good: { backgroundColor: '#34c759' },
  easy: { backgroundColor: '#007AFF' },
  ratingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
  },
  // Confidence selector styles
  confidenceContainer: {
    marginBottom: 20,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  confidenceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  confidenceButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  confidenceButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
  },
  confidenceSelected: {
    backgroundColor: '#007AFF',
  },
  confidenceButtonText: {
    fontSize: 14,
    color: '#333',
  },
  // Skip button styles
  skipButton: {
    marginTop: 15,
    padding: 10,
    alignItems: 'center',
  },
  skipText: {
    fontSize: 14,
    color: '#999',
    textDecorationLine: 'underline',
  },
  // E05-T03: Note input styles
  noteContainer: {
    marginTop: 15,
    padding: 12,
    backgroundColor: '#fff3e0',
    borderRadius: 8,
  },
  noteLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    minHeight: 50,
    textAlignVertical: 'top' as const,
    marginBottom: 10,
  },
  noteSubmitButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center' as const,
  },
  noteSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600' as const,
  },
  // E02-T06: Reversed card indicator
  reversedIndicator: {
    fontSize: 12,
    color: '#5856d6',
    textAlign: 'center' as const,
    marginBottom: 10,
    fontStyle: 'italic' as const,
  },
  // E05-T04: Mark as leech button
  markLeechButton: {
    marginTop: 10,
    padding: 8,
    alignItems: 'center' as const,
  },
  markLeechText: {
    fontSize: 13,
    color: '#ff3b30',
  },
});
