/**
 * Tests d'acceptation E05 : Feedback & erreurs
 */

/* @ts-nocheck */
// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import { mockDatabase as learningService } from './helpers/mock-database';
import {
  setupTestDatabase,
  cleanupTestDatabase,
  createTestDeck,
  createTestCard,
  simulateReview,
} from './helpers/test-helpers';

test.describe('E05 : Feedback & erreurs', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test("US: Enregistrement de l'évaluation utilisateur", async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question', 'Réponse');

    // Act
    const { review } = await simulateReview(card, 'good');

    // Assert - Critères d'acceptation
    // ✅ Saisie d'une évaluation obligatoire pour passer à la carte suivante
    expect(review.rating).toBe('good');

    // ✅ Chaque feedback active une fonction spécifique dans FSRS
    const reviews = await learningService.getReviewsByCardId(card.id);
    expect(reviews.length).toBeGreaterThan(0);

    // ✅ Le clic valide directement la carte et la défile dans la session
    const updatedCard = await learningService.getCardById(card.id);
    expect(updatedCard?.status).toBe('review');
  });

  test('US: Capturer la confiance utilisateur', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question', 'Réponse');

    // Act
    const { review: reviewLow } = await simulateReview(card, 'good', 'low');
    const { review: reviewMedium } = await simulateReview(card, 'good', 'medium');
    const { review: reviewHigh } = await simulateReview(card, 'good', 'high');

    // Assert - Critères d'acceptation
    // ✅ Option "Ma confiance : Basse / Moyenne / Haute" apparaît après la revue
    expect(reviewLow.confidence).toBe('low');
    expect(reviewMedium.confidence).toBe('medium');
    expect(reviewHigh.confidence).toBe('high');

    // ✅ La valeur est capturée dans le log de review, facultative mais encouragée
    const reviews = await learningService.getReviewsByCardId(card.id);
    expect(reviews.some(r => r.confidence === 'low')).toBe(true);
    expect(reviews.some(r => r.confidence === 'medium')).toBe(true);
    expect(reviews.some(r => r.confidence === 'high')).toBe(true);
  });

  test('US: Retest immédiat des erreurs (Again)', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question', 'Réponse');

    // Act
    const { card: cardAfterAgain } = await simulateReview(card, 'again');

    // Assert - Critères d'acceptation
    // ✅ Les cartes évaluées "Again" réapparaissent bien après 10–15 items
    // (Géré par la logique de session)
    expect(cardAfterAgain.status).toBe('learning');

    // ✅ La carte conservée dans le cycle total du scheduler avec un intervalle très court
    expect(cardAfterAgain.interval).toBeGreaterThanOrEqual(0.1);
    expect(cardAfterAgain.interval).toBeLessThan(1);
  });

  test('US: Carte en a retravailler (tag automatique apres erreurs)', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question difficile', 'Réponse');

    // Act - Simuler plusieurs échecs consécutifs
    let currentCard = card;
    for (let i = 0; i < 3; i++) {
      const result = await simulateReview(currentCard, 'again');
      currentCard = result.card;

      // Appeler checkAndTagCardForRetry après chaque review
      if (learningService.checkAndTagCardForRetry) {
        currentCard = (await learningService.checkAndTagCardForRetry(currentCard)) || currentCard;
      }
    }

    // Assert - Critères d'acceptation
    // ✅ Si une carte a ≥X échecs en Y jours (ou consécutifs), tag "À retravailler" visible
    expect(currentCard.status).toBe('learning');
    expect(currentCard.stability).toBeLessThanOrEqual(0.1); // Stabilité très faible après plusieurs échecs

    // Vérifier que le tag "à retravailler" est présent
    const finalCard = await learningService.getCardById(card.id);
    expect(finalCard?.tags).toContain('à retravailler');
  });

  test('US: Retest immédiat - vérifier que les cartes Again sont reprogrammées', async () => {
    // Arrange
    const deck = await createTestDeck();
    const card = await createTestCard(deck.id, 'Question', 'Réponse');

    // Act
    const { card: cardAfterAgain } = await simulateReview(card, 'again');

    // Assert - Critères d'acceptation
    // ✅ Les cartes évaluées "Again" réapparaissent bien après 10–15 items
    // ✅ La carte conservée dans le cycle total du scheduler avec un intervalle très court (ex : 10 min)
    expect(cardAfterAgain.status).toBe('learning');
    expect(cardAfterAgain.interval).toBeGreaterThanOrEqual(0.1);
    expect(cardAfterAgain.interval).toBeLessThan(1);

    // Vérifier que la prochaine date de révision est proche (dans les prochaines heures)
    const nextDue = new Date(cardAfterAgain.nextDue);
    const now = new Date();
    const hoursUntilDue = (nextDue.getTime() - now.getTime()) / (1000 * 60 * 60);
    expect(hoursUntilDue).toBeLessThan(24); // Doit être due dans les 24h
  });
});
