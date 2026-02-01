import { by, element, expect, device } from 'detox';

describe('Home Screen E2E Tests', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Initial State', () => {
    it('should display the home screen title', async () => {
      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });

    it('should display the create deck button', async () => {
      await expect(element(by.text('Créer un deck'))).toBeVisible();
    });

    it('should display streak information', async () => {
      // The streak section should be visible
      await expect(element(by.id('streak-section'))).toBeVisible();
    });
  });

  describe('Deck Creation Flow', () => {
    it('should navigate to create deck screen', async () => {
      await element(by.text('Créer un deck')).tap();

      // Should show the create deck form
      await expect(element(by.text('Créer un Deck'))).toBeVisible();
    });

    it('should create a new deck successfully', async () => {
      // Navigate to create deck
      await element(by.text('Créer un deck')).tap();

      // Fill in deck details
      await element(by.id('deck-name-input')).typeText('Test Deck E2E');
      await element(by.id('deck-description-input')).typeText(
        'This is a test deck created by E2E tests'
      );

      // Submit the form
      await element(by.text('Créer')).tap();

      // Should navigate back to home and show the new deck
      await expect(element(by.text('Test Deck E2E'))).toBeVisible();
    });

    it('should show validation error for empty deck name', async () => {
      await element(by.text('Créer un deck')).tap();

      // Try to submit without filling name
      await element(by.text('Créer')).tap();

      // Should show error alert
      await expect(element(by.text('Erreur'))).toBeVisible();
    });

    it('should cancel deck creation', async () => {
      await element(by.text('Créer un deck')).tap();

      // Cancel
      await element(by.text('Annuler')).tap();

      // Should be back on home screen
      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });
  });

  describe('Deck Navigation', () => {
    it('should navigate to deck detail when deck is tapped', async () => {
      // First create a deck if none exists
      try {
        await element(by.text('Test Deck E2E')).tap();
        await expect(element(by.text('Cartes'))).toBeVisible();
      } catch {
        // Create deck first
        await element(by.text('Créer un deck')).tap();
        await element(by.id('deck-name-input')).typeText('Test Deck E2E');
        await element(by.text('Créer')).tap();
        await element(by.text('Test Deck E2E')).tap();
        await expect(element(by.text('Cartes'))).toBeVisible();
      }
    });
  });

  describe('Navigation to Other Screens', () => {
    it('should navigate to settings', async () => {
      await element(by.id('settings-button')).tap();
      await expect(element(by.text('Paramètres'))).toBeVisible();
    });

    it('should navigate to engagement/stats', async () => {
      await element(by.id('engagement-button')).tap();
      await expect(element(by.text('Statistiques'))).toBeVisible();
    });
  });
});
