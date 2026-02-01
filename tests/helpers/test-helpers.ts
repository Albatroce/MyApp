// @ts-nocheck
/**
 * Helpers pour les tests d'acceptation
 * Ces helpers permettent de tester la logique métier React Native
 * sans nécessiter un navigateur web
 */

// Utiliser le mock pour les tests Playwright
import { mockDatabase } from './mock-database';

const testDb = mockDatabase;
import { fsrs } from '../../src/utils/scheduler';
import { Deck, Card, Review } from '../../src/types/Learning';

/**
 * Initialise la base de données de test
 */
export async function setupTestDatabase(): Promise<void> {
  // Nettoyer le mock avant chaque test
  const { mockDatabase } = await import('./mock-database');
  mockDatabase.clear();
}

/**
 * Nettoie la base de données de test
 */
export async function cleanupTestDatabase(): Promise<void> {
  // Nettoyer le mock après chaque test
  const { mockDatabase } = await import('./mock-database');
  mockDatabase.clear();
}

/**
 * Crée un deck de test
 */
export async function createTestDeck(
  name: string = 'Test Deck',
  description?: string
): Promise<Deck> {
  return await testDb.createDeck({
    name,
    description: description || `Description pour ${name}`,
    tags: ['test'],
  });
}

/**
 * Crée une carte de test
 */
export async function createTestCard(
  deckId: string,
  question: string = 'Question de test',
  answer: string = 'Réponse de test',
  sectionId?: string
): Promise<Card> {
  return await mockDatabase.createCard({
    deckId,
    sectionId,
    question,
    answer,
    tags: ['test'],
  });
}

/**
 * Vérifie les paramètres FSRS d'une carte
 * Note: Cette fonction doit être utilisée dans un contexte de test Playwright
 * où expect est disponible globalement
 */
export function verifyFSRSParameters(card: Card, expectFn: any): void {
  expectFn(card.status).toBe('new');
  expectFn(card.stability).toBe(0.5); // S₀ initial
  expectFn(card.difficulty).toBe(2.5); // D₀ initial
  expectFn(card.interval).toBe(0);
  expectFn(card.nextDue).toBeDefined();
}

/**
 * Simule une review et vérifie la mise à jour FSRS
 */
export async function simulateReview(
  card: Card,
  rating: 'again' | 'hard' | 'good' | 'easy',
  confidence?: 'low' | 'medium' | 'high'
): Promise<{ card: Card; review: Review }> {
  const { newStability, newDifficulty, interval, newStatus } = fsrs.updateParameters(
    card.stability,
    card.difficulty,
    rating,
    card.interval
  );
  const nextDue = fsrs.getNextDueDate(interval);

  const updatedCard = await mockDatabase.updateCard(card.id, {
    stability: newStability,
    difficulty: newDifficulty,
    interval,
    nextDue,
    status: newStatus,
  });

  const review = await mockDatabase.createReview({
    cardId: card.id,
    date: new Date().toISOString(),
    rating,
    confidence,
  });

  return { card: updatedCard!, review };
}

/**
 * Attend qu'une condition soit vraie
 */
export async function waitForCondition(
  condition: () => Promise<boolean> | boolean,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    const result = await condition();
    if (result) {
      return;
    }
    await new Promise<void>(resolve => setTimeout(() => resolve(), interval));
  }
  throw new Error(`Condition not met within ${timeout}ms`);
}
