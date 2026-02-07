import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import learningService from '../services/learningService';
import { Card } from '../types/Learning';
import { fsrs } from '../utils/scheduler';
import { SessionScreenProps } from '../navigation/types';

export const SessionScreen: React.FC<SessionScreenProps> = ({ navigation }) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionStats, setSessionStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 });

  const loadSessionCards = async () => {
    const settings = await learningService.getSettings();
    const dueCards = await learningService.getDueCards();
    const newCards = await learningService.getNewCards();

    // Limit new cards
    const limitedNewCards = newCards.slice(0, settings.maxNewPerDay);

    // Combine and shuffle due cards first, then new
    const sessionCards = [...dueCards, ...limitedNewCards];
    setCards(sessionCards);
  };

  useEffect(() => {
    loadSessionCards();
  }, []);

  const handleRating = useCallback(
    async (rating: 'again' | 'hard' | 'good' | 'easy') => {
      if (!cards[currentIndex]) return;

      const card = cards[currentIndex];

      // Update stats
      setSessionStats(prev => ({ ...prev, [rating]: prev[rating] + 1 }));

      // US: Mettre à jour stabilité S et difficulté D
      // US: Calculer l'intervalle optimal via FSRS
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

      // US: Suivre l'historique de review par carte
      // Create review log
      await learningService.createReview({
        cardId: card.id,
        date: new Date().toISOString(),
        rating,
      });

      // Move to next card or end session
      if (currentIndex < cards.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setShowAnswer(false);
      } else {
        // End session - navigate to summary
        const finalStats = {
          ...sessionStats,
          [rating]: sessionStats[rating] + 1,
          totalCards: cards.length,
        };
        navigation.navigate('SessionSummary', { stats: finalStats });
      }
    },
    [cards, currentIndex, sessionStats, navigation]
  );

  const handleRevealAnswer = useCallback(() => {
    setShowAnswer(true);
  }, []);

  if (cards.length === 0) {
    return (
      <SafeAreaView style={styles.container} testID="session-screen-empty">
        <View style={styles.content}>
          <Text style={styles.title} testID="no-cards-message">
            Aucune carte à réviser
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.goBack()}
            testID="back-button">
            <Text style={styles.buttonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentCard = cards[currentIndex];

  return (
    <SafeAreaView style={styles.container} testID="session-screen">
      <View style={styles.content}>
        <Text style={styles.progress} testID="session-progress">
          {currentIndex + 1} / {cards.length}
        </Text>

        <View style={styles.card} testID="flashcard">
          <Text style={styles.question} testID="card-question">
            {currentCard.question}
          </Text>

          {showAnswer ? (
            <>
              <Text style={styles.answer} testID="card-answer">
                {currentCard.answer}
              </Text>
              <View style={styles.buttons} testID="rating-buttons" accessibilityRole="toolbar">
                <TouchableOpacity
                  style={[styles.ratingButton, styles.again]}
                  onPress={() => handleRating('again')}
                  testID="rating-again"
                  accessibilityLabel="À revoir - Je ne connaissais pas la réponse"
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Again</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.hard]}
                  onPress={() => handleRating('hard')}
                  testID="rating-hard"
                  accessibilityLabel="Difficile - J'ai eu du mal à me souvenir"
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Hard</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.good]}
                  onPress={() => handleRating('good')}
                  testID="rating-good"
                  accessibilityLabel="Bien - Je me suis souvenu correctement"
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Good</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ratingButton, styles.easy]}
                  onPress={() => handleRating('easy')}
                  testID="rating-easy"
                  accessibilityLabel="Facile - C'était très simple"
                  accessibilityRole="button">
                  <Text style={styles.ratingText}>Easy</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <TouchableOpacity
              style={styles.revealButton}
              onPress={handleRevealAnswer}
              testID="reveal-answer-button"
              accessibilityLabel="Afficher la réponse de la carte"
              accessibilityRole="button">
              <Text style={styles.revealText}>Afficher la réponse</Text>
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
  progress: {
    textAlign: 'center',
    fontSize: 18,
    marginBottom: 20,
    color: '#666',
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
});
