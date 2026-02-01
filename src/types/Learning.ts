export interface Deck {
  id: string; // UUID
  name: string;
  description?: string;
  tags: string[];
  notificationsEnabled: boolean; // Si false, les cartes de ce deck ne déclenchent pas de notifications
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  version: number; // for versioning
  isSynced: boolean; // for future sync
  lastSyncedAt?: string; // ISO timestamp
}

export interface Section {
  id: string; // UUID
  deckId: string;
  name: string;
  createdAt: string; // ISO timestamp
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

export interface Card {
  id: string; // UUID
  deckId: string;
  sectionId?: string;
  question: string;
  answer: string;
  image?: string;
  tags: string[];
  status: 'new' | 'learning' | 'review' | 'leech';
  direction?: 'recto' | 'verso' | 'both'; // Direction de test de la carte
  stability: number; // S in FSRS
  difficulty: number; // D in FSRS
  interval: number; // days
  nextDue: string; // ISO date
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

export interface Review {
  id: string; // UUID
  cardId: string;
  date: string; // ISO
  rating: 'again' | 'hard' | 'good' | 'easy';
  confidence?: 'low' | 'medium' | 'high';
  timeSpent?: number; // seconds
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

export interface NotificationConfig {
  enabled: boolean;
  threshold?: number; // Pour la notification "cartes à revoir > X"
  interval?: number; // Pour la notification "pas de test depuis X heures"
  dayOfWeek?: number; // Pour la notification de fin de semaine (0=dimanche, 6=samedi)
}

export interface NotificationSettings {
  cardsToReview: NotificationConfig; // Notification quand nombre de cartes à revoir > X
  noTestFor36h: NotificationConfig; // Notification si pas de test depuis 36h
  weeklySummary: NotificationConfig; // Notification en fin de semaine pour voir les résultats
}

export interface Settings {
  id: string; // single row, UUID
  maxReviewsPerDay: number;
  maxNewPerDay: number;
  activeDays: number[]; // 0-6 for Sun-Sat
  notificationsEnabled: boolean;
  rectoVersoEnabled: boolean;
  defaultSessionMode: 'complete' | 'timeboxed';
  weeklyGoalType?: 'cards' | 'time'; // Type d'objectif hebdomadaire
  weeklyGoalValue?: number; // Valeur de l'objectif hebdomadaire
  notificationTime?: string; // Heure de notification (HH:mm)
  notificationSettings?: NotificationSettings; // Configuration détaillée des notifications
  theme?: 'light' | 'dark' | 'auto'; // Thème de l'application
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

export interface Session {
  id: string; // UUID
  date: string; // ISO date (YYYY-MM-DD)
  cardsReviewed: number;
  timeSpent: number; // seconds
  completed: boolean; // Session complète avec au moins X cartes
  createdAt: string; // ISO timestamp
}

export interface Challenge {
  id: string; // UUID
  type: 'streak' | 'cards' | 'time'; // Type de défi
  target: number; // Objectif du défi
  description: string;
  active: boolean;
  progress: number;
  completed: boolean;
  completedAt?: string; // ISO timestamp
  createdAt: string; // ISO timestamp
}

export interface EngagementStats {
  currentStreak: number;
  longestStreak: number;
  totalMinutes: number;
  weeklyGoalProgress: number; // Pourcentage
  weeklyGoalValue: number;
  weeklyGoalType: 'cards' | 'time';
  challengesCompleted: number;
  bestDayCards: number;
  bestDayDate?: string;
  last7Days: Array<{ date: string; cards: number; minutes: number }>;
}
