import { by, element, expect, device, waitFor } from 'detox';

describe('Learning Session E2E Tests', () => {
  const testDeckName = 'Session Test Deck';

  beforeAll(async () => {
    await device.launchApp({ newInstance: true });

    // Setup: Create a deck with cards for session testing
    await setupTestDeck();
  });

  async function setupTestDeck() {
    try {
      // Create deck
      await element(by.text('Créer un deck')).tap();
      await element(by.id('deck-name-input')).typeText(testDeckName);
      await element(by.text('Créer')).tap();

      // Navigate to deck and add cards
      await element(by.text(testDeckName)).tap();

      // Add first card
      await element(by.text('Ajouter une carte')).tap();
      await element(by.id('question-input')).typeText('Question 1');
      await element(by.id('answer-input')).typeText('Answer 1');
      await element(by.text('Créer')).tap();

      // Add second card
      await element(by.text('Ajouter une carte')).tap();
      await element(by.id('question-input')).typeText('Question 2');
      await element(by.id('answer-input')).typeText('Answer 2');
      await element(by.text('Créer')).tap();

      // Add third card
      await element(by.text('Ajouter une carte')).tap();
      await element(by.id('question-input')).typeText('Question 3');
      await element(by.id('answer-input')).typeText('Answer 3');
      await element(by.text('Créer')).tap();

      // Go back to home
      await element(by.text('Retour')).tap();
    } catch (error) {
      console.log('Setup failed, deck might already exist:', error);
    }
  }

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Session Start', () => {
    it('should start a learning session from deck', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Should be on session screen
      await expect(element(by.id('session-screen'))).toBeVisible();
    });

    it('should display the first card question', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Should show a question
      await expect(element(by.id('card-question'))).toBeVisible();
    });

    it('should have reveal answer button', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      await expect(element(by.text('Voir la réponse'))).toBeVisible();
    });
  });

  describe('Card Review Flow', () => {
    it('should reveal answer when tapped', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Tap to reveal
      await element(by.text('Voir la réponse')).tap();

      // Answer should now be visible
      await expect(element(by.id('card-answer'))).toBeVisible();
    });

    it('should show rating buttons after revealing answer', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      await element(by.text('Voir la réponse')).tap();

      // Rating buttons should be visible
      await expect(element(by.text('À revoir'))).toBeVisible();
      await expect(element(by.text('Difficile'))).toBeVisible();
      await expect(element(by.text('Bien'))).toBeVisible();
      await expect(element(by.text('Facile'))).toBeVisible();
    });

    it('should proceed to next card after rating', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Reveal answer
      await element(by.text('Voir la réponse')).tap();

      // Rate as "Bien"
      await element(by.text('Bien')).tap();

      // Should show next card or session summary
      // Wait for transition - try card question first, then session summary
      try {
        await waitFor(element(by.id('card-question')))
          .toBeVisible()
          .withTimeout(2000);
      } catch {
        await waitFor(element(by.id('session-summary')))
          .toBeVisible()
          .withTimeout(2000);
      }
    });

    it('should complete session after all cards', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Go through all cards
      for (let i = 0; i < 3; i++) {
        try {
          await element(by.text('Voir la réponse')).tap();
          await element(by.text('Bien')).tap();
        } catch {
          // Session might have ended
          break;
        }
      }

      // Should show session summary
      await waitFor(element(by.id('session-summary')))
        .toBeVisible()
        .withTimeout(5000);
    });
  });

  describe('Session Summary', () => {
    beforeEach(async () => {
      // Complete a session first
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      for (let i = 0; i < 3; i++) {
        try {
          await element(by.text('Voir la réponse')).tap();
          await element(by.text('Bien')).tap();
        } catch {
          break;
        }
      }
    });

    it('should display session statistics', async () => {
      await expect(element(by.id('session-summary'))).toBeVisible();
      await expect(element(by.id('cards-reviewed-count'))).toBeVisible();
    });

    it('should show positive feedback message', async () => {
      await expect(element(by.id('feedback-message'))).toBeVisible();
    });

    it('should allow returning to home', async () => {
      await element(by.text('Terminer')).tap();

      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });
  });

  describe('Session Cancellation', () => {
    it('should allow canceling a session', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      // Try to go back
      if (device.getPlatform() === 'android') {
        await device.pressBack();
      } else {
        await element(by.text('Annuler')).tap();
      }

      // Should show confirmation or return to deck
      try {
        await waitFor(element(by.text('Annuler')))
          .toBeVisible()
          .withTimeout(2000);
      } catch {
        await waitFor(element(by.text(testDeckName)))
          .toBeVisible()
          .withTimeout(2000);
      }
    });
  });

  describe('Rating Behavior', () => {
    it('should handle "À revoir" rating', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      await element(by.text('Voir la réponse')).tap();
      await element(by.text('À revoir')).tap();

      // Card should be marked for immediate review
      // Session should continue
      await expect(element(by.id('session-screen'))).toBeVisible();
    });

    it('should handle "Difficile" rating', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      await element(by.text('Voir la réponse')).tap();
      await element(by.text('Difficile')).tap();

      await expect(element(by.id('session-screen'))).toBeVisible();
    });

    it('should handle "Facile" rating', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Commencer')).tap();

      await element(by.text('Voir la réponse')).tap();
      await element(by.text('Facile')).tap();

      await expect(element(by.id('session-screen'))).toBeVisible();
    });
  });
});
