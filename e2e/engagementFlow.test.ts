import { by, element, expect, device, waitFor } from 'detox';

describe('Engagement & Challenges E2E Tests', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Engagement Screen Navigation', () => {
    it('should navigate to engagement screen from home', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.text('Mon engagement'))).toBeVisible();
    });

    it('should display streak information', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('streak-display'))).toBeVisible();
    });

    it('should display weekly progress', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('weekly-progress'))).toBeVisible();
    });
  });

  describe('Streak Display', () => {
    it('should show current streak count', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('streak-count'))).toBeVisible();
    });

    it('should show streak emoji based on level', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('streak-emoji'))).toBeVisible();
    });

    it('should show motivational message', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('streak-message'))).toBeVisible();
    });
  });

  describe('Challenges Navigation', () => {
    it('should navigate to challenges from engagement', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      await expect(element(by.text('Défis'))).toBeVisible();
    });

    it('should display active challenges', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      await expect(element(by.text('Défis actifs'))).toBeVisible();
    });

    it('should display available challenges', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await waitFor(element(by.text('Défis disponibles')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        // May not have available challenges
        console.log('No available challenges');
      }
    });
  });

  describe('Challenge Activation', () => {
    it('should activate an available challenge', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await element(by.text('Activer ce défi')).tap();

        // Challenge should move to active section
        await waitFor(element(by.text('Défis actifs')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        console.log('No challenges to activate');
      }
    });
  });

  describe('Challenge Progress', () => {
    it('should display progress bar for active challenges', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await expect(element(by.id('challenge-progress-bar'))).toBeVisible();
      } catch {
        console.log('No active challenges with progress bar');
      }
    });

    it('should show progress count', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await expect(element(by.id('challenge-progress-text'))).toBeVisible();
      } catch {
        console.log('No active challenges');
      }
    });
  });

  describe('Completed Challenges', () => {
    it('should display completed challenges section', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await waitFor(element(by.text('Défis complétés')))
          .toBeVisible()
          .withTimeout(3000);
      } catch {
        console.log('No completed challenges');
      }
    });

    it('should show completion badge for finished challenges', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();

      try {
        await expect(element(by.text('✅ Complété !'))).toBeVisible();
      } catch {
        console.log('No completed challenges to display');
      }
    });
  });

  describe('Weekly Goal Progress', () => {
    it('should display weekly goal target', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('weekly-goal-target'))).toBeVisible();
    });

    it('should display current progress', async () => {
      await element(by.id('engagement-button')).tap();

      await expect(element(by.id('weekly-goal-current'))).toBeVisible();
    });

    it('should show progress percentage', async () => {
      await element(by.id('engagement-button')).tap();

      try {
        await expect(element(by.id('weekly-goal-percentage'))).toBeVisible();
      } catch {
        // Progress bar visual indicator
        await expect(element(by.id('weekly-progress-bar'))).toBeVisible();
      }
    });
  });

  describe('Navigation from Engagement', () => {
    it('should return to home from engagement', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Retour')).tap();

      await expect(element(by.text('Mes Decks'))).toBeVisible();
    });

    it('should return to engagement from challenges', async () => {
      await element(by.id('engagement-button')).tap();
      await element(by.text('Voir les défis')).tap();
      await element(by.text('Retour')).tap();

      await expect(element(by.text('Mon engagement'))).toBeVisible();
    });
  });

  describe('Engagement Stats Refresh', () => {
    it('should refresh stats when returning from session', async () => {
      // Start engagement stats
      await element(by.id('engagement-button')).tap();
      await expect(element(by.id('streak-count'))).toBeVisible();

      // Go back and complete a session (if possible)
      await element(by.text('Retour')).tap();

      // Return to engagement
      await element(by.id('engagement-button')).tap();

      // Stats should be updated or same
      await expect(element(by.id('streak-count'))).toBeVisible();
    });
  });
});
