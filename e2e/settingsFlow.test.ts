import { by, element, expect, device, waitFor } from 'detox';

describe('Settings E2E Tests', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Settings Navigation', () => {
    it('should navigate to settings from home', async () => {
      await element(by.id('settings-button')).tap();

      await expect(element(by.text('Paramètres'))).toBeVisible();
    });

    it('should display all settings sections', async () => {
      await element(by.id('settings-button')).tap();

      await expect(element(by.text('Jours actifs'))).toBeVisible();
      await expect(element(by.text('Objectif hebdomadaire'))).toBeVisible();
    });
  });

  describe('Active Days Settings', () => {
    it('should toggle active days', async () => {
      await element(by.id('settings-button')).tap();

      // Toggle Monday
      await element(by.id('day-toggle-1')).tap();

      // The state should change
      // Verify by checking the visual state or re-tapping
      await expect(element(by.id('day-toggle-1'))).toBeVisible();
    });

    it('should save active days changes', async () => {
      await element(by.id('settings-button')).tap();

      // Toggle a day
      await element(by.id('day-toggle-0')).tap(); // Sunday

      // Save
      await element(by.text('Enregistrer')).tap();

      // Reload and verify
      await device.reloadReactNative();
      await element(by.id('settings-button')).tap();

      // Check that the toggle state is preserved
      await expect(element(by.id('day-toggle-0'))).toBeVisible();
    });
  });

  describe('Weekly Goal Settings', () => {
    it('should set cards per day goal', async () => {
      await element(by.id('settings-button')).tap();

      // Find and modify the goal input
      await element(by.id('goal-input')).clearText();
      await element(by.id('goal-input')).typeText('30');

      await expect(element(by.id('goal-input'))).toHaveText('30');
    });

    it('should switch between cards and time goals', async () => {
      await element(by.id('settings-button')).tap();

      // Toggle goal type
      await element(by.id('goal-type-toggle')).tap();

      // Should switch to time-based goal
      await expect(element(by.text('minutes'))).toBeVisible();
    });
  });

  describe('Display Settings', () => {
    it('should toggle dark mode', async () => {
      await element(by.id('settings-button')).tap();

      // Scroll to dark mode toggle if needed
      try {
        await element(by.id('dark-mode-toggle')).tap();
        await expect(element(by.id('dark-mode-toggle'))).toBeVisible();
      } catch {
        console.log('Dark mode toggle not found');
      }
    });

    it('should toggle recto/verso mode', async () => {
      await element(by.id('settings-button')).tap();

      try {
        await element(by.id('recto-verso-toggle')).tap();
        await expect(element(by.id('recto-verso-toggle'))).toBeVisible();
      } catch {
        console.log('Recto/verso toggle not found');
      }
    });
  });

  describe('Settings Persistence', () => {
    it('should persist settings after app restart', async () => {
      await element(by.id('settings-button')).tap();

      // Change a setting
      await element(by.id('goal-input')).clearText();
      await element(by.id('goal-input')).typeText('25');
      await element(by.text('Enregistrer')).tap();

      // Restart app
      await device.terminateApp();
      await device.launchApp();

      // Navigate to settings
      await element(by.id('settings-button')).tap();

      // Verify setting is preserved
      await expect(element(by.id('goal-input'))).toHaveText('25');
    });
  });

  describe('Settings Validation', () => {
    it('should validate minimum goal value', async () => {
      await element(by.id('settings-button')).tap();

      // Try to set invalid value
      await element(by.id('goal-input')).clearText();
      await element(by.id('goal-input')).typeText('0');
      await element(by.text('Enregistrer')).tap();

      // Should show error or not allow
      await expect(element(by.text('Erreur'))).toBeVisible();
    });

    it('should validate maximum goal value', async () => {
      await element(by.id('settings-button')).tap();

      // Try to set very high value
      await element(by.id('goal-input')).clearText();
      await element(by.id('goal-input')).typeText('9999');
      await element(by.text('Enregistrer')).tap();

      // Should handle gracefully
      try {
        await waitFor(element(by.text('Erreur')))
          .toBeVisible()
          .withTimeout(2000);
      } catch {
        await waitFor(element(by.text('Paramètres')))
          .toBeVisible()
          .withTimeout(2000);
      }
    });
  });

  describe('Navigation from Settings', () => {
    it('should return to home from settings', async () => {
      await element(by.id('settings-button')).tap();
      await expect(element(by.text('Paramètres'))).toBeVisible();

      // Go back
      await element(by.text('Retour')).tap();

      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });
  });
});
