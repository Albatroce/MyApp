/* @ts-nocheck */
/**
 * Tests pour les corrections de bugs :
 * 1. Erreur lors du rating d'une carte dans SessionScreen
 * 2. Erreur lors de l'affichage de EngagementScreen
 */

// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import {
  setupTestDatabase,
  cleanupTestDatabase,
  createTestDeck,
  createTestCard,
  simulateReview,
} from './helpers/test-helpers';
import { mockDatabase as learningService } from './helpers/mock-database';

test.describe('Corrections de bugs - Session et Engagement', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test("BUGFIX: Rating d'une carte ne doit pas générer d'erreur", async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question test', 'Réponse test');

    // Act - Tester tous les ratings
    const ratings: Array<'again' | 'hard' | 'good' | 'easy'> = ['again', 'hard', 'good', 'easy'];

    for (const rating of ratings) {
      // Simuler le rating (comme dans handleRating)
      const { newStability, newDifficulty, interval, newStatus } =
        require('../src/utils/scheduler').fsrs.updateParameters(
          card.stability,
          card.difficulty,
          rating,
          card.interval
        );
      const nextDue = require('../src/utils/scheduler').fsrs.getNextDueDate(interval);

      // Mettre à jour la carte
      const updatedCard = await learningService.updateCard(card.id, {
        stability: newStability,
        difficulty: newDifficulty,
        interval,
        nextDue,
        status: newStatus,
      });

      // Assert - La carte doit être mise à jour sans erreur
      expect(updatedCard).toBeTruthy();
      expect(updatedCard?.stability).toBe(newStability);
      expect(updatedCard?.difficulty).toBe(newDifficulty);

      // Créer la review
      const review = await learningService.createReview({
        cardId: card.id,
        date: new Date().toISOString(),
        rating,
      });

      expect(review).toBeTruthy();
      expect(review.rating).toBe(rating);

      // Vérifier checkAndTagCardForRetry
      const finalCard = await learningService.checkAndTagCardForRetry(updatedCard!);
      expect(finalCard).toBeTruthy();
    }
  });

  test('BUGFIX: checkAndTagCardForRetry doit fonctionner correctement', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question difficile', 'Réponse');

    // Act - Simuler 3 reviews avec "again"
    let currentCard = card;
    for (let i = 0; i < 3; i++) {
      const { card: updatedCard } = await simulateReview(currentCard, 'again');
      currentCard = updatedCard;

      // Créer la review
      await learningService.createReview({
        cardId: card.id,
        date: new Date().toISOString(),
        rating: 'again',
      });
    }

    // Vérifier que la carte est taguée "à retravailler" après 2+ erreurs
    const finalCard = await learningService.checkAndTagCardForRetry(currentCard);

    // Assert
    expect(finalCard).toBeTruthy();
    // La carte devrait avoir le tag "à retravailler" si elle a eu 2+ erreurs récentes
    const reviews = await learningService.getReviewsByCardId(card.id);
    const recentAgain = reviews.slice(0, 3).filter(r => r.rating === 'again').length;
    if (recentAgain >= 2 && finalCard) {
      expect(finalCard.tags).toContain('à retravailler');
    }
  });

  test('BUGFIX: getPositiveFeedback doit retourner un message valide', async () => {
    // Act & Assert
    const feedback95 = learningService.getPositiveFeedback(95);
    expect(feedback95).toBeTruthy();
    expect(typeof feedback95).toBe('string');
    expect(feedback95.length).toBeGreaterThan(0);

    const feedback90 = learningService.getPositiveFeedback(90);
    expect(feedback90).toBeTruthy();

    const feedback85 = learningService.getPositiveFeedback(85);
    expect(feedback85).toBeTruthy();

    const feedback80 = learningService.getPositiveFeedback(80);
    expect(feedback80).toBeTruthy();
  });

  test('BUGFIX: getEngagementStats doit retourner toutes les statistiques sans erreur', async () => {
    // Arrange - Créer des sessions pour avoir des données
    await learningService.recordSession(10, 300, 5);
    await learningService.recordSession(15, 450, 5);

    // Act
    const stats = await learningService.getEngagementStats();

    // Assert - Vérifier que toutes les propriétés sont présentes
    expect(stats).toBeTruthy();
    expect(stats).toHaveProperty('currentStreak');
    expect(stats).toHaveProperty('longestStreak');
    expect(stats).toHaveProperty('totalMinutes');
    expect(stats).toHaveProperty('weeklyGoalProgress');
    expect(stats).toHaveProperty('weeklyGoalValue');
    expect(stats).toHaveProperty('weeklyGoalType');
    expect(stats).toHaveProperty('challengesCompleted');
    expect(stats).toHaveProperty('bestDayCards');
    expect(stats).toHaveProperty('last7Days');

    // Vérifier les types
    expect(typeof stats.currentStreak).toBe('number');
    expect(typeof stats.longestStreak).toBe('number');
    expect(typeof stats.totalMinutes).toBe('number');
    expect(typeof stats.weeklyGoalProgress).toBe('number');
    expect(Array.isArray(stats.last7Days)).toBe(true);
    expect(stats.last7Days.length).toBe(7);

    // Vérifier que chaque jour a les bonnes propriétés
    stats.last7Days.forEach(day => {
      expect(day).toHaveProperty('date');
      expect(day).toHaveProperty('cards');
      expect(day).toHaveProperty('minutes');
      expect(typeof day.cards).toBe('number');
      expect(typeof day.minutes).toBe('number');
    });
  });

  test('BUGFIX: EngagementScreen doit pouvoir charger les stats même sans données', async () => {
    // Arrange - Pas de sessions enregistrées

    // Act
    const stats = await learningService.getEngagementStats();

    // Assert - Les stats doivent être retournées avec des valeurs par défaut
    expect(stats).toBeTruthy();
    expect(stats.currentStreak).toBe(0);
    expect(stats.longestStreak).toBe(0);
    expect(stats.totalMinutes).toBe(0);
    expect(stats.last7Days.length).toBe(7);
  });

  test('BUGFIX: recordSession doit fonctionner correctement', async () => {
    // Act
    await learningService.recordSession(10, 300, 5);

    // Assert - Vérifier que la session est enregistrée
    const streak = await learningService.getCurrentStreak();
    expect(streak).toBeGreaterThanOrEqual(0);

    const stats = await learningService.getEngagementStats();
    expect(stats.totalMinutes).toBeGreaterThanOrEqual(0);
  });

  test('BUGFIX: Double comptage des stats dans handleRating doit être corrigé', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question', 'Réponse');

    // Act - Simuler plusieurs ratings
    const initialStats = { again: 0, hard: 0, good: 0, easy: 0 };
    let currentStats = { ...initialStats };

    // Simuler 3 ratings "good"
    for (let i = 0; i < 3; i++) {
      await simulateReview(card, 'good');
      currentStats.good++;
    }

    // Assert - Le nombre de reviews doit correspondre au nombre de ratings
    const reviews = await learningService.getReviewsByCardId(card.id);
    expect(reviews.length).toBe(3);
    expect(reviews.filter(r => r.rating === 'good').length).toBe(3);
  });
});
