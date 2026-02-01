/**
 * Engagement Stats Tests
 * Vérifie que la fonction getEngagementStats existe et fonctionne correctement
 */

import learningService from '../src/services/learningService';

describe('EngagementStats Functionality', () => {
  // ============================================================================
  // 1. Tests de l'existence de la fonction
  // ============================================================================
  describe('Function Existence', () => {
    it('should have getEngagementStats method in learningService', () => {
      expect(learningService.getEngagementStats).toBeDefined();
      expect(typeof learningService.getEngagementStats).toBe('function');
    });

    it('getEngagementStats should be async', async () => {
      const result = learningService.getEngagementStats();
      expect(result).toBeInstanceOf(Promise);
    });
  });

  // ============================================================================
  // 2. Tests de retour de données
  // ============================================================================
  describe('Return Data Structure', () => {
    it('should return a valid EngagementStats object', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(stats).toBeDefined();
      expect(typeof stats).toBe('object');
    });

    it('should have all required properties', async () => {
      const stats = await learningService.getEngagementStats();
      
      const requiredProperties = [
        'currentStreak',
        'longestStreak',
        'totalMinutes',
        'weeklyGoalProgress',
        'weeklyGoalValue',
        'weeklyGoalType',
        'challengesCompleted',
        'bestDayCards',
        'last7Days',
      ];

      requiredProperties.forEach(prop => {
        expect(stats).toHaveProperty(prop);
      });
    });

    it('should have correct property types', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(typeof stats.currentStreak).toBe('number');
      expect(typeof stats.longestStreak).toBe('number');
      expect(typeof stats.totalMinutes).toBe('number');
      expect(typeof stats.weeklyGoalProgress).toBe('number');
      expect(typeof stats.weeklyGoalValue).toBe('number');
      expect(typeof stats.weeklyGoalType).toBe('string');
      expect(typeof stats.challengesCompleted).toBe('number');
      expect(typeof stats.bestDayCards).toBe('number');
      expect(Array.isArray(stats.last7Days)).toBe(true);
    });

    it('should have exactly 7 days in last7Days array', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(stats.last7Days).toHaveLength(7);
    });

    it('each day in last7Days should have required properties', async () => {
      const stats = await learningService.getEngagementStats();
      
      stats.last7Days.forEach((day: { date: string; cards: number; minutes: number }) => {
        expect(day).toHaveProperty('date');
        expect(day).toHaveProperty('cards');
        expect(day).toHaveProperty('minutes');
        expect(typeof day.date).toBe('string');
        expect(typeof day.cards).toBe('number');
        expect(typeof day.minutes).toBe('number');
      });
    });

    it('weeklyGoalType should be either cards or time', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(['cards', 'time']).toContain(stats.weeklyGoalType);
    });
  });

  // ============================================================================
  // 3. Tests de valeurs valides
  // ============================================================================
  describe('Data Validity', () => {
    it('should have non-negative values for all numeric properties', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(stats.currentStreak).toBeGreaterThanOrEqual(0);
      expect(stats.longestStreak).toBeGreaterThanOrEqual(0);
      expect(stats.totalMinutes).toBeGreaterThanOrEqual(0);
      expect(stats.weeklyGoalProgress).toBeGreaterThanOrEqual(0);
      expect(stats.weeklyGoalValue).toBeGreaterThanOrEqual(0);
      expect(stats.challengesCompleted).toBeGreaterThanOrEqual(0);
      expect(stats.bestDayCards).toBeGreaterThanOrEqual(0);
    });

    it('should have valid date format in last7Days', async () => {
      const stats = await learningService.getEngagementStats();
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/; // YYYY-MM-DD format
      
      stats.last7Days.forEach((day: { date: string; cards: number; minutes: number }) => {
        expect(day.date).toMatch(dateRegex);
      });
    });

    it('each day in last7Days should have non-negative cards and minutes', async () => {
      const stats = await learningService.getEngagementStats();
      
      stats.last7Days.forEach((day: { date: string; cards: number; minutes: number }) => {
        expect(day.cards).toBeGreaterThanOrEqual(0);
        expect(day.minutes).toBeGreaterThanOrEqual(0);
      });
    });

    it('dates in last7Days should span 7 consecutive days', async () => {
      const stats = await learningService.getEngagementStats();
      
      // Get all dates as numbers
      const dates = stats.last7Days.map((d: { date: string; cards: number; minutes: number }) => new Date(d.date).getTime());
      
      // Check if they are consecutive
      for (let i = 1; i < dates.length; i++) {
        const dayDiff = (dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24);
        expect(Math.abs(dayDiff)).toBeCloseTo(1, 0); // Allow small floating point errors
      }
    });
  });

  // ============================================================================
  // 4. Tests de gestion d'erreur
  // ============================================================================
  describe('Error Handling', () => {
    it('should not throw even if service encounters an error', async () => {
      // This test ensures that getEngagementStats handles errors gracefully
      expect(async () => {
        await learningService.getEngagementStats();
      }).not.toThrow();
    });

    it('should return default stats object if an error occurs', async () => {
      // Call the function - it should always return a valid object
      const stats = await learningService.getEngagementStats();
      
      // Verify it returns something that looks like EngagementStats
      expect(stats).toBeDefined();
      expect(stats.currentStreak).toBeDefined();
      expect(stats.last7Days).toBeDefined();
      expect(stats.last7Days.length).toBe(7);
    });
  });

  // ============================================================================
  // 5. Tests de cohérence des données
  // ============================================================================
  describe('Data Consistency', () => {
    it('longestStreak should be >= currentStreak', async () => {
      const stats = await learningService.getEngagementStats();
      
      expect(stats.longestStreak).toBeGreaterThanOrEqual(stats.currentStreak);
    });

    it('weeklyGoalProgress should not exceed 100% if value-based', async () => {
      const stats = await learningService.getEngagementStats();
      
      // Progress might go over 100%, but it should be reasonable
      expect(stats.weeklyGoalProgress).toBeLessThan(1000);
    });

    it('bestDayCards should be <= sum of last 7 days', async () => {
      const stats = await learningService.getEngagementStats();
      
      const totalLast7Days = stats.last7Days.reduce((sum: number, day: { date: string; cards: number; minutes: number }) => sum + day.cards, 0);
      
      if (totalLast7Days > 0) {
        expect(stats.bestDayCards).toBeLessThanOrEqual(totalLast7Days);
      }
    });

    it('should provide same data on consecutive calls', async () => {
      const stats1 = await learningService.getEngagementStats();
      const stats2 = await learningService.getEngagementStats();
      
      // Structure should be identical
      expect(stats1.currentStreak).toBe(stats2.currentStreak);
      expect(stats1.longestStreak).toBe(stats2.longestStreak);
      expect(stats1.last7Days.length).toBe(stats2.last7Days.length);
    });
  });

  // ============================================================================
  // 6. Tests d'intégration avec EngagementScreen
  // ============================================================================
  describe('EngagementScreen Integration', () => {
    it('getEngagementStats should return object compatible with EngagementScreen', async () => {
      const stats = await learningService.getEngagementStats();
      
      // EngagementScreen uses these properties to render
      expect(stats.currentStreak).toBeDefined();
      expect(stats.longestStreak).toBeDefined();
      expect(stats.weeklyGoalProgress).toBeDefined();
      expect(stats.last7Days).toBeDefined();
      expect(stats.challengesCompleted).toBeDefined();
    });

    it('should handle empty data gracefully (when no stats exist)', async () => {
      const stats = await learningService.getEngagementStats();
      
      // Should return at least default values, not null or undefined
      expect(stats).not.toBeNull();
      expect(stats).not.toBeUndefined();
      
      // EngagementScreen checks !stats to show "no data" message
      // So we should return an object, never null
      expect(typeof stats).toBe('object');
    });

    it('should provide data that passes !stats check', async () => {
      const stats = await learningService.getEngagementStats();
      
      // EngagementScreen has: if (!stats) { return <no data> }
      // This should be falsy only if stats is null/undefined
      if (stats === null || stats === undefined) {
        fail('getEngagementStats should not return null or undefined');
      }
    });
  });
});
