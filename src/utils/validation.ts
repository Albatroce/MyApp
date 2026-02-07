/**
 * Input validation utilities for the learning service.
 * Provides consistent validation across the app.
 */

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface CardInput {
  deckId: string;
  question: string;
  answer: string;
  sectionId?: string;
  image?: string;
  tags?: string[];
  direction?: 'recto' | 'verso' | 'both';
}

export interface SettingsInput {
  maxReviewsPerDay?: number;
  maxNewPerDay?: number;
  activeDays?: number[];
  notificationsEnabled?: boolean;
  rectoVersoEnabled?: boolean;
  defaultSessionMode?: 'complete' | 'timeboxed';
  weeklyGoalType?: 'cards' | 'time';
  weeklyGoalValue?: number;
  theme?: 'light' | 'dark' | 'auto';
}

// Constants for validation limits
export const LIMITS = {
  QUESTION_MAX_LENGTH: 5000,
  ANSWER_MAX_LENGTH: 10000,
  TAG_MAX_LENGTH: 100,
  MAX_TAGS_PER_CARD: 20,
  DECK_NAME_MAX_LENGTH: 200,
  SECTION_NAME_MAX_LENGTH: 200,
  MAX_REVIEWS_PER_DAY: 500,
  MIN_REVIEWS_PER_DAY: 1,
  MAX_NEW_PER_DAY: 200,
  MIN_NEW_PER_DAY: 0,
  MAX_WEEKLY_GOAL: 1000,
  MIN_WEEKLY_GOAL: 1,
  CSV_MAX_CARDS: 200,
  IMAGE_URL_MAX_LENGTH: 2000,
} as const;

/**
 * Validates a card input before creation or update.
 */
export function validateCardInput(card: CardInput): ValidationResult {
  const errors: string[] = [];

  // Required fields
  if (!card.deckId || typeof card.deckId !== 'string' || !card.deckId.trim()) {
    errors.push('Deck ID is required');
  }

  if (!card.question || typeof card.question !== 'string' || !card.question.trim()) {
    errors.push('Question is required');
  } else if (card.question.length > LIMITS.QUESTION_MAX_LENGTH) {
    errors.push(`Question exceeds maximum length of ${LIMITS.QUESTION_MAX_LENGTH} characters`);
  }

  if (!card.answer || typeof card.answer !== 'string' || !card.answer.trim()) {
    errors.push('Answer is required');
  } else if (card.answer.length > LIMITS.ANSWER_MAX_LENGTH) {
    errors.push(`Answer exceeds maximum length of ${LIMITS.ANSWER_MAX_LENGTH} characters`);
  }

  // Optional field validation
  if (card.image && card.image.length > LIMITS.IMAGE_URL_MAX_LENGTH) {
    errors.push(`Image URL exceeds maximum length of ${LIMITS.IMAGE_URL_MAX_LENGTH} characters`);
  }

  if (card.tags) {
    if (!Array.isArray(card.tags)) {
      errors.push('Tags must be an array');
    } else {
      if (card.tags.length > LIMITS.MAX_TAGS_PER_CARD) {
        errors.push(`Cannot have more than ${LIMITS.MAX_TAGS_PER_CARD} tags per card`);
      }
      card.tags.forEach((tag, index) => {
        if (typeof tag !== 'string') {
          errors.push(`Tag at index ${index} must be a string`);
        } else if (tag.length > LIMITS.TAG_MAX_LENGTH) {
          errors.push(
            `Tag "${tag.substring(0, 20)}..." exceeds maximum length of ${
              LIMITS.TAG_MAX_LENGTH
            } characters`
          );
        }
      });
    }
  }

  if (card.direction && !['recto', 'verso', 'both'].includes(card.direction)) {
    errors.push('Direction must be "recto", "verso", or "both"');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates settings input before saving.
 */
export function validateSettingsInput(settings: SettingsInput): ValidationResult {
  const errors: string[] = [];

  if (settings.maxReviewsPerDay !== undefined) {
    if (
      typeof settings.maxReviewsPerDay !== 'number' ||
      !Number.isInteger(settings.maxReviewsPerDay)
    ) {
      errors.push('Max reviews per day must be an integer');
    } else if (
      settings.maxReviewsPerDay < LIMITS.MIN_REVIEWS_PER_DAY ||
      settings.maxReviewsPerDay > LIMITS.MAX_REVIEWS_PER_DAY
    ) {
      errors.push(
        `Max reviews per day must be between ${LIMITS.MIN_REVIEWS_PER_DAY} and ${LIMITS.MAX_REVIEWS_PER_DAY}`
      );
    }
  }

  if (settings.maxNewPerDay !== undefined) {
    if (typeof settings.maxNewPerDay !== 'number' || !Number.isInteger(settings.maxNewPerDay)) {
      errors.push('Max new cards per day must be an integer');
    } else if (
      settings.maxNewPerDay < LIMITS.MIN_NEW_PER_DAY ||
      settings.maxNewPerDay > LIMITS.MAX_NEW_PER_DAY
    ) {
      errors.push(
        `Max new cards per day must be between ${LIMITS.MIN_NEW_PER_DAY} and ${LIMITS.MAX_NEW_PER_DAY}`
      );
    }
  }

  if (settings.activeDays !== undefined) {
    if (!Array.isArray(settings.activeDays)) {
      errors.push('Active days must be an array');
    } else {
      const validDays = [0, 1, 2, 3, 4, 5, 6];
      settings.activeDays.forEach(day => {
        if (!validDays.includes(day)) {
          errors.push(`Invalid day value: ${day}. Must be 0-6 (Sunday-Saturday)`);
        }
      });
    }
  }

  if (settings.defaultSessionMode !== undefined) {
    if (!['complete', 'timeboxed'].includes(settings.defaultSessionMode)) {
      errors.push('Default session mode must be "complete" or "timeboxed"');
    }
  }

  if (settings.weeklyGoalType !== undefined) {
    if (!['cards', 'time'].includes(settings.weeklyGoalType)) {
      errors.push('Weekly goal type must be "cards" or "time"');
    }
  }

  if (settings.weeklyGoalValue !== undefined) {
    if (
      typeof settings.weeklyGoalValue !== 'number' ||
      !Number.isInteger(settings.weeklyGoalValue)
    ) {
      errors.push('Weekly goal value must be an integer');
    } else if (
      settings.weeklyGoalValue < LIMITS.MIN_WEEKLY_GOAL ||
      settings.weeklyGoalValue > LIMITS.MAX_WEEKLY_GOAL
    ) {
      errors.push(
        `Weekly goal value must be between ${LIMITS.MIN_WEEKLY_GOAL} and ${LIMITS.MAX_WEEKLY_GOAL}`
      );
    }
  }

  if (settings.theme !== undefined) {
    if (!['light', 'dark', 'auto'].includes(settings.theme)) {
      errors.push('Theme must be "light", "dark", or "auto"');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates CSV import data.
 */
export function validateCSVRow(
  row: { question: string; answer: string; tags?: string; direction?: string },
  lineNumber: number
): ValidationResult {
  const errors: string[] = [];

  if (!row.question || !row.question.trim()) {
    errors.push(`Line ${lineNumber}: Question is required`);
  } else if (row.question.length > LIMITS.QUESTION_MAX_LENGTH) {
    errors.push(`Line ${lineNumber}: Question exceeds maximum length`);
  }

  if (!row.answer || !row.answer.trim()) {
    errors.push(`Line ${lineNumber}: Answer is required`);
  } else if (row.answer.length > LIMITS.ANSWER_MAX_LENGTH) {
    errors.push(`Line ${lineNumber}: Answer exceeds maximum length`);
  }

  if (row.direction && !['recto', 'verso', 'both'].includes(row.direction.toLowerCase())) {
    errors.push(`Line ${lineNumber}: Invalid direction "${row.direction}"`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitizes a string input by trimming whitespace.
 */
export function sanitizeString(input: string | undefined | null): string {
  if (typeof input !== 'string') return '';
  return input.trim();
}

/**
 * Sanitizes tags array by trimming and filtering empty values.
 */
export function sanitizeTags(tags: string[] | undefined | null): string[] {
  if (!Array.isArray(tags)) return [];
  return tags.map(tag => (typeof tag === 'string' ? tag.trim() : '')).filter(tag => tag.length > 0);
}
