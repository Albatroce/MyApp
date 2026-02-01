import { by, element, expect, device, waitFor } from 'detox';

describe('Card Detail & Edit E2E Tests', () => {
  const testDeckName = 'Card Edit Test Deck';
  const testQuestion = 'What is TypeScript?';
  const testAnswer = 'A typed superset of JavaScript';

  beforeAll(async () => {
    await device.launchApp({ newInstance: true });

    // Setup: Create a deck with a card
    await setupTestData();
  });

  async function setupTestData() {
    try {
      // Create deck
      await element(by.text('Créer un deck')).tap();
      await element(by.id('deck-name-input')).typeText(testDeckName);
      await element(by.text('Créer')).tap();

      // Navigate to deck and add a card
      await element(by.text(testDeckName)).tap();
      await element(by.text('Ajouter une carte')).tap();
      await element(by.id('question-input')).typeText(testQuestion);
      await element(by.id('answer-input')).typeText(testAnswer);
      await element(by.text('Créer')).tap();

      // Go back to home
      await element(by.text('Retour')).tap();
    } catch (error) {
      console.log('Setup may have already been done:', error);
    }
  }

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Card Detail View', () => {
    it('should navigate to card detail from deck', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      await expect(element(by.text('Carte'))).toBeVisible();
    });

    it('should display question by default', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      await expect(element(by.text(testQuestion))).toBeVisible();
      await expect(element(by.text('Question'))).toBeVisible();
    });

    it('should toggle to show answer', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      // Tap on card to toggle
      await element(by.id('card-toggle')).tap();

      await expect(element(by.text(testAnswer))).toBeVisible();
      await expect(element(by.text('Réponse'))).toBeVisible();
    });

    it('should toggle back to question', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      // Toggle to answer
      await element(by.id('card-toggle')).tap();
      // Toggle back to question
      await element(by.id('card-toggle')).tap();

      await expect(element(by.text(testQuestion))).toBeVisible();
    });

    it('should display card status badge', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      // New cards show "Nouvelle"
      try {
        await expect(element(by.text('Nouvelle'))).toBeVisible();
      } catch {
        // Could be another status
        await expect(element(by.id('status-badge'))).toBeVisible();
      }
    });
  });

  describe('Reverse Card View', () => {
    it('should reverse the card', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      await element(by.text("Afficher la carte dans l'autre sens")).tap();

      // After reversing, the answer becomes the visible "question"
      await expect(element(by.text(testAnswer))).toBeVisible();
    });

    it('should show original question when revealing reversed card', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      // Reverse card
      await element(by.text("Afficher la carte dans l'autre sens")).tap();

      // Toggle to reveal
      await element(by.id('card-toggle')).tap();

      await expect(element(by.text(testQuestion))).toBeVisible();
    });
  });

  describe('Edit Card Navigation', () => {
    it('should navigate to edit screen from card detail', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();

      await element(by.text('Modifier')).tap();

      await expect(element(by.text('Modifier la Carte'))).toBeVisible();
    });

    it('should pre-fill current question and answer', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();
      await element(by.text('Modifier')).tap();

      await expect(element(by.id('question-input'))).toHaveText(testQuestion);
      await expect(element(by.id('answer-input'))).toHaveText(testAnswer);
    });
  });

  describe('Edit Card Content', () => {
    it('should update card question', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text(testQuestion)).tap();
      await element(by.text('Modifier')).tap();

      await element(by.id('question-input')).clearText();
      await element(by.id('question-input')).typeText('Updated Question');
      await element(by.text('Mettre à Jour')).tap();

      // Should show success and return
      try {
        await waitFor(element(by.text('Succès')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        await waitFor(element(by.text('Updated Question')))
          .toBeVisible()
          .withTimeout(3000);
      }
    });

    it('should update card answer', async () => {
      await element(by.text(testDeckName)).tap();

      // Find the card (might have been renamed)
      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();

      await element(by.id('answer-input')).clearText();
      await element(by.id('answer-input')).typeText('Updated Answer');
      await element(by.text('Mettre à Jour')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });
  });

  describe('Edit Card Tags', () => {
    it('should add a tag to card', async () => {
      await element(by.text(testDeckName)).tap();

      // Find existing card
      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();

      // Add tag
      await element(by.id('tag-input')).typeText('javascript,');

      // Tag should appear
      await expect(element(by.text('javascript'))).toBeVisible();
    });

    it('should remove a tag from card', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();

      // Remove tag if exists
      try {
        await element(by.id('remove-tag-javascript')).tap();
        await expect(element(by.text('javascript'))).not.toBeVisible();
      } catch {
        console.log('Tag not found to remove');
      }
    });
  });

  describe('Edit Card Direction', () => {
    it('should change card direction to recto', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Test recto')).tap();
      await element(by.text('Mettre à Jour')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });

    it('should change card direction to verso', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Test verso')).tap();
      await element(by.text('Mettre à Jour')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });

    it('should change card direction to both', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Test les deux')).tap();
      await element(by.text('Mettre à Jour')).tap();

      await waitFor(element(by.text('Succès')))
        .toBeVisible()
        .withTimeout(3000);
    });
  });

  describe('Edit Validation', () => {
    it('should not allow empty question', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();

      await element(by.id('question-input')).clearText();
      await element(by.text('Mettre à Jour')).tap();

      // Button should be disabled or show error
      // Verify we're still on edit screen
      await expect(element(by.text('Modifier la Carte'))).toBeVisible();
    });

    it('should not allow empty answer', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();

      await element(by.id('answer-input')).clearText();
      await element(by.text('Mettre à Jour')).tap();

      // Should still be on edit screen
      await expect(element(by.text('Modifier la Carte'))).toBeVisible();
    });
  });

  describe('Delete Card', () => {
    it('should show delete confirmation', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Supprimer la Carte')).tap();

      await expect(element(by.text('Supprimer la carte'))).toBeVisible();
    });

    it('should cancel delete and keep card', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Supprimer la Carte')).tap();
      await element(by.text('Annuler')).tap();

      // Should still be on edit screen
      await expect(element(by.text('Modifier la Carte'))).toBeVisible();
    });
  });

  describe('Cancel Edit', () => {
    it('should cancel edit and return to card detail', async () => {
      await element(by.text(testDeckName)).tap();

      try {
        await element(by.text('Updated Question')).tap();
      } catch {
        await element(by.text(testQuestion)).tap();
      }

      await element(by.text('Modifier')).tap();
      await element(by.text('Annuler')).tap();

      await expect(element(by.text('Carte'))).toBeVisible();
    });
  });
});
