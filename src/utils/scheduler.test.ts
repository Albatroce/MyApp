/**
 * Unit Tests for FSRS Scheduler
 *
 * Tests the Free Spaced Repetition Scheduler implementation
 * - Clear test descriptions
 * - AAA pattern (Arrange, Act, Assert)
 * - Edge cases covered
 * - Comprehensive coverage
 */

import { fsrs } from './scheduler';

// Type for card ratings
type Rating = 'again' | 'hard' | 'good' | 'easy';

describe('FSRS Scheduler', () => {
  describe('initializeCard', () => {
    it('should initialize a new card with default values', () => {
      // Act
      const card = fsrs.initializeCard();

      // Assert
      expect(card.status).toBe('new');
      expect(card.stability).toBe(0.5);
      expect(card.difficulty).toBe(2.5);
      expect(card.interval).toBe(0);
      expect(card.nextDue).toBeDefined();
    });

    it('should set nextDue to current time for immediate availability', () => {
      // Arrange
      const before = new Date();

      // Act
      const card = fsrs.initializeCard();

      // Assert
      const nextDue = new Date(card.nextDue);
      const after = new Date();
      expect(nextDue.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(nextDue.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('calculateRecallProbability', () => {
    it('should return 1.0 for recently reviewed cards', () => {
      // Arrange
      const stability = 1.0;
      const lastReviewDate = new Date().toISOString();

      // Act
      const probability = fsrs.calculateRecallProbability(stability, lastReviewDate);

      // Assert - use toBeCloseTo for floating point comparison
      expect(probability).toBeCloseTo(1.0, 5);
    });

    it('should return lower probability for older reviews', () => {
      // Arrange
      const stability = 1.0;
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1); // 1 day ago

      // Act
      const probability = fsrs.calculateRecallProbability(stability, pastDate.toISOString());

      // Assert
      expect(probability).toBeLessThan(1.0);
      expect(probability).toBeGreaterThan(0);
    });

    it('should return 1.0 for invalid stability', () => {
      // Arrange
      const stability = 0;
      const lastReviewDate = new Date().toISOString();

      // Act
      const probability = fsrs.calculateRecallProbability(stability, lastReviewDate);

      // Assert
      expect(probability).toBe(1.0);
    });

    it('should decrease exponentially with time', () => {
      // Arrange
      const stability = 1.0;
      const date1 = new Date();
      date1.setDate(date1.getDate() - 1);
      const date2 = new Date();
      date2.setDate(date2.getDate() - 2);

      // Act
      const prob1 = fsrs.calculateRecallProbability(stability, date1.toISOString());
      const prob2 = fsrs.calculateRecallProbability(stability, date2.toISOString());

      // Assert
      expect(prob2).toBeLessThan(prob1);
    });
  });

  describe('updateParameters', () => {
    describe('with Again rating', () => {
      it('should increase difficulty', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeGreaterThan(difficulty);
      });

      it('should decrease stability', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeLessThan(stability);
      });

      it('should set status to learning', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStatus).toBe('learning');
      });

      it('should set minimum interval', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.interval).toBe(0.1); // ~2.4 hours
      });
    });

    describe('with Hard rating', () => {
      it('should increase difficulty slightly', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'hard';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeGreaterThan(difficulty);
        expect(result.newDifficulty).toBeLessThan(difficulty + 0.3); // Less than Again
      });

      it('should decrease stability moderately', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'hard';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeLessThan(stability);
        expect(result.newStability).toBe(0.5); // STABILITY_HARD = 0.5
      });
    });

    describe('with Good rating', () => {
      it('should decrease difficulty', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'good';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeLessThan(difficulty);
      });

      it('should increase stability', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'good';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeGreaterThan(stability);
      });

      it('should set status to review', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'good';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStatus).toBe('review');
      });

      it('should set interval based on stability', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'good';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.interval).toBeGreaterThanOrEqual(1.0); // MIN_INTERVAL_GOOD
      });
    });

    describe('with Easy rating', () => {
      it('should decrease difficulty significantly', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'easy';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeLessThan(difficulty);
      });

      it('should increase stability significantly', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'easy';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeGreaterThan(stability);
        expect(result.newStability).toBe(2.5); // STABILITY_EASY = 2.5
      });

      it('should set longest interval', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 2.5;
        const rating: Rating = 'easy';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.interval).toBeGreaterThanOrEqual(2.0); // MIN_INTERVAL_EASY
      });
    });

    describe('Edge cases', () => {
      it('should not exceed maximum difficulty', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 4.9; // Near max
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeLessThanOrEqual(5.0);
      });

      it('should not go below minimum difficulty', () => {
        // Arrange
        const stability = 1.0;
        const difficulty = 1.1; // Near min
        const rating: Rating = 'easy';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newDifficulty).toBeGreaterThanOrEqual(1.0);
      });

      it('should not go below minimum stability', () => {
        // Arrange
        const stability = 0.2; // Low stability
        const difficulty = 2.5;
        const rating: Rating = 'again';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeGreaterThanOrEqual(0.1);
      });

      it('should cap stability at 365 days', () => {
        // Arrange
        const stability = 200; // High stability
        const difficulty = 2.5;
        const rating: Rating = 'easy';

        // Act
        const result = fsrs.updateParameters(stability, difficulty, rating);

        // Assert
        expect(result.newStability).toBeLessThanOrEqual(365);
      });
    });
  });

  describe('calculateInterval', () => {
    it('should return interval based on rating', () => {
      // Arrange
      const stability = 1.0;
      const difficulty = 2.5;

      // Act
      const againInterval = fsrs.calculateInterval(stability, difficulty, 'again');
      const hardInterval = fsrs.calculateInterval(stability, difficulty, 'hard');
      const goodInterval = fsrs.calculateInterval(stability, difficulty, 'good');
      const easyInterval = fsrs.calculateInterval(stability, difficulty, 'easy');

      // Assert
      expect(againInterval).toBeLessThan(hardInterval);
      expect(hardInterval).toBeLessThan(goodInterval);
      expect(goodInterval).toBeLessThan(easyInterval);
    });
  });

  describe('getNextDueDate', () => {
    it('should return a future date for positive interval', () => {
      // Arrange
      const interval = 1; // 1 day

      // Act
      const nextDue = fsrs.getNextDueDate(interval);
      const nextDueDate = new Date(nextDue);

      // Assert
      expect(nextDueDate.getTime()).toBeGreaterThan(new Date().getTime());
    });

    it('should add correct number of days', () => {
      // Arrange
      const interval = 7; // 7 days
      const now = new Date();

      // Act
      const nextDue = fsrs.getNextDueDate(interval);
      const nextDueDate = new Date(nextDue);

      // Assert
      const diffDays = (nextDueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      expect(Math.round(diffDays)).toBe(7);
    });
  });

  describe('isDue', () => {
    it('should return true for past dates', () => {
      // Arrange
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      // Act
      const result = fsrs.isDue(pastDate.toISOString());

      // Assert
      expect(result).toBe(true);
    });

    it('should return true for current time', () => {
      // Arrange
      const now = new Date().toISOString();

      // Act
      const result = fsrs.isDue(now);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for future dates', () => {
      // Arrange
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);

      // Act
      const result = fsrs.isDue(futureDate.toISOString());

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('isActiveDay', () => {
    it('should return true when day is in activeDays', () => {
      // Arrange
      const dayOfWeek = 1; // Monday
      const activeDays = [1, 2, 3, 4, 5]; // Monday-Friday

      // Act
      const result = fsrs.isActiveDay(dayOfWeek, activeDays);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when day is not in activeDays', () => {
      // Arrange
      const dayOfWeek = 0; // Sunday
      const activeDays = [1, 2, 3, 4, 5]; // Monday-Friday

      // Act
      const result = fsrs.isActiveDay(dayOfWeek, activeDays);

      // Assert
      expect(result).toBe(false);
    });

    it('should handle all days active', () => {
      // Arrange
      const activeDays = [0, 1, 2, 3, 4, 5, 6]; // All days

      // Act & Assert
      for (let day = 0; day <= 6; day++) {
        expect(fsrs.isActiveDay(day, activeDays)).toBe(true);
      }
    });

    it('should handle empty activeDays', () => {
      // Arrange
      const activeDays: number[] = [];

      // Act & Assert
      expect(fsrs.isActiveDay(1, activeDays)).toBe(false);
    });
  });

  describe('Rating progression', () => {
    it('should have intervals in order: Again < Hard < Good < Easy', () => {
      // Arrange
      const stability = 2.0;
      const difficulty = 2.5;

      // Act
      const resultAgain = fsrs.updateParameters(stability, difficulty, 'again');
      const resultHard = fsrs.updateParameters(stability, difficulty, 'hard');
      const resultGood = fsrs.updateParameters(stability, difficulty, 'good');
      const resultEasy = fsrs.updateParameters(stability, difficulty, 'easy');

      // Assert
      expect(resultAgain.interval).toBeLessThan(resultHard.interval);
      expect(resultHard.interval).toBeLessThan(resultGood.interval);
      expect(resultGood.interval).toBeLessThan(resultEasy.interval);
    });

    it('should produce deterministic results for same input', () => {
      // Arrange
      const stability = 1.5;
      const difficulty = 2.5;
      const rating: Rating = 'good';

      // Act
      const result1 = fsrs.updateParameters(stability, difficulty, rating);
      const result2 = fsrs.updateParameters(stability, difficulty, rating);

      // Assert
      expect(result1.newStability).toBe(result2.newStability);
      expect(result1.newDifficulty).toBe(result2.newDifficulty);
      expect(result1.interval).toBe(result2.interval);
    });
  });
});
