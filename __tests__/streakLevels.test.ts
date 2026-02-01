import {
  getStreakLevel,
  getStreakColor,
  getStreakEmoji,
  getStreakVerbatim,
  STREAK_LEVELS,
} from '../src/utils/streakLevels';

describe('Streak Levels', () => {
  describe('STREAK_LEVELS configuration', () => {
    it('should have 7 levels defined', () => {
      expect(STREAK_LEVELS).toHaveLength(7);
    });

    it('should have all required properties in each level', () => {
      STREAK_LEVELS.forEach((level) => {
        expect(level).toHaveProperty('level');
        expect(level).toHaveProperty('minDays');
        expect(level).toHaveProperty('maxDays');
        expect(level).toHaveProperty('color');
        expect(level).toHaveProperty('emoji');
        expect(level).toHaveProperty('verbatim');
      });
    });
  });

  describe('Level 1: Reprise (0 days)', () => {
    it('should return correct level for 0 days', () => {
      const level = getStreakLevel(0);
      expect(level.level).toBe(1);
      expect(level.minDays).toBe(0);
      expect(level.maxDays).toBe(0);
    });

    it('should have correct color for level 1', () => {
      expect(getStreakColor(0)).toBe('#6B7280');
    });

    it('should have correct emoji for level 1', () => {
      expect(getStreakEmoji(0)).toBe('💤');
    });

    it('should have correct verbatim for level 1', () => {
      expect(getStreakVerbatim(0)).toBe("Repars de zéro : on s'y remet aujourd'hui.");
    });
  });

  describe('Level 2: Première impulsion (1-2 days)', () => {
    it('should return correct level for 1 day', () => {
      const level = getStreakLevel(1);
      expect(level.level).toBe(2);
      expect(level.minDays).toBe(1);
      expect(level.maxDays).toBe(2);
    });

    it('should return correct level for 2 days', () => {
      const level = getStreakLevel(2);
      expect(level.level).toBe(2);
    });

    it('should have correct color for level 2', () => {
      expect(getStreakColor(1)).toBe('#2563EB');
      expect(getStreakColor(2)).toBe('#2563EB');
    });

    it('should have correct emoji for level 2', () => {
      expect(getStreakEmoji(1)).toBe('👋');
      expect(getStreakEmoji(2)).toBe('👋');
    });

    it('should have correct verbatim for level 2', () => {
      expect(getStreakVerbatim(1)).toBe('Bien joué ! Première impulsion lancée');
      expect(getStreakVerbatim(2)).toBe('Bien joué ! Première impulsion lancée');
    });
  });

  describe('Level 3: Ça prend forme (3-5 days)', () => {
    it('should return correct level for 3 days', () => {
      const level = getStreakLevel(3);
      expect(level.level).toBe(3);
      expect(level.minDays).toBe(3);
      expect(level.maxDays).toBe(5);
    });

    it('should return correct level for 4 and 5 days', () => {
      expect(getStreakLevel(4).level).toBe(3);
      expect(getStreakLevel(5).level).toBe(3);
    });

    it('should have correct color for level 3', () => {
      expect(getStreakColor(3)).toBe('#0EA5E9');
      expect(getStreakColor(5)).toBe('#0EA5E9');
    });

    it('should have correct emoji for level 3', () => {
      expect(getStreakEmoji(3)).toBe('✅');
      expect(getStreakEmoji(5)).toBe('✅');
    });

    it('should have correct verbatim for level 3', () => {
      expect(getStreakVerbatim(3)).toBe('Ça prend forme : garde le rythme !');
      expect(getStreakVerbatim(5)).toBe('Ça prend forme : garde le rythme !');
    });
  });

  describe('Level 4: Solide (6-10 days)', () => {
    it('should return correct level for 6 days', () => {
      const level = getStreakLevel(6);
      expect(level.level).toBe(4);
      expect(level.minDays).toBe(6);
      expect(level.maxDays).toBe(10);
    });

    it('should return correct level for 8 and 10 days', () => {
      expect(getStreakLevel(8).level).toBe(4);
      expect(getStreakLevel(10).level).toBe(4);
    });

    it('should have correct color for level 4', () => {
      expect(getStreakColor(6)).toBe('#10B981');
      expect(getStreakColor(10)).toBe('#10B981');
    });

    it('should have correct emoji for level 4', () => {
      expect(getStreakEmoji(6)).toBe('💪');
      expect(getStreakEmoji(10)).toBe('💪');
    });

    it('should have correct verbatim for level 4', () => {
      expect(getStreakVerbatim(6)).toBe('Solide ! Tu es dans une vraie dynamique');
      expect(getStreakVerbatim(10)).toBe('Solide ! Tu es dans une vraie dynamique');
    });
  });

  describe('Level 5: Impressionnant (11-17 days)', () => {
    it('should return correct level for 11 days', () => {
      const level = getStreakLevel(11);
      expect(level.level).toBe(5);
      expect(level.minDays).toBe(11);
      expect(level.maxDays).toBe(17);
    });

    it('should return correct level for 14 and 17 days', () => {
      expect(getStreakLevel(14).level).toBe(5);
      expect(getStreakLevel(17).level).toBe(5);
    });

    it('should have correct color for level 5', () => {
      expect(getStreakColor(11)).toBe('#84CC16');
      expect(getStreakColor(17)).toBe('#84CC16');
    });

    it('should have correct emoji for level 5', () => {
      expect(getStreakEmoji(11)).toBe('🚀');
      expect(getStreakEmoji(17)).toBe('🚀');
    });

    it('should have correct verbatim for level 5', () => {
      expect(getStreakVerbatim(11)).toBe('Impressionnant : tu accélères !');
      expect(getStreakVerbatim(17)).toBe('Impressionnant : tu accélères !');
    });
  });

  describe('Level 6: Niveau expert (18-29 days)', () => {
    it('should return correct level for 18 days', () => {
      const level = getStreakLevel(18);
      expect(level.level).toBe(6);
      expect(level.minDays).toBe(18);
      expect(level.maxDays).toBe(29);
    });

    it('should return correct level for 23 and 29 days', () => {
      expect(getStreakLevel(23).level).toBe(6);
      expect(getStreakLevel(29).level).toBe(6);
    });

    it('should have correct color for level 6', () => {
      expect(getStreakColor(18)).toBe('#F59E0B');
      expect(getStreakColor(29)).toBe('#F59E0B');
    });

    it('should have correct emoji for level 6', () => {
      expect(getStreakEmoji(18)).toBe('🏆');
      expect(getStreakEmoji(29)).toBe('🏆');
    });

    it('should have correct verbatim for level 6', () => {
      expect(getStreakVerbatim(18)).toBe('Niveau expert : ne lâche rien !');
      expect(getStreakVerbatim(29)).toBe('Niveau expert : ne lâche rien !');
    });
  });

  describe('Level 7: Niveau extrême (30+ days)', () => {
    it('should return correct level for 30 days', () => {
      const level = getStreakLevel(30);
      expect(level.level).toBe(7);
      expect(level.minDays).toBe(30);
      expect(level.maxDays).toBeNull();
    });

    it('should return correct level for large streaks (50, 100, 365 days)', () => {
      expect(getStreakLevel(50).level).toBe(7);
      expect(getStreakLevel(100).level).toBe(7);
      expect(getStreakLevel(365).level).toBe(7);
    });

    it('should have correct color for level 7', () => {
      expect(getStreakColor(30)).toBe('#C00000');
      expect(getStreakColor(100)).toBe('#C00000');
    });

    it('should have correct emoji for level 7', () => {
      expect(getStreakEmoji(30)).toBe('🔥');
      expect(getStreakEmoji(100)).toBe('🔥');
    });

    it('should have correct verbatim for level 7', () => {
      expect(getStreakVerbatim(30)).toBe(
        'Niveau extrême : Bravo, tu es presque aussi fort qu\'Aldric !'
      );
      expect(getStreakVerbatim(100)).toBe(
        'Niveau extrême : Bravo, tu es presque aussi fort qu\'Aldric !'
      );
    });
  });

  describe('Level boundaries', () => {
    it('should transition correctly from level 1 to level 2', () => {
      expect(getStreakLevel(0).level).toBe(1);
      expect(getStreakLevel(1).level).toBe(2);
    });

    it('should transition correctly from level 2 to level 3', () => {
      expect(getStreakLevel(2).level).toBe(2);
      expect(getStreakLevel(3).level).toBe(3);
    });

    it('should transition correctly from level 3 to level 4', () => {
      expect(getStreakLevel(5).level).toBe(3);
      expect(getStreakLevel(6).level).toBe(4);
    });

    it('should transition correctly from level 4 to level 5', () => {
      expect(getStreakLevel(10).level).toBe(4);
      expect(getStreakLevel(11).level).toBe(5);
    });

    it('should transition correctly from level 5 to level 6', () => {
      expect(getStreakLevel(17).level).toBe(5);
      expect(getStreakLevel(18).level).toBe(6);
    });

    it('should transition correctly from level 6 to level 7', () => {
      expect(getStreakLevel(29).level).toBe(6);
      expect(getStreakLevel(30).level).toBe(7);
    });
  });
});
