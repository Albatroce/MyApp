/**
 * Test end-to-end : Workflow complet de création et modification de deck
 */

/* @ts-nocheck */
// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import { mockDatabase as learningService } from './helpers/mock-database';
import { setupTestDatabase, cleanupTestDatabase } from './helpers/test-helpers';
import { fsrs } from '../src/utils/scheduler';

test.describe('End-to-End: Deck Creation and Modification Workflow', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test('Complete deck workflow: create, access, modify, save, and use in test', async () => {
    // 1. Créer un deck
    const deck = await learningService.createDeck({
      name: 'Test E2E Deck',
      description: 'Deck for end-to-end testing',
      tags: ['test', 'e2e'],
    });

    expect(deck.id).toBeDefined();
    expect(deck.name).toBe('Test E2E Deck');

    // Vérifier qu'il apparaît dans la liste
    let allDecks = await learningService.getAllDecks();
    expect(allDecks).toContainEqual(deck);

    // 2. Accéder au deck (simulé par récupération)
    const retrievedDeck = await learningService.getDeckById(deck.id);
    expect(retrievedDeck).toEqual(deck);

    // 3. Faire des modifications (ajouter des cartes)
    const card1 = await learningService.createCard({
      deckId: deck.id,
      question: 'What is 2+2?',
      answer: '4',
      tags: ['math'],
    });

    // const card2 = await learningService.createCard({
    //   deckId: deck.id,
    //   question: 'What is the capital of France?',
    //   answer: 'Paris',
    //   tags: ['geography'],
    // });

    // Vérifier que les cartes sont dans le deck
    let cards = await learningService.getCardsByDeckId(deck.id);
    expect(cards).toHaveLength(2);
    expect(cards.map(c => c.question)).toEqual(
      expect.arrayContaining(['What is 2+2?', 'What is the capital of France?'])
    );

    // 4. Modifier une carte
    const updatedCard1 = await learningService.updateCard(card1.id, {
      question: 'What is 3+3?',
      answer: '6',
    });

    expect(updatedCard1).not.toBeNull();
    expect(updatedCard1?.question).toBe('What is 3+3?');
    expect(updatedCard1?.answer).toBe('6');

    // 5. Enregistrer les modifications (déjà fait via updateCard)

    // 6. Utiliser ce deck pour réaliser un test (simuler une session)
    const dueCards = await learningService.getDueCards();
    expect(dueCards.length).toBeGreaterThanOrEqual(2); // Les nouvelles cartes sont dues

    // Simuler une révision
    const review1 = await learningService.createReview({
      cardId: card1.id,
      date: new Date().toISOString(),
      rating: 'good',
      timeSpent: 5,
    });

    // Mettre à jour la carte avec FSRS
    const { newStability, newDifficulty, interval, newStatus } = fsrs.updateParameters(
      card1.stability,
      card1.difficulty,
      'good',
      card1.interval
    );
    const nextDue = fsrs.getNextDueDate(interval);

    await learningService.updateCard(card1.id, {
      stability: newStability,
      difficulty: newDifficulty,
      interval,
      nextDue,
      status: newStatus,
    });

    expect(review1.rating).toBe('good');

    // Vérifier que la carte a été mise à jour avec FSRS
    const reviewedCard = await learningService.getCardById(card1.id);
    expect(reviewedCard).not.toBeNull();
    expect(reviewedCard?.status).not.toBe('new'); // Devrait avoir changé

    // 7. Vérifier que le deck modifié peut toujours être utilisé
    const finalDeck = await learningService.getDeckById(deck.id);
    expect(finalDeck).not.toBeNull();
    expect(finalDeck?.name).toBe('Test E2E Deck');

    const finalCards = await learningService.getCardsByDeckId(deck.id);
    expect(finalCards).toHaveLength(2);
  });
});
