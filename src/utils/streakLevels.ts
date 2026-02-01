/**
 * Streak levels configuration
 * Each level has a range of consecutive days, a color, emoji, and message
 */

export interface StreakLevel {
  level: number;
  minDays: number;
  maxDays: number | null;
  color: string;
  emoji: string;
  verbatim: string;
}

export const STREAK_LEVELS: StreakLevel[] = [
  {
    level: 1,
    minDays: 0,
    maxDays: 0,
    color: '#6B7280',
    emoji: '💤',
    verbatim: "Repars de zéro : on s'y remet aujourd'hui.",
  },
  {
    level: 2,
    minDays: 1,
    maxDays: 2,
    color: '#2563EB',
    emoji: '👋',
    verbatim: 'Bien joué ! Première impulsion lancée',
  },
  {
    level: 3,
    minDays: 3,
    maxDays: 5,
    color: '#0EA5E9',
    emoji: '✅',
    verbatim: 'Ça prend forme : garde le rythme !',
  },
  {
    level: 4,
    minDays: 6,
    maxDays: 10,
    color: '#10B981',
    emoji: '💪',
    verbatim: 'Solide ! Tu es dans une vraie dynamique',
  },
  {
    level: 5,
    minDays: 11,
    maxDays: 17,
    color: '#84CC16',
    emoji: '🚀',
    verbatim: 'Impressionnant : tu accélères !',
  },
  {
    level: 6,
    minDays: 18,
    maxDays: 29,
    color: '#F59E0B',
    emoji: '🏆',
    verbatim: 'Niveau expert : ne lâche rien !',
  },
  {
    level: 7,
    minDays: 30,
    maxDays: null,
    color: '#C00000',
    emoji: '🔥',
    verbatim: "Niveau extrême : Bravo, tu es presque aussi fort qu'Aldric !",
  },
];

/**
 * Get the streak level based on consecutive days
 */
export const getStreakLevel = (consecutiveDays: number): StreakLevel => {
  const level = STREAK_LEVELS.find(
    l => consecutiveDays >= l.minDays && (l.maxDays === null || consecutiveDays <= l.maxDays)
  );
  return level || STREAK_LEVELS[0];
};

/**
 * Get the color for a given streak count
 */
export const getStreakColor = (consecutiveDays: number): string => {
  return getStreakLevel(consecutiveDays).color;
};

/**
 * Get the emoji for a given streak count
 */
export const getStreakEmoji = (consecutiveDays: number): string => {
  return getStreakLevel(consecutiveDays).emoji;
};

/**
 * Get the verbatim message for a given streak count
 */
export const getStreakVerbatim = (consecutiveDays: number): string => {
  return getStreakLevel(consecutiveDays).verbatim;
};
