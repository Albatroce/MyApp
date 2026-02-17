export interface Deck {
  id: string; // UUID
  userId?: string; // Owner user ID for cloud sync
  name: string;
  description?: string;
  tags: string[];
  notificationsEnabled: boolean; // Si false, les cartes de ce deck ne déclenchent pas de notifications
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  version: number; // for versioning
  isSynced: boolean; // for future sync
  lastSyncedAt?: string; // ISO timestamp
  deletedAt?: string; // Soft delete for sync
}

export interface Section {
  id: string; // UUID
  userId?: string;
  deckId: string;
  name: string;
  order?: number; // For section reordering
  createdAt: string; // ISO timestamp
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
  deletedAt?: string;
}

export interface Card {
  id: string; // UUID
  userId?: string;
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
  deletedAt?: string;
}

export interface Review {
  id: string; // UUID
  userId?: string;
  cardId: string;
  date: string; // ISO
  rating: 'again' | 'hard' | 'good' | 'easy';
  confidence?: 'low' | 'medium' | 'high';
  notes?: string; // Optional note after review (e.g., after failure)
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
  timeboxDuration?: number; // Durée de la session timeboxée en minutes (défaut 10)
  language?: string; // Langue de l'application (fr, en)
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
}

export interface Session {
  id: string; // UUID
  userId?: string;
  date: string; // ISO date (YYYY-MM-DD)
  cardsReviewed: number;
  timeSpent: number; // seconds
  completed: boolean; // Session complète avec au moins X cartes
  createdAt: string; // ISO timestamp
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
  deletedAt?: string;
}

export interface Challenge {
  id: string; // UUID
  userId?: string;
  type: 'streak' | 'cards' | 'time'; // Type de défi
  target: number; // Objectif du défi
  description: string;
  active: boolean;
  progress: number;
  completed: boolean;
  completedAt?: string; // ISO timestamp
  createdAt: string; // ISO timestamp
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
  deletedAt?: string;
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
