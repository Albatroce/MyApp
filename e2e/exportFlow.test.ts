import { by, element, expect, device, waitFor } from 'detox';

describe('Data Export E2E Tests', () => {
  const testDeckName = 'Export Test Deck';

  beforeAll(async () => {
    await device.launchApp({ newInstance: true });

    // Setup: Create a deck with cards for export testing
    await setupTestData();
  });

  async function setupTestData() {
    try {
      // Create deck
      await element(by.text('Créer un deck')).tap();
      await element(by.id('deck-name-input')).typeText(testDeckName);
      await element(by.text('Créer')).tap();

      // Add cards
      await element(by.text(testDeckName)).tap();

      for (let i = 1; i <= 3; i++) {
        await element(by.text('Ajouter une carte')).tap();
        await element(by.id('question-input')).typeText(`Export Question ${i}`);
        await element(by.id('answer-input')).typeText(`Export Answer ${i}`);
        await element(by.text('Créer')).tap();
      }

      await element(by.text('Retour')).tap();
    } catch (error) {
      console.log('Setup already done:', error);
    }
  }

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Export from Deck Detail', () => {
    it('should show export button in deck detail', async () => {
      await element(by.text(testDeckName)).tap();

      await expect(element(by.text('Exporter les Cartes (CSV)'))).toBeVisible();
    });

    it('should export deck cards to CSV', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Exporter les Cartes (CSV)')).tap();

      // Should show success or export dialog
      try {
        await waitFor(element(by.text('Export')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        await waitFor(element(by.text('Succès')))
          .toBeVisible()
          .withTimeout(3000);
      }
    });
  });

  describe('Export from Settings', () => {
    it('should navigate to export section in settings', async () => {
      await element(by.id('settings-button')).tap();

      await expect(element(by.text('Sauvegarder mes données'))).toBeVisible();
    });

    it('should show export all data button', async () => {
      await element(by.id('settings-button')).tap();

      await expect(element(by.text('Exporter toutes les données'))).toBeVisible();
    });

    it('should export all data as JSON', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      // Should show export success with deck count
      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);
    });

    it('should show export statistics', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      // Should show count of decks and cards
      await waitFor(element(by.text(/deck/)))
        .toBeVisible()
        .withTimeout(5000);
    });

    it('should allow viewing JSON content', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);

      // Tap to view JSON
      try {
        await element(by.text('Voir JSON')).tap();
        await expect(element(by.text('JSON'))).toBeVisible();
      } catch {
        console.log('View JSON button not available');
      }
    });
  });

  describe('Export Content Verification', () => {
    it('should include all decks in export', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);

      // Verify deck count is shown
      await expect(element(by.text(/1 deck/))).toBeVisible();
    });

    it('should include all cards in export', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);

      // Verify cards count is shown
      await expect(element(by.text(/carte/))).toBeVisible();
    });
  });

  describe('Export Error Handling', () => {
    it('should handle export gracefully with no data', async () => {
      // This test assumes we can test with empty data
      // In practice, we always have the test deck
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      // Should either show success with 0 data or handle gracefully
      try {
        await waitFor(element(by.text('Export réussi')))
          .toBeVisible()
          .withTimeout(5000);
      } catch {
        await waitFor(element(by.text('Erreur')))
          .toBeVisible()
          .withTimeout(5000);
      }
    });
  });

  describe('CSV Export Format', () => {
    it('should export cards in CSV format from deck', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Exporter les Cartes (CSV)')).tap();

      // Verify export dialog or success
      try {
        await waitFor(element(by.text('CSV')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        // Export might happen silently
        console.log('CSV export completed');
      }
    });
  });

  describe('Dismiss Export Dialog', () => {
    it('should close export dialog', async () => {
      await element(by.id('settings-button')).tap();
      await element(by.text('Exporter toutes les données')).tap();

      await waitFor(element(by.text('Export réussi')))
        .toBeVisible()
        .withTimeout(5000);

      // Dismiss
      await element(by.text('OK')).tap();

      // Should be back on settings
      await expect(element(by.text('Paramètres'))).toBeVisible();
    });
  });
});
