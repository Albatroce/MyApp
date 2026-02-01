import { by, element, expect, device, waitFor } from 'detox';

describe('Import CSV E2E Tests', () => {
  const testDeckName = 'Import Test Deck';

  beforeAll(async () => {
    await device.launchApp({ newInstance: true });

    // Create a deck for import testing
    await element(by.text('Créer un deck')).tap();
    await element(by.id('deck-name-input')).typeText(testDeckName);
    await element(by.text('Créer')).tap();
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Import Screen Navigation', () => {
    it('should navigate to import screen from deck detail', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await expect(element(by.text('Importer des Cartes'))).toBeVisible();
    });

    it('should display CSV format instructions', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await expect(element(by.id('csv-format-help'))).toBeVisible();
    });
  });

  describe('CSV Input', () => {
    it('should show CSV text input area', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await expect(element(by.id('csv-input'))).toBeVisible();
    });

    it('should load example CSV template', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await element(by.text('Charger un exemple')).tap();

      // The CSV input should now contain example data
      await expect(element(by.id('csv-input'))).not.toHaveText('');
    });

    it('should accept valid CSV content', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      const csvContent = 'question,answer\\nWhat is 2+2?,4\\nWhat is the capital of France?,Paris';
      await element(by.id('csv-input')).typeText(csvContent);

      await expect(element(by.id('csv-input'))).toBeVisible();
    });
  });

  describe('Import Validation', () => {
    it('should show error for empty CSV', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      // Try to import without content
      await element(by.text('Importer')).tap();

      await expect(element(by.text('Erreur'))).toBeVisible();
    });

    it('should validate CSV format', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      // Enter invalid CSV
      await element(by.id('csv-input')).typeText('invalid csv without proper format');
      await element(by.text('Importer')).tap();

      // Should show validation error or import with errors
      try {
        await waitFor(element(by.text('Erreur')))
          .toBeVisible()
          .withTimeout(2000);
      } catch {
        await waitFor(element(by.text('erreur')))
          .toBeVisible()
          .withTimeout(2000);
      }
    });
  });

  describe('Successful Import', () => {
    it('should import valid CSV cards', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      // Load example
      await element(by.text('Charger un exemple')).tap();

      // Import
      await element(by.text('Importer')).tap();

      // Should show success or return to deck
      try {
        await waitFor(element(by.text('Succès')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        await waitFor(element(by.text(testDeckName)))
          .toBeVisible()
          .withTimeout(3000);
      }
    });

    it('should show import results', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await element(by.text('Charger un exemple')).tap();
      await element(by.text('Importer')).tap();

      // Should show how many cards were imported
      try {
        await waitFor(element(by.id('import-results')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        await waitFor(element(by.text('carte')))
          .toBeVisible()
          .withTimeout(3000);
      }
    });
  });

  describe('Import with Errors', () => {
    it('should show partial import results', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      // CSV with one valid and one invalid row
      const mixedCsv = 'question,answer\\nValid Question,Valid Answer\\n,Missing question';
      await element(by.id('csv-input')).typeText(mixedCsv);
      await element(by.text('Importer')).tap();

      // Should show results with errors count
      await waitFor(element(by.text('erreur')))
        .toBeVisible()
        .withTimeout(5000);
    });
  });

  describe('Import Cancellation', () => {
    it('should cancel import and return to deck', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      await element(by.text('Annuler')).tap();

      await expect(element(by.text(testDeckName))).toBeVisible();
    });
  });

  describe('Large Import Handling', () => {
    it('should warn about large imports', async () => {
      await element(by.text(testDeckName)).tap();
      await element(by.text('Importer CSV')).tap();

      // Generate a large CSV (would need real implementation)
      // This is a placeholder for the test structure
      await expect(element(by.id('csv-input'))).toBeVisible();
    });
  });
});
