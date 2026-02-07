import {
  validateCardInput,
  validateSettingsInput,
  validateCSVRow,
  sanitizeString,
  sanitizeTags,
  LIMITS,
} from './validation';

describe('validation utilities', () => {
  describe('validateCardInput', () => {
    it('should pass for valid card input', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'What is React?',
        answer: 'A JavaScript library for building UIs',
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail when deckId is missing', () => {
      const result = validateCardInput({
        deckId: '',
        question: 'What is React?',
        answer: 'A JavaScript library',
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Deck ID is required');
    });

    it('should fail when question is missing', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: '',
        answer: 'A JavaScript library',
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Question is required');
    });

    it('should fail when answer is missing', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'What is React?',
        answer: '   ',
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Answer is required');
    });

    it('should fail when question exceeds max length', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'a'.repeat(LIMITS.QUESTION_MAX_LENGTH + 1),
        answer: 'Answer',
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Question exceeds maximum length');
    });

    it('should fail when answer exceeds max length', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'Question',
        answer: 'a'.repeat(LIMITS.ANSWER_MAX_LENGTH + 1),
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Answer exceeds maximum length');
    });

    it('should fail when too many tags', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'Question',
        answer: 'Answer',
        tags: Array(LIMITS.MAX_TAGS_PER_CARD + 1).fill('tag'),
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Cannot have more than');
    });

    it('should fail for invalid direction', () => {
      const result = validateCardInput({
        deckId: 'deck-123',
        question: 'Question',
        answer: 'Answer',
        direction: 'invalid' as any,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Direction must be "recto", "verso", or "both"');
    });

    it('should accept valid direction values', () => {
      const directions: Array<'recto' | 'verso' | 'both'> = ['recto', 'verso', 'both'];
      directions.forEach(direction => {
        const result = validateCardInput({
          deckId: 'deck-123',
          question: 'Question',
          answer: 'Answer',
          direction,
        });
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validateSettingsInput', () => {
    it('should pass for valid settings', () => {
      const result = validateSettingsInput({
        maxReviewsPerDay: 20,
        maxNewPerDay: 10,
        activeDays: [1, 2, 3, 4, 5],
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail when maxReviewsPerDay is too low', () => {
      const result = validateSettingsInput({
        maxReviewsPerDay: 0,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Max reviews per day must be between');
    });

    it('should fail when maxReviewsPerDay is too high', () => {
      const result = validateSettingsInput({
        maxReviewsPerDay: LIMITS.MAX_REVIEWS_PER_DAY + 1,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Max reviews per day must be between');
    });

    it('should fail when maxNewPerDay is negative', () => {
      const result = validateSettingsInput({
        maxNewPerDay: -1,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Max new cards per day must be between');
    });

    it('should fail for invalid activeDays values', () => {
      const result = validateSettingsInput({
        activeDays: [1, 2, 7], // 7 is invalid
      });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Invalid day value: 7');
    });

    it('should fail for invalid defaultSessionMode', () => {
      const result = validateSettingsInput({
        defaultSessionMode: 'invalid' as any,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Default session mode must be "complete" or "timeboxed"');
    });

    it('should fail for invalid weeklyGoalType', () => {
      const result = validateSettingsInput({
        weeklyGoalType: 'invalid' as any,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Weekly goal type must be "cards" or "time"');
    });

    it('should fail for invalid theme', () => {
      const result = validateSettingsInput({
        theme: 'blue' as any,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Theme must be "light", "dark", or "auto"');
    });

    it('should accept valid theme values', () => {
      const themes: Array<'light' | 'dark' | 'auto'> = ['light', 'dark', 'auto'];
      themes.forEach(theme => {
        const result = validateSettingsInput({ theme });
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validateCSVRow', () => {
    it('should pass for valid CSV row', () => {
      const result = validateCSVRow({ question: 'What is React?', answer: 'A library' }, 2);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail when question is empty', () => {
      const result = validateCSVRow({ question: '', answer: 'A library' }, 5);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Line 5: Question is required');
    });

    it('should fail when answer is empty', () => {
      const result = validateCSVRow({ question: 'What is React?', answer: '' }, 3);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Line 3: Answer is required');
    });

    it('should fail for invalid direction', () => {
      const result = validateCSVRow({ question: 'Q', answer: 'A', direction: 'invalid' }, 4);
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Line 4: Invalid direction');
    });
  });

  describe('sanitizeString', () => {
    it('should trim whitespace', () => {
      expect(sanitizeString('  hello  ')).toBe('hello');
    });

    it('should return empty string for null', () => {
      expect(sanitizeString(null)).toBe('');
    });

    it('should return empty string for undefined', () => {
      expect(sanitizeString(undefined)).toBe('');
    });

    it('should return empty string for non-string', () => {
      expect(sanitizeString(123 as any)).toBe('');
    });
  });

  describe('sanitizeTags', () => {
    it('should trim and filter tags', () => {
      expect(sanitizeTags(['  tag1  ', '', 'tag2', '  '])).toEqual(['tag1', 'tag2']);
    });

    it('should return empty array for null', () => {
      expect(sanitizeTags(null)).toEqual([]);
    });

    it('should return empty array for undefined', () => {
      expect(sanitizeTags(undefined)).toEqual([]);
    });

    it('should handle non-string elements', () => {
      expect(sanitizeTags(['tag1', 123 as any, 'tag2'])).toEqual(['tag1', 'tag2']);
    });
  });
});
