import { by, element, expect, device, waitFor } from 'detox';

/**
 * Complete User Journey E2E Tests
 * These tests simulate real user workflows from start to finish
 */
describe('Complete User Journey E2E Tests', () => {
  beforeAll(async () => {
    // Start with a fresh app instance
    await device.launchApp({ delete: true, newInstance: true });
  });

  describe('New User Onboarding Journey', () => {
    it('should show home screen on first launch', async () => {
      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });

    it('should show empty state with no decks', async () => {
      // Should show empty message or zero count
      try {
        await expect(element(by.text('Aucun deck créé'))).toBeVisible();
      } catch {
        await expect(element(by.text('Créer un deck'))).toBeVisible();
      }
    });

    it('should have streak section visible', async () => {
      await expect(element(by.id('streak-section'))).toBeVisible();
    });
  });

  describe('First Deck Creation Journey', () => {
    const firstDeckName = 'Mon Premier Deck';
    const firstDeckDescription = 'Un deck pour apprendre';

    it('should create first deck', async () => {
      await element(by.text('Créer un deck')).tap();
      await element(by.id('deck-name-input')).typeText(firstDeckName);
      await element(by.id('deck-description-input')).typeText(firstDeckDescription);
      await element(by.text('Créer')).tap();

      await expect(element(by.text(firstDeckName))).toBeVisible();
    });

    it('should show the new deck on home screen', async () => {
      await expect(element(by.text(firstDeckName))).toBeVisible();
      await expect(element(by.text(firstDeckDescription))).toBeVisible();
    });

    it('should navigate to deck detail', async () => {
      await element(by.text(firstDeckName)).tap();

      await expect(element(by.text('Cartes'))).toBeVisible();
    });

    it('should show empty cards state', async () => {
      await expect(element(by.text('0 carte'))).toBeVisible();
    });
  });

  describe('First Card Creation Journey', () => {
    const firstQuestion = 'Quelle est la capitale de la France ?';
    const firstAnswer = 'Paris';

    it('should add first card to deck', async () => {
      await element(by.text('Ajouter une carte')).tap();

      await expect(element(by.text('Créer une Carte'))).toBeVisible();
    });

    it('should fill in card details', async () => {
      await element(by.id('question-input')).typeText(firstQuestion);
      await element(by.id('answer-input')).typeText(firstAnswer);
    });

    it('should save the card', async () => {
      await element(by.text('Créer')).tap();

      // Should return to deck detail
      await waitFor(element(by.text('1 carte')))
        .toBeVisible()
        .withTimeout(5000);
    });

    it('should show the card in deck', async () => {
      await expect(element(by.text(firstQuestion))).toBeVisible();
    });
  });

  describe('Adding More Cards Journey', () => {
    const cards = [
      { q: "Quelle est la capitale de l'Allemagne ?", a: 'Berlin' },
      { q: "Quelle est la capitale de l'Italie ?", a: 'Rome' },
      { q: "Quelle est la capitale de l'Espagne ?", a: 'Madrid' },
    ];

    it('should add multiple cards', async () => {
      for (const card of cards) {
        await element(by.text('Ajouter une carte')).tap();
        await element(by.id('question-input')).typeText(card.q);
        await element(by.id('answer-input')).typeText(card.a);
        await element(by.text('Créer')).tap();

        await waitFor(element(by.text('Ajouter une carte')))
          .toBeVisible()
          .withTimeout(3000);
      }
    });

    it('should show correct card count', async () => {
      await expect(element(by.text('4 cartes'))).toBeVisible();
    });
  });

  describe('First Learning Session Journey', () => {
    beforeAll(async () => {
      // Go back to home and start session
      await element(by.text('Retour')).tap();
    });

    it('should start a learning session', async () => {
      await element(by.id('start-session-button')).tap();

      await expect(element(by.id('session-screen'))).toBeVisible();
    });

    it('should display first card question', async () => {
      await expect(element(by.id('card-question'))).toBeVisible();
    });

    it('should reveal answer when tapped', async () => {
      await element(by.text('Voir la réponse')).tap();

      await expect(element(by.id('card-answer'))).toBeVisible();
    });

    it('should show rating buttons', async () => {
      await expect(element(by.text('À revoir'))).toBeVisible();
      await expect(element(by.text('Bien'))).toBeVisible();
      await expect(element(by.text('Facile'))).toBeVisible();
    });

    it('should rate and proceed through all cards', async () => {
      // Rate current card and go through remaining
      for (let i = 0; i < 4; i++) {
        try {
          await element(by.text('Bien')).tap();
          await waitFor(element(by.text('Voir la réponse')))
            .toBeVisible()
            .withTimeout(2000);
          await element(by.text('Voir la réponse')).tap();
        } catch {
          // Session might have ended
          break;
        }
      }
    });

    it('should show session summary', async () => {
      await waitFor(element(by.id('session-summary')))
        .toBeVisible()
        .withTimeout(5000);
    });

    it('should return to home from summary', async () => {
      await element(by.text('Terminer')).tap();

      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });
  });

  describe('Checking Progress Journey', () => {
    it('should navigate to engagement', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.text('Mon engagement'))).toBeVisible();
    });

    it('should show updated streak', async () => {
      await expect(element(by.id('streak-count'))).toBeVisible();
    });

    it('should show weekly progress', async () => {
      await expect(element(by.id('weekly-progress'))).toBeVisible();
    });

    it('should return to home', async () => {
      await element(by.text('Retour')).tap();

      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });
  });

  describe('Configuring Settings Journey', () => {
    it('should navigate to settings', async () => {
      await element(by.id('settings-button')).tap();

      await expect(element(by.text('Paramètres'))).toBeVisible();
    });

    it('should modify daily review limit', async () => {
      await element(by.id('max-reviews-input')).clearText();
      await element(by.id('max-reviews-input')).typeText('25');
    });

    it('should toggle active days', async () => {
      // Toggle Saturday on/off
      await element(by.text('Sam')).tap();
    });

    it('should save settings', async () => {
      await element(by.text('Enregistrer')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });
  });

  describe('Editing a Card Journey', () => {
    beforeAll(async () => {
      await device.reloadReactNative();
    });

    it('should navigate to deck', async () => {
      await element(by.text('Mon Premier Deck')).tap();
    });

    it('should tap on a card to view details', async () => {
      await element(by.text('Quelle est la capitale de la France ?')).tap();

      await expect(element(by.text('Carte'))).toBeVisible();
    });

    it('should navigate to edit', async () => {
      await element(by.text('Modifier')).tap();

      await expect(element(by.text('Modifier la Carte'))).toBeVisible();
    });

    it('should update card answer', async () => {
      await element(by.id('answer-input')).clearText();
      await element(by.id('answer-input')).typeText('Paris, la ville lumière');
      await element(by.text('Mettre à Jour')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });
  });

  describe('Import CSV Journey', () => {
    beforeAll(async () => {
      await device.reloadReactNative();
      await element(by.text('Mon Premier Deck')).tap();
    });

    it('should navigate to import screen', async () => {
      await element(by.text('Importer CSV')).tap();

      await expect(element(by.text('Importer des Cartes'))).toBeVisible();
    });

    it('should load example CSV', async () => {
      await element(by.text('Charger un exemple')).tap();

      await expect(element(by.id('csv-input'))).not.toHaveText('');
    });

    it('should import cards', async () => {
      await element(by.text('Importer')).tap();

      // Should show success
      try {
        await waitFor(element(by.text('Succès')))
          .toBeVisible()
          .withTimeout(5000);
      } catch {
        await waitFor(element(by.text('Mon Premier Deck')))
          .toBeVisible()
          .withTimeout(5000);
      }
    });
  });

  describe('Export Data Journey', () => {
    beforeAll(async () => {
      await device.reloadReactNative();
    });

    it('should navigate to settings for export', async () => {
      await element(by.id('settings-button')).tap();
    });

    it('should export all data', async () => {
      await element(by.text('Exporter toutes les données')).tap();

      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);
    });

    it('should dismiss export and return to settings', async () => {
      await element(by.text('OK')).tap();

      await expect(element(by.text('Paramètres'))).toBeVisible();
    });
  });

  describe('Delete Deck Journey', () => {
    beforeAll(async () => {
      await device.reloadReactNative();
    });

    it('should show delete option for deck', async () => {
      // Find delete button on home screen
      await element(by.text('Suppr')).atIndex(0).tap();

      await expect(element(by.text('Supprimer le deck'))).toBeVisible();
    });

    it('should cancel delete', async () => {
      await element(by.text('Annuler')).tap();

      await expect(element(by.text('Mon Premier Deck'))).toBeVisible();
    });
  });

  describe('App Persistence Journey', () => {
    it('should persist data after app restart', async () => {
      await device.terminateApp();
      await device.launchApp();

      // Data should still be there
      await expect(element(by.text('Mon Premier Deck'))).toBeVisible();
    });

    it('should persist settings after restart', async () => {
      await element(by.id('settings-button')).tap();

      // Verify modified setting is persisted
      await expect(element(by.id('max-reviews-input'))).toHaveText('25');
    });
  });
});

/**
 * Critical Path Tests
 * These test the most important user flows
 */
describe('Critical Path E2E Tests', () => {
  beforeAll(async () => {
    await device.launchApp({ delete: true, newInstance: true });
  });

  it('Critical Path: Create deck -> Add card -> Study -> Complete session', async () => {
    // Create deck
    await element(by.text('Créer un deck')).tap();
    await element(by.id('deck-name-input')).typeText('Critical Path Deck');
    await element(by.text('Créer')).tap();

    // Add card
    await element(by.text('Critical Path Deck')).tap();
    await element(by.text('Ajouter une carte')).tap();
    await element(by.id('question-input')).typeText('Test Question');
    await element(by.id('answer-input')).typeText('Test Answer');
    await element(by.text('Créer')).tap();

    // Go back and start session
    await element(by.text('Retour')).tap();
    await element(by.id('start-session-button')).tap();

    // Study
    await element(by.text('Voir la réponse')).tap();
    await element(by.text('Bien')).tap();

    // Complete
    await waitFor(element(by.id('session-summary')))
      .toBeVisible()
      .withTimeout(5000);
    await element(by.text('Terminer')).tap();

    // Verify back on home
    await expect(element(by.text('Mes Decks'))).toBeVisible();
  });
});
