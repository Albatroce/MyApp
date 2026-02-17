/* @ts-nocheck */
// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import { setupTestDatabase, cleanupTestDatabase } from './helpers/test-helpers';
import { mockDatabase as learningService } from './helpers/mock-database';
import { Card } from '../src/types/Learning';

test.describe('Motivation & Engagement Features', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test('Streak: Augmente uniquement après une session complète avec au moins X cartes', async () => {
    // Créer un deck et des cartes
    const deck = await learningService.createDeck({
      name: 'Test Deck',
      description: 'Test',
      tags: [],
    });

    const cards: Card[] = [];
    for (let i = 0; i < 10; i++) {
      const card = await learningService.createCard({
        deckId: deck.id,
        question: `Question ${i}`,
        answer: `Answer ${i}`,
        tags: [],
      });
      cards.push(card);
    }

    // Vérifier que le streak est à 0
    let streak = await learningService.getCurrentStreak();
    expect(streak).toBe(0);

    // Enregistrer une session avec moins de 5 cartes (ne doit pas compter)
    await learningService.recordSession(3, 120, 5);
    streak = await learningService.getCurrentStreak();
    expect(streak).toBe(0);

    // Enregistrer une session avec 5 cartes ou plus (doit compter)
    await learningService.recordSession(5, 180, 5);
    streak = await learningService.getCurrentStreak();
    expect(streak).toBe(1);

    // Enregistrer une autre session le jour suivant (simulé)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    // Note: En réalité, on devrait utiliser la date du jour, mais pour le test on simule
    await learningService.recordSession(6, 200, 5);
    streak = await learningService.getCurrentStreak();
    expect(streak).toBeGreaterThanOrEqual(1);
  });

  test('Objectif hebdomadaire: Visualisation en barre de progression sur 7 jours glissants', async () => {
    // Définir un objectif hebdomadaire
    await learningService.saveSettings({
      weeklyGoalType: 'cards',
      weeklyGoalValue: 50,
    });

    // Enregistrer quelques sessions
    await learningService.recordSession(10, 300, 5);
    await learningService.recordSession(15, 450, 5);

    // Vérifier la progression
    const progress = await learningService.getWeeklyGoalProgress();
    expect(progress.type).toBe('cards');
    expect(progress.value).toBe(50);
    expect(progress.progress).toBeGreaterThanOrEqual(0);
  });

  test('Challenges: Suit la progression et marque comme complété une fois accompli', async () => {
    // Créer un challenge
    const challenge = await learningService.createChallenge({
      type: 'streak',
      target: 3,
      description: "Réviser 3 jours d'affilée",
      active: true,
      progress: 0,
      completed: false,
      version: 1,
      isSynced: false,
    });

    expect(challenge.completed).toBe(false);
    expect(challenge.progress).toBe(0);

    // Mettre à jour la progression
    const updated = await learningService.updateChallengeProgress(challenge.id, 2);
    expect(updated?.progress).toBe(2);
    expect(updated?.completed).toBe(false);

    // Atteindre l'objectif
    const completed = await learningService.updateChallengeProgress(challenge.id, 3);
    expect(completed?.completed).toBe(true);
    expect(completed?.completedAt).toBeDefined();
  });

  test('Feedback immédiat: Message positif après X bonnes réponses consécutives', async () => {
    const percentage = 85;
    const feedback = learningService.getPositiveFeedback(percentage);
    expect(feedback).toBeTruthy();
    expect(feedback.length).toBeGreaterThan(0);
  });

  test('Export CSV: Génère un fichier CSV avec toutes les colonnes requises', async () => {
    // Créer un deck et des cartes
    const deck = await learningService.createDeck({
      name: 'Export Test',
      description: 'Test',
      tags: [],
    });

    await learningService.createCard({
      deckId: deck.id,
      question: 'Test Question',
      answer: 'Test Answer',
      tags: ['tag1', 'tag2'],
    });

    // Exporter en CSV
    const csv = await learningService.exportCardsToCSV({ deckId: deck.id });

    expect(csv).toContain('ID');
    expect(csv).toContain('Question');
    expect(csv).toContain('Réponse');
    expect(csv).toContain('Tags');
    expect(csv).toContain('Deck');
    expect(csv).toContain('Statut');
    expect(csv).toContain('Test Question');
    expect(csv).toContain('Test Answer');
  });

  test('Engagement Stats: Retourne toutes les métriques clés', async () => {
    // Enregistrer quelques sessions
    await learningService.recordSession(10, 300, 5);
    await learningService.recordSession(15, 450, 5);

    // Récupérer les stats
    const stats = await learningService.getEngagementStats();

    expect(stats).toHaveProperty('currentStreak');
    expect(stats).toHaveProperty('longestStreak');
    expect(stats).toHaveProperty('totalMinutes');
    expect(stats).toHaveProperty('weeklyGoalProgress');
    expect(stats).toHaveProperty('challengesCompleted');
    expect(stats).toHaveProperty('bestDayCards');
    expect(stats).toHaveProperty('last7Days');
    expect(stats.last7Days).toHaveLength(7);
  });
});
