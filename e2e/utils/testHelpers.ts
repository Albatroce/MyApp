import { by, element, expect, device, waitFor } from 'detox';

/**
 * E2E Test Helper Utilities
 * Provides common operations for Detox E2E tests
 */

/**
 * Wait for an element to be visible with custom timeout
 */
export async function waitForElement(testID: string, timeout: number = 5000): Promise<void> {
  await waitFor(element(by.id(testID)))
    .toBeVisible()
    .withTimeout(timeout);
}

/**
 * Wait for text to be visible
 */
export async function waitForText(text: string, timeout: number = 5000): Promise<void> {
  await waitFor(element(by.text(text)))
    .toBeVisible()
    .withTimeout(timeout);
}

/**
 * Tap on an element by testID
 */
export async function tapById(testID: string): Promise<void> {
  await element(by.id(testID)).tap();
}

/**
 * Tap on an element by text
 */
export async function tapByText(text: string): Promise<void> {
  await element(by.text(text)).tap();
}

/**
 * Type text into an input field
 */
export async function typeText(testID: string, text: string): Promise<void> {
  await element(by.id(testID)).typeText(text);
}

/**
 * Clear text from an input field
 */
export async function clearText(testID: string): Promise<void> {
  await element(by.id(testID)).clearText();
}

/**
 * Replace text in an input field
 */
export async function replaceText(testID: string, text: string): Promise<void> {
  await element(by.id(testID)).replaceText(text);
}

/**
 * Scroll to element in a scrollable view
 */
export async function scrollToElement(
  scrollViewID: string,
  elementID: string,
  direction: 'up' | 'down' = 'down'
): Promise<void> {
  await waitFor(element(by.id(elementID)))
    .toBeVisible()
    .whileElement(by.id(scrollViewID))
    .scroll(200, direction);
}

/**
 * Assert element is visible
 */
export async function assertVisible(testID: string): Promise<void> {
  await expect(element(by.id(testID))).toBeVisible();
}

/**
 * Assert text is visible
 */
export async function assertTextVisible(text: string): Promise<void> {
  await expect(element(by.text(text))).toBeVisible();
}

/**
 * Assert element is not visible
 */
export async function assertNotVisible(testID: string): Promise<void> {
  await expect(element(by.id(testID))).not.toBeVisible();
}

/**
 * Dismiss keyboard
 */
export async function dismissKeyboard(): Promise<void> {
  if (device.getPlatform() === 'ios') {
    await element(by.id('dismiss-keyboard')).tap();
  } else {
    await device.pressBack();
  }
}

/**
 * Navigate back (Android back button or iOS swipe)
 */
export async function goBack(): Promise<void> {
  if (device.getPlatform() === 'android') {
    await device.pressBack();
  } else {
    // For iOS, tap on back button if available
    try {
      await element(by.traits(['button']).and(by.label('Back'))).tap();
    } catch {
      // If no back button, try the retour text
      await element(by.text('Retour')).tap();
    }
  }
}

/**
 * Take a screenshot for debugging
 */
export async function takeScreenshot(name: string): Promise<string> {
  return await device.takeScreenshot(name);
}

/**
 * Reload the app
 */
export async function reloadApp(): Promise<void> {
  await device.reloadReactNative();
}

/**
 * Launch app with fresh state
 */
export async function launchAppFresh(): Promise<void> {
  await device.launchApp({ newInstance: true });
}

/**
 * Clear AsyncStorage (for clean test state)
 * Note: This requires a debug menu or special handling in the app
 */
export async function clearAppData(): Promise<void> {
  await device.launchApp({ delete: true });
}
