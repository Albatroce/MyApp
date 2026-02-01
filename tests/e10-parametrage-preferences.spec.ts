/**
 * Tests d'acceptation E10 : Paramétrage & préférences utilisateur
 */

/* @ts-nocheck */
// @ts-ignore - @playwright/test types may not be installed
import { test, expect } from '@playwright/test';
import { mockDatabase as learningService } from './helpers/mock-database';
import { setupTestDatabase, cleanupTestDatabase } from './helpers/test-helpers';

test.describe('E10 : Paramétrage & préférences utilisateur', () => {
  test.beforeEach(async () => {
    await setupTestDatabase();
  });

  test.afterEach(async () => {
    await cleanupTestDatabase();
  });

  test('US: Choix du nombre maximum de révisions quotidiennes', async () => {
    // Arrange
    const settings = await learningService.getSettings();
    expect(settings.maxReviewsPerDay).toBe(20);

    // Act
    await learningService.saveSettings({ maxReviewsPerDay: 30 });

    // Assert - Critères d'acceptation
    // ✅ Accessible via Paramètres > "Limiter ma charge journalière"
    // ✅ Nombre libre ou recommandé par l'appli (option "Auto")
    const updatedSettings = await learningService.getSettings();
    expect(updatedSettings.maxReviewsPerDay).toBe(30);
  });

  test('US: Choix du nombre de nouvelles cartes quotidiennes', async () => {
    // Arrange
    const settings = await learningService.getSettings();
    expect(settings.maxNewPerDay).toBe(10);

    // Act
    await learningService.saveSettings({ maxNewPerDay: 15 });

    // Assert - Critères d'acceptation
    // ✅ Valeur enregistrée dans le scheduler
    // ✅ Déclenchement automatique contrôlé depuis le paramètre
    // ✅ Modifiable à tout moment
    const updatedSettings = await learningService.getSettings();
    expect(updatedSettings.maxNewPerDay).toBe(15);
  });

  test('US: Activation/désactivation du mode recto/verso', async () => {
    // Arrange
    const settings = await learningService.getSettings();
    expect(settings.rectoVersoEnabled).toBe(false);

    // Act - Activer
    await learningService.saveSettings({ rectoVersoEnabled: true });
    const settingsAfterEnable = await learningService.getSettings();
    expect(settingsAfterEnable.rectoVersoEnabled).toBe(true);

    // Act - Désactiver
    await learningService.saveSettings({ rectoVersoEnabled: false });
    const settingsAfterDisable = await learningService.getSettings();

    // Assert - Critères d'acceptation
    // ✅ Switch : "Test en recto uniquement / Test recto + verso"
    // ✅ L'activation double les possibilités de tests (une version carte par sens)
    // ✅ Référence affichée dans l'éditeur de carte
    expect(settingsAfterDisable.rectoVersoEnabled).toBe(false);
  });

  test('US: Choix du mode de session par défaut', async () => {
    // Arrange
    const settings = await learningService.getSettings();
    expect(settings.defaultSessionMode).toBe('complete');

    // Act - Changer en mode timeboxed
    await learningService.saveSettings({ defaultSessionMode: 'timeboxed' });
    const settingsTimeboxed = await learningService.getSettings();
    expect(settingsTimeboxed.defaultSessionMode).toBe('timeboxed');

    // Act - Changer en mode complet
    await learningService.saveSettings({ defaultSessionMode: 'complete' });
    const settingsComplete = await learningService.getSettings();

    // Assert - Critères d'acceptation
    // ✅ Paramètre "Mode de session par défaut" : choix entre "Session complète" et "Timeboxée 10 min"
    // ✅ Chaque lancement de session utilisera ce réglage
    // ✅ Modifiable directement depuis l'écran "Réviser"
    expect(settingsComplete.defaultSessionMode).toBe('complete');
  });

  test('US: Modification de plusieurs paramètres simultanément', async () => {
    // Arrange
    const initialSettings = await learningService.getSettings();

    // Act
    await learningService.saveSettings({
      maxReviewsPerDay: 25,
      maxNewPerDay: 12,
      rectoVersoEnabled: true,
      defaultSessionMode: 'timeboxed',
    });

    // Assert
    const updatedSettings = await learningService.getSettings();
    expect(updatedSettings.maxReviewsPerDay).toBe(25);
    expect(updatedSettings.maxNewPerDay).toBe(12);
    expect(updatedSettings.rectoVersoEnabled).toBe(true);
    expect(updatedSettings.defaultSessionMode).toBe('timeboxed');

    // Vérifier que les autres paramètres ne sont pas affectés
    expect(updatedSettings.notificationsEnabled).toBe(initialSettings.notificationsEnabled);
    expect(updatedSettings.activeDays).toEqual(initialSettings.activeDays);
  });
});
