/**
 * Mock de la base de données pour les tests Playwright
 * Permet de tester la logique métier sans dépendre de react-native-sqlite-storage
 */

import {
  Deck,
  Section,
  Card,
  Review,
  Settings,
  Session,
  Challenge,
  EngagementStats,
} from '../../src/types/Learning';

// Mock en mémoire pour les tests
class MockDatabase {
  private decks: Map<string, Deck> = new Map();
  private sections: Map<string, Section> = new Map();
  private cards: Map<string, Card> = new Map();
  private reviews: Map<string, Review[]> = new Map();
  private sessions: Map<string, Session> = new Map();
  private challenges: Map<string, Challenge> = new Map();
  private settings: Settings = {
    id: 'default-settings-id',
    maxReviewsPerDay: 20,
    maxNewPerDay: 10,
    activeDays: [1, 2, 3, 4, 5, 6, 0],
    notificationsEnabled: true,
    rectoVersoEnabled: false,
    defaultSessionMode: 'complete',
    version: 1,
    isSynced: false,
  };

  // Decks
  async createDeck(deck: {
    name: string;
    description?: string;
    tags?: string[];
    notificationsEnabled?: boolean;
  }): Promise<Deck> {
    const id = this.generateUUID();
    const now = new Date().toISOString();
    const newDeck: Deck = {
      id,
      name: deck.name,
      description: deck.description,
      tags: deck.tags ?? [],
      notificationsEnabled: deck.notificationsEnabled ?? true,
      createdAt: now,
      updatedAt: now,
      version: 1,
      isSynced: false,
    };
    this.decks.set(id, newDeck);
    return newDeck;
  }

  async getAllDecks(): Promise<Deck[]> {
    return Array.from(this.decks.values());
  }

  async getDeckById(id: string): Promise<Deck | null> {
    return this.decks.get(id) || null;
  }

  async updateDeck(id: string, updates: Partial<Deck>): Promise<Deck | null> {
    const deck = this.decks.get(id);
    if (!deck) return null;
    const updated = {
      ...deck,
      ...updates,
      updatedAt: new Date().toISOString(),
      version: deck.version + 1,
    };
    this.decks.set(id, updated);
    return updated;
  }

  async deleteDeck(id: string): Promise<boolean> {
    // Supprimer aussi les sections et cartes associées
    const sections = Array.from(this.sections.values()).filter(s => s.deckId === id);
    sections.forEach(s => this.sections.delete(s.id));
    const cards = Array.from(this.cards.values()).filter(c => c.deckId === id);
    cards.forEach(c => this.cards.delete(c.id));
    return this.decks.delete(id);
  }

  // Sections
  async createSection(
    section: Omit<Section, 'id' | 'createdAt' | 'version' | 'isSynced'>
  ): Promise<Section> {
    const id = this.generateUUID();
    const now = new Date().toISOString();
    const newSection: Section = {
      id,
      ...section,
      createdAt: now,
      version: 1,
      isSynced: false,
    };
    this.sections.set(id, newSection);
    return newSection;
  }

  async getSectionsByDeckId(deckId: string): Promise<Section[]> {
    return Array.from(this.sections.values()).filter(s => s.deckId === deckId);
  }

  // Cards
  async createCard(card: {
    deckId: string;
    question: string;
    answer: string;
    sectionId?: string;
    image?: string;
    tags?: string[];
    direction?: Card['direction'];
  }): Promise<Card> {
    const id = this.generateUUID();
    const now = new Date().toISOString();
    const { fsrs } = await import('../../src/utils/scheduler');
    const fsrsParams = fsrs.initializeCard();
    const newCard: Card = {
      id,
      deckId: card.deckId,
      sectionId: card.sectionId,
      question: card.question,
      answer: card.answer,
      image: card.image,
      tags: card.tags ?? [],
      direction: card.direction || 'both',
      status: fsrsParams.status,
      stability: fsrsParams.stability,
      difficulty: fsrsParams.difficulty,
      interval: fsrsParams.interval,
      nextDue: fsrsParams.nextDue,
      createdAt: now,
      updatedAt: now,
      version: 1,
      isSynced: false,
    };
    this.cards.set(id, newCard);
    return newCard;
  }

  async getCardById(id: string): Promise<Card | null> {
    return this.cards.get(id) || null;
  }

  async getCardsByDeckId(deckId: string): Promise<Card[]> {
    return Array.from(this.cards.values()).filter(c => c.deckId === deckId);
  }

  async updateCard(id: string, updates: Partial<Card>): Promise<Card | null> {
    const card = this.cards.get(id);
    if (!card) return null;
    const updated = {
      ...card,
      ...updates,
      updatedAt: new Date().toISOString(),
      version: card.version + 1,
    };
    this.cards.set(id, updated);
    return updated;
  }

  async deleteCard(id: string): Promise<boolean> {
    return this.cards.delete(id);
  }

  async getDueCards(): Promise<Card[]> {
    const now = new Date().toISOString();
    const dueCards = Array.from(this.cards.values()).filter(
      c => new Date(c.nextDue) <= new Date(now) && c.status !== 'leech'
    );
    // Trier par probabilité de rappel
    const { fsrs } = await import('../../src/utils/scheduler');
    return dueCards.sort((a, b) => {
      const probA = fsrs.calculateRecallProbability(a.stability, a.nextDue);
      const probB = fsrs.calculateRecallProbability(b.stability, b.nextDue);
      return probA - probB;
    });
  }

  async getNewCards(limit?: number): Promise<Card[]> {
    const settings = await this.getSettings();
    const maxNew = limit !== undefined ? limit : settings.maxNewPerDay;
    const newCards = Array.from(this.cards.values())
      .filter(c => c.status === 'new')
      .slice(0, maxNew);
    return newCards;
  }

  /**
   * Récupère tous les tags existants de toutes les cartes pour les suggestions
   */
  async getAllTags(): Promise<string[]> {
    const allTags = new Set<string>();
    Array.from(this.cards.values()).forEach(card => {
      card.tags.forEach(tag => allTags.add(tag));
    });
    return Array.from(allTags).sort();
  }

  /**
   * US: Dupliquer une carte
   */
  async duplicateCard(cardId: string): Promise<Card | null> {
    const originalCard = this.cards.get(cardId);
    if (!originalCard) return null;

    const id = this.generateUUID();
    const now = new Date().toISOString();
    const { fsrs } = await import('../../src/utils/scheduler');
    const fsrsParams = fsrs.initializeCard();

    const copiedQuestion = originalCard.question.includes('(copie)')
      ? originalCard.question
      : `${originalCard.question} (copie)`;

    const duplicatedCard: Card = {
      id,
      deckId: originalCard.deckId,
      sectionId: originalCard.sectionId,
      question: copiedQuestion,
      answer: originalCard.answer,
      image: originalCard.image,
      tags: originalCard.tags,
      direction: originalCard.direction || 'both',
      status: fsrsParams.status,
      stability: fsrsParams.stability,
      difficulty: fsrsParams.difficulty,
      interval: fsrsParams.interval,
      nextDue: fsrsParams.nextDue,
      createdAt: now,
      updatedAt: now,
      version: 1,
      isSynced: false,
    };

    this.cards.set(id, duplicatedCard);
    return duplicatedCard;
  }

  // Reviews
  async createReview(review: Omit<Review, 'id' | 'version' | 'isSynced'>): Promise<Review> {
    const id = this.generateUUID();
    const newReview: Review = {
      id,
      ...review,
      version: 1,
      isSynced: false,
    };
    const cardReviews = this.reviews.get(review.cardId) || [];
    cardReviews.push(newReview);
    this.reviews.set(review.cardId, cardReviews);
    return newReview;
  }

  async getReviewsByCardId(cardId: string): Promise<Review[]> {
    return this.reviews.get(cardId) || [];
  }

  // Settings
  async getSettings(): Promise<Settings> {
    return { ...this.settings };
  }

  async saveSettings(updates: Partial<Settings>): Promise<void> {
    this.settings = { ...this.settings, ...updates, version: this.settings.version + 1 };
  }

  // Utils
  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      // eslint-disable-next-line no-bitwise
      const r = (Math.random() * 16) | 0;
      // eslint-disable-next-line no-bitwise
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * US: Carte en "à retravailler" (tag automatique après erreurs)
   * Version simplifiée pour les tests
   */
  async checkAndTagCardForRetry(card: Card): Promise<Card | null> {
    const reviews = await this.getReviewsByCardId(card.id);

    // Filtrer les reviews des 7 derniers jours
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentReviews = reviews
      .filter(r => new Date(r.date) >= sevenDaysAgo)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Compter les échecs consécutifs (Again)
    let consecutiveFailures = 0;
    for (const review of recentReviews) {
      if (review.rating === 'again') {
        consecutiveFailures++;
      } else {
        break;
      }
    }

    // Seuil: 3 échecs consécutifs
    const FAILURE_THRESHOLD = 3;
    const RETRAVAILLER_TAG = 'à retravailler';

    const hasTag = card.tags.includes(RETRAVAILLER_TAG);

    if (consecutiveFailures >= FAILURE_THRESHOLD && !hasTag) {
      const updatedTags = [...card.tags, RETRAVAILLER_TAG];
      return await this.updateCard(card.id, { tags: updatedTags });
    } else if (consecutiveFailures < FAILURE_THRESHOLD && hasTag) {
      const updatedTags = card.tags.filter(tag => tag !== RETRAVAILLER_TAG);
      return await this.updateCard(card.id, { tags: updatedTags });
    }

    return card;
  }

  // Nettoyage pour les tests
  clear(): void {
    this.decks.clear();
    this.sections.clear();
    this.cards.clear();
    this.reviews.clear();
    this.sessions.clear();
    this.challenges.clear();
    // Réinitialiser les settings
    this.settings = {
      id: 'default-settings-id',
      maxReviewsPerDay: 20,
      maxNewPerDay: 10,
      activeDays: [1, 2, 3, 4, 5, 6, 0],
      notificationsEnabled: true,
      rectoVersoEnabled: false,
      defaultSessionMode: 'complete',
      version: 1,
      isSynced: false,
    };
  }

  // Streak & Sessions
  async recordSession(
    cardsReviewed: number,
    timeSpent: number,
    minCardsForStreak: number = 5
  ): Promise<Session> {
    const today = new Date().toISOString().split('T')[0];
    const id = this.generateUUID();
    const now = new Date().toISOString();
    const completed = cardsReviewed >= minCardsForStreak;

    const existing = Array.from(this.sessions.values()).find(s => s.date === today);
    if (existing) {
      existing.cardsReviewed = cardsReviewed;
      existing.timeSpent = timeSpent;
      existing.completed = completed;
      return existing;
    }

    const session: Session = {
      id,
      date: today,
      cardsReviewed,
      timeSpent,
      completed,
      createdAt: now,
      version: 1,
      isSynced: false,
    };
    this.sessions.set(id, session);
    return session;
  }

  async getCurrentStreak(): Promise<number> {
    const completedSessions = Array.from(this.sessions.values())
      .filter(s => s.completed)
      .sort((a, b) => b.date.localeCompare(a.date));

    if (completedSessions.length === 0) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < completedSessions.length; i++) {
      const sessionDate = new Date(completedSessions[i].date);
      sessionDate.setHours(0, 0, 0, 0);
      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - i);

      if (sessionDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  async getLongestStreak(): Promise<number> {
    const completedSessions = Array.from(this.sessions.values())
      .filter(s => s.completed)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (completedSessions.length === 0) return 0;

    let longestStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    for (const session of completedSessions) {
      const sessionDate = new Date(session.date);
      sessionDate.setHours(0, 0, 0, 0);

      if (lastDate === null) {
        currentStreak = 1;
        lastDate = sessionDate;
      } else {
        const diffDays = Math.floor(
          (sessionDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays === 1) {
          currentStreak++;
        } else {
          longestStreak = Math.max(longestStreak, currentStreak);
          currentStreak = 1;
        }
        lastDate = sessionDate;
      }
    }

    return Math.max(longestStreak, currentStreak);
  }

  async getLast7DaysStats(): Promise<Array<{ date: string; cards: number; minutes: number }>> {
    const today = new Date();
    const stats: Array<{ date: string; cards: number; minutes: number }> = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const session = Array.from(this.sessions.values()).find(s => s.date === dateStr);

      stats.push({
        date: dateStr,
        cards: session ? session.cardsReviewed : 0,
        minutes: session ? Math.round(session.timeSpent / 60) : 0,
      });
    }

    return stats;
  }

  async getBestDay(): Promise<{ cards: number; date?: string }> {
    const best = Array.from(this.sessions.values()).sort(
      (a, b) => b.cardsReviewed - a.cardsReviewed
    )[0];

    return {
      cards: best ? best.cardsReviewed : 0,
      date: best ? best.date : undefined,
    };
  }

  async getTotalMinutes(): Promise<number> {
    const total = Array.from(this.sessions.values()).reduce((sum, s) => sum + s.timeSpent, 0);
    return Math.round(total / 60);
  }

  async getWeeklyGoalProgress(): Promise<{
    progress: number;
    value: number;
    type: 'cards' | 'time';
  }> {
    const type = this.settings.weeklyGoalType || 'cards';
    const value = this.settings.weeklyGoalValue || 50;

    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);

    const weekStartStr = weekStart.toISOString().split('T')[0];
    const todayStr = today.toISOString().split('T')[0];

    const weekSessions = Array.from(this.sessions.values()).filter(
      s => s.date >= weekStartStr && s.date <= todayStr
    );

    if (type === 'cards') {
      const progress = weekSessions.reduce((sum, s) => sum + s.cardsReviewed, 0);
      return { progress, value, type };
    } else {
      const progress = Math.round(weekSessions.reduce((sum, s) => sum + s.timeSpent, 0) / 60);
      return { progress, value, type };
    }
  }

  async getAllChallenges(): Promise<Challenge[]> {
    return Array.from(this.challenges.values());
  }

  async createChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge> {
    const id = this.generateUUID();
    const now = new Date().toISOString();

    const newChallenge: Challenge = {
      id,
      ...challenge,
      createdAt: now,
    };
    this.challenges.set(id, newChallenge);
    return newChallenge;
  }

  async updateChallengeProgress(challengeId: string, progress: number): Promise<Challenge | null> {
    const challenge = this.challenges.get(challengeId);
    if (!challenge) return null;

    const completed = progress >= challenge.target;
    const completedAt =
      completed && !challenge.completed ? new Date().toISOString() : challenge.completedAt;

    challenge.progress = progress;
    challenge.completed = completed;
    challenge.completedAt = completedAt;

    return challenge;
  }

  async getEngagementStats(): Promise<EngagementStats> {
    const [currentStreak, longestStreak, totalMinutes, weeklyGoal, bestDay, last7Days] =
      await Promise.all([
        this.getCurrentStreak(),
        this.getLongestStreak(),
        this.getTotalMinutes(),
        this.getWeeklyGoalProgress(),
        this.getBestDay(),
        this.getLast7DaysStats(),
      ]);

    const weeklyProgress =
      weeklyGoal.value > 0 ? Math.min((weeklyGoal.progress / weeklyGoal.value) * 100, 100) : 0;

    const challenges = await this.getAllChallenges();
    const challengesCompleted = challenges.filter(c => c.completed).length;

    return {
      currentStreak,
      longestStreak,
      totalMinutes,
      weeklyGoalProgress: weeklyProgress,
      weeklyGoalValue: weeklyGoal.value,
      weeklyGoalType: weeklyGoal.type,
      challengesCompleted,
      bestDayCards: bestDay.cards,
      bestDayDate: bestDay.date,
      last7Days,
    };
  }

  async exportCardsToCSV(filters?: { deckId?: string; tags?: string[] }): Promise<string> {
    let cards = Array.from(this.cards.values());

    if (filters?.deckId) {
      cards = cards.filter(c => c.deckId === filters.deckId);
    }

    if (filters?.tags && filters.tags.length > 0) {
      cards = cards.filter(c => c.tags.some(tag => filters.tags!.includes(tag)));
    }

    const headers = [
      'ID',
      'Question',
      'Réponse',
      'Tags',
      'Deck',
      'Section',
      'Statut',
      'Direction',
      'Stabilité',
      'Difficulté',
      'Intervalle',
      'Prochaine révision',
      'Créée le',
      'Modifiée le',
    ];
    let csv = headers.join(';') + '\n';

    for (const card of cards) {
      const deck = this.decks.get(card.deckId);
      const tags = card.tags.join(',');
      const row = [
        card.id,
        `"${(card.question || '').replace(/"/g, '""')}"`,
        `"${(card.answer || '').replace(/"/g, '""')}"`,
        `"${tags.replace(/"/g, '""')}"`,
        deck?.name || '',
        '',
        card.status || 'new',
        card.direction || 'both',
        card.stability || 0.5,
        card.difficulty || 2.5,
        card.interval || 0,
        card.nextDue || '',
        card.createdAt || '',
        card.updatedAt || '',
      ];
      csv += row.join(';') + '\n';
    }

    return csv;
  }

  getPositiveFeedback(percentage: number): string {
    const messages = [
      '✨ Impeccable !',
      '🎯 Tu les maîtrises presque tous !',
      '🔥 Excellent travail !',
      '💪 Continue comme ça !',
      '🌟 Superbe performance !',
      '🚀 Tu es sur la bonne voie !',
    ];

    if (percentage >= 90) return messages[0];
    if (percentage >= 80) return messages[1];
    if (percentage >= 70) return messages[2];
    return messages[Math.floor(Math.random() * messages.length)];
  }
}

export const mockDatabase = new MockDatabase();
