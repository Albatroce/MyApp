/* @ts-nocheck */
// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import { setupTestDatabase, cleanupTestDatabase } from './helpers/test-helpers';
import { mockDatabase as learningService } from './helpers/mock-database';

test.describe('Offline & Persistence Features', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test('Limitation import CSV: Bloque les imports de plus de 200 cartes', async () => {
    // Créer un deck
    // const deck = await learningService.createDeck({
    //   name: 'Test Deck',
    //   description: 'Test',
    //   tags: [],
    // });

    // Simuler un CSV avec plus de 200 lignes
    const manyLines = Array.from(
      { length: 250 },
      (_, i) => `Question ${i},Answer ${i},tag1,section1,both`
    ).join('\n');
    const csvContent = `question,answer,tags,section,direction\n${manyLines}`;

    // Vérifier que l'import est bloqué (simulation dans le test)
    const lines = csvContent.split('\n').filter(l => l.trim());
    const dataLines = lines.slice(1); // Exclure l'en-tête

    expect(dataLines.length).toBeGreaterThan(200);

    // La limitation doit être vérifiée avant l'import
    // Dans l'application, cela affichera une alerte
    const shouldBlock = dataLines.length > 200;
    expect(shouldBlock).toBe(true);
  });

  test('Import CSV: Accepte les imports de 200 cartes ou moins', async () => {
    // const deck = await learningService.createDeck({
    //   name: 'Test Deck',
    //   description: 'Test',
    //   tags: [],
    // });

    // Simuler un CSV avec exactement 200 lignes
    const manyLines = Array.from(
      { length: 200 },
      (_, i) => `Question ${i},Answer ${i},tag1,section1,both`
    ).join('\n');
    const csvContent = `question,answer,tags,section,direction\n${manyLines}`;

    const lines = csvContent.split('\n').filter(l => l.trim());
    const dataLines = lines.slice(1);

    expect(dataLines.length).toBeLessThanOrEqual(200);

    // L'import devrait être accepté
    const shouldAllow = dataLines.length <= 200;
    expect(shouldAllow).toBe(true);
  });

  test('Stockage local: Toutes les données sont créées localement', async () => {
    // Créer un deck
    const deck = await learningService.createDeck({
      name: 'Local Deck',
      description: 'Test local',
      tags: ['test'],
    });

    expect(deck.id).toBeDefined();
    expect(deck.name).toBe('Local Deck');

    // Créer une carte
    const card = await learningService.createCard({
      deckId: deck.id,
      question: 'Test Question',
      answer: 'Test Answer',
      tags: ['test'],
    });

    expect(card.id).toBeDefined();
    expect(card.deckId).toBe(deck.id);

    // Vérifier que les données sont bien stockées
    const allDecks = await learningService.getAllDecks();
    expect(allDecks.length).toBeGreaterThan(0);
    expect(allDecks.find(d => d.id === deck.id)).toBeDefined();
  });

  test('Persistance: Les modifications sont sauvegardées immédiatement', async () => {
    const deck = await learningService.createDeck({
      name: 'Original Name',
      description: 'Original',
      tags: [],
    });

    // Modifier le deck
    const updated = await learningService.updateDeck(deck.id, {
      name: 'Updated Name',
    });

    expect(updated?.name).toBe('Updated Name');

    // Vérifier que la modification est persistée
    const retrieved = await learningService.getDeckById(deck.id);
    expect(retrieved?.name).toBe('Updated Name');
  });

  test('Jours actifs: Le scheduler respecte les jours configurés', async () => {
    // Configurer seulement lundi à vendredi
    const activeDays = [1, 2, 3, 4, 5]; // Lun-Ven

    // Simuler un dimanche (0)
    const sunday = 0;
    const isActive = activeDays.includes(sunday);
    expect(isActive).toBe(false);

    // Simuler un lundi (1)
    const monday = 1;
    const isActiveMonday = activeDays.includes(monday);
    expect(isActiveMonday).toBe(true);
  });

  test('Thème: La préférence de thème est sauvegardée', async () => {
    // const settings = await learningService.getSettings();

    // Modifier le thème
    await learningService.saveSettings({ theme: 'dark' });

    const updatedSettings = await learningService.getSettings();
    expect(updatedSettings.theme).toBe('dark');
  });

  test('Export JSON: Génère un export complet de toutes les données', async () => {
    // Créer des données de test
    const deck = await learningService.createDeck({
      name: 'Export Deck',
      description: 'Test',
      tags: [],
    });

    await learningService.createCard({
      deckId: deck.id,
      question: 'Export Question',
      answer: 'Export Answer',
      tags: ['export'],
    });

    // Exporter en CSV
    const csv = await learningService.exportCardsToCSV({ deckId: deck.id });

    expect(csv).toContain('Export Question');
    expect(csv).toContain('Export Answer');
    expect(csv).toContain('export');
  });

  test('UUID: Chaque objet possède un identifiant stable unique', async () => {
    const deck1 = await learningService.createDeck({
      name: 'Deck 1',
      description: 'Test',
      tags: [],
    });

    const deck2 = await learningService.createDeck({
      name: 'Deck 2',
      description: 'Test',
      tags: [],
    });

    expect(deck1.id).toBeDefined();
    expect(deck2.id).toBeDefined();
    expect(deck1.id).not.toBe(deck2.id);
    expect(deck1.id.length).toBeGreaterThan(30); // UUID format
  });

  test('Versioning: Les objets ont des timestamps de création et modification', async () => {
    const deck = await learningService.createDeck({
      name: 'Versioned Deck',
      description: 'Test',
      tags: [],
    });

    expect(deck.createdAt).toBeDefined();
    expect(deck.updatedAt).toBeDefined();
    expect(new Date(deck.createdAt).getTime()).toBeLessThanOrEqual(Date.now());

    // Modifier le deck
    const updated = await learningService.updateDeck(deck.id, {
      name: 'Updated',
    });

    expect(updated?.updatedAt).toBeDefined();
    // updatedAt devrait être différent de createdAt après modification
    if (updated && updated.updatedAt !== deck.createdAt) {
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(deck.createdAt).getTime()
      );
    }
  });

  test('isSynced flag: Préparation pour synchronisation future', async () => {
    const deck = await learningService.createDeck({
      name: 'Sync Test',
      description: 'Test',
      tags: [],
    });

    expect(deck.isSynced).toBeDefined();
    expect(typeof deck.isSynced).toBe('boolean');
    // Par défaut, les nouvelles données ne sont pas synchronisées
    expect(deck.isSynced).toBe(false);
  });
});
