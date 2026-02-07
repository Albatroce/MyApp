import database from './database';
import {
  Deck,
  Section,
  Card,
  Review,
  Settings,
  Challenge,
  EngagementStats,
} from '../types/Learning';
import { fsrs } from '../utils/scheduler';
import { logger } from '../utils/logger';
import {
  validateCardInput,
  validateSettingsInput,
  sanitizeString,
  sanitizeTags,
} from '../utils/validation';

const serviceLogger = logger.createContext('LearningService');

const DEFAULT_SETTINGS_ID = 'default-settings-id'; // Fixed ID for single settings row

// Type-safe helpers for database row parsing
type DbRow = Record<string, unknown>;

const asString = (value: unknown, defaultValue = ''): string =>
  typeof value === 'string' ? value : defaultValue;

const asNumber = (value: unknown, defaultValue = 0): number =>
  typeof value === 'number' ? value : defaultValue;

const asBool = (value: unknown): boolean => !!value;

const asStringArray = (value: unknown): string[] => {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value : [];
};

const asNumberArray = (value: unknown): number[] => {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(Number) : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value.map(Number) : [];
};

class LearningService {
  private initialized = false;

  async init(): Promise<void> {
    if (!this.initialized) {
      await database.init();
      this.initialized = true;
    }
  }

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      // eslint-disable-next-line no-bitwise
      const r = (Math.random() * 16) | 0;
      // eslint-disable-next-line no-bitwise
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Settings
  async getSettings(): Promise<Settings> {
    await this.init();
    const row = await database.getFirst('SELECT * FROM settings WHERE id = ?', [
      DEFAULT_SETTINGS_ID,
    ]);
    if (!row) {
      // Should not happen, but fallback
      return {
        id: DEFAULT_SETTINGS_ID,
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
    return {
      id: asString(row.id, DEFAULT_SETTINGS_ID),
      maxReviewsPerDay: asNumber(row.maxReviewsPerDay, 20),
      maxNewPerDay: asNumber(row.maxNewPerDay, 10),
      activeDays: asNumberArray(row.activeDays),
      notificationsEnabled: asBool(row.notificationsEnabled),
      rectoVersoEnabled: asBool(row.rectoVersoEnabled),
      defaultSessionMode: asString(row.defaultSessionMode, 'complete') as 'complete' | 'timeboxed',
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
    };
  }

  async saveSettings(settings: Partial<Settings>): Promise<void> {
    await this.init();

    // Validate input
    const validation = validateSettingsInput(settings);
    if (!validation.isValid) {
      throw new Error(`Invalid settings: ${validation.errors.join(', ')}`);
    }

    const current = await this.getSettings();
    const updated = {
      ...current,
      ...settings,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    await database.executeSql(
      `UPDATE settings SET
        maxReviewsPerDay = ?,
        maxNewPerDay = ?,
        activeDays = ?,
        notificationsEnabled = ?,
        rectoVersoEnabled = ?,
        defaultSessionMode = ?,
        version = ?,
        isSynced = ?,
        lastSyncedAt = ?
      WHERE id = ?`,
      [
        updated.maxReviewsPerDay,
        updated.maxNewPerDay,
        JSON.stringify(updated.activeDays),
        updated.notificationsEnabled ? 1 : 0,
        updated.rectoVersoEnabled ? 1 : 0,
        updated.defaultSessionMode,
        updated.version,
        updated.isSynced ? 1 : 0,
        updated.lastSyncedAt || null,
        DEFAULT_SETTINGS_ID,
      ]
    );
  }

  // Decks
  private parseDeck(row: Record<string, unknown>): Deck {
    return {
      id: asString(row.id),
      name: asString(row.name),
      description: asString(row.description) || undefined,
      tags: asStringArray(row.tags),
      notificationsEnabled:
        row.notificationsEnabled !== undefined ? asBool(row.notificationsEnabled) : true,
      createdAt: asString(row.createdAt),
      updatedAt: asString(row.updatedAt),
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
    };
  }

  async getAllDecks(): Promise<Deck[]> {
    await this.init();
    const rows = await database.getAll('SELECT * FROM decks ORDER BY updatedAt DESC');
    return rows.map(row => this.parseDeck(row));
  }

  async getDeckById(id: string): Promise<Deck | null> {
    await this.init();
    const row = await database.getFirst('SELECT * FROM decks WHERE id = ?', [id]);
    if (!row) return null;
    return this.parseDeck(row);
  }

  async createDeck(deck: {
    name: string;
    description?: string;
    tags?: string[];
    notificationsEnabled?: boolean;
  }): Promise<Deck> {
    await this.init();
    const id = this.generateUUID();
    const now = new Date().toISOString();
    const notificationsEnabled = deck.notificationsEnabled ?? true;
    const tags = deck.tags ?? [];
    try {
      await database.executeSql(
        'INSERT INTO decks (id, name, description, tags, notificationsEnabled, createdAt, updatedAt, version, isSynced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          deck.name,
          deck.description || null,
          JSON.stringify(tags),
          notificationsEnabled ? 1 : 0,
          now,
          now,
          1,
          0,
        ]
      );
      serviceLogger.debug('Deck inserted successfully', { id });
      return {
        id,
        name: deck.name,
        description: deck.description,
        tags,
        notificationsEnabled,
        createdAt: now,
        updatedAt: now,
        version: 1,
        isSynced: false,
      };
    } catch (error) {
      serviceLogger.error('Error creating deck', error);
      throw error;
    }
  }

  async updateDeck(
    id: string,
    updates: Partial<Omit<Deck, 'id' | 'createdAt'>>
  ): Promise<Deck | null> {
    await this.init();
    const current = await this.getDeckById(id);
    if (!current) return null;
    const updated = {
      ...current,
      ...updates,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    await database.executeSql(
      'UPDATE decks SET name = ?, description = ?, tags = ?, updatedAt = ?, version = ?, isSynced = ?, lastSyncedAt = ? WHERE id = ?',
      [
        updated.name,
        updated.description || null,
        JSON.stringify(updated.tags),
        updated.updatedAt,
        updated.version,
        updated.isSynced ? 1 : 0,
        updated.lastSyncedAt || null,
        id,
      ]
    );
    return updated;
  }

  async deleteDeck(id: string): Promise<boolean> {
    await this.init();
    await database.executeSql('DELETE FROM decks WHERE id = ?', [id]);
    // Sections and cards deleted via CASCADE
    return true;
  }

  // Sections
  async getSectionsByDeckId(deckId: string): Promise<Section[]> {
    await this.init();
    const rows = await database.getAll(
      'SELECT * FROM sections WHERE deckId = ? ORDER BY createdAt',
      [deckId]
    );
    return rows.map(row => ({
      id: asString(row.id),
      deckId: asString(row.deckId),
      name: asString(row.name),
      createdAt: asString(row.createdAt),
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
    }));
  }

  async createSection(
    section: Omit<Section, 'id' | 'createdAt' | 'version' | 'isSynced'>
  ): Promise<Section> {
    await this.init();
    const id = this.generateUUID();
    const now = new Date().toISOString();
    await database.executeSql(
      'INSERT INTO sections (id, deckId, name, createdAt, version, isSynced) VALUES (?, ?, ?, ?, ?, ?)',
      [id, section.deckId, section.name, now, 1, 0]
    );
    return {
      id,
      ...section,
      createdAt: now,
      version: 1,
      isSynced: false,
    };
  }

  // Cards
  async getCardsByDeckId(deckId: string): Promise<Card[]> {
    await this.init();
    const rows = await database.getAll(
      'SELECT * FROM cards WHERE deckId = ? ORDER BY updatedAt DESC',
      [deckId]
    );
    return rows.map(row => this.mapRowToCard(row));
  }

  async getCardById(id: string): Promise<Card | null> {
    await this.init();
    const row = await database.getFirst('SELECT * FROM cards WHERE id = ?', [id]);
    if (!row) return null;
    return this.mapRowToCard(row);
  }

  /**
   * US: Initialiser les paramètres FSRS d'une carte
   * Initialise une nouvelle carte avec les valeurs FSRS par défaut
   */
  async createCard(card: {
    deckId: string;
    question: string;
    answer: string;
    sectionId?: string;
    image?: string;
    tags?: string[];
    direction?: Card['direction'];
  }): Promise<Card> {
    await this.init();

    // Validate input
    const validation = validateCardInput(card);
    if (!validation.isValid) {
      throw new Error(`Invalid card data: ${validation.errors.join(', ')}`);
    }

    // Sanitize input
    const sanitizedQuestion = sanitizeString(card.question);
    const sanitizedAnswer = sanitizeString(card.answer);
    const sanitizedTags = sanitizeTags(card.tags);

    const id = this.generateUUID();
    const now = new Date().toISOString();

    // Initialiser les paramètres FSRS
    const fsrsParams = fsrs.initializeCard();

    await database.executeSql(
      `INSERT INTO cards (
        id, deckId, sectionId, question, answer, image, tags, direction, status, stability, difficulty, interval, nextDue, createdAt, updatedAt, version, isSynced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        card.deckId,
        card.sectionId || null,
        sanitizedQuestion,
        sanitizedAnswer,
        card.image || null,
        JSON.stringify(sanitizedTags),
        card.direction || null,
        fsrsParams.status,
        fsrsParams.stability,
        fsrsParams.difficulty,
        fsrsParams.interval,
        fsrsParams.nextDue,
        now,
        now,
        1,
        0,
      ]
    );
    return {
      id,
      deckId: card.deckId,
      sectionId: card.sectionId,
      question: sanitizedQuestion,
      answer: sanitizedAnswer,
      image: card.image,
      tags: sanitizedTags,
      direction: card.direction,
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
  }

  async updateCard(
    id: string,
    updates: Partial<Omit<Card, 'id' | 'createdAt'>>
  ): Promise<Card | null> {
    await this.init();
    const current = await this.getCardById(id);
    if (!current) return null;
    const updated = {
      ...current,
      ...updates,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    await database.executeSql(
      `UPDATE cards SET
        deckId = ?, sectionId = ?, question = ?, answer = ?, image = ?, tags = ?, status = ?, stability = ?, difficulty = ?, interval = ?, nextDue = ?, updatedAt = ?, version = ?, isSynced = ?, lastSyncedAt = ?
      WHERE id = ?`,
      [
        updated.deckId,
        updated.sectionId || null,
        updated.question,
        updated.answer,
        updated.image || null,
        JSON.stringify(updated.tags),
        updated.status,
        updated.stability,
        updated.difficulty,
        updated.interval,
        updated.nextDue,
        updated.updatedAt,
        updated.version,
        updated.isSynced ? 1 : 0,
        updated.lastSyncedAt || null,
        id,
      ]
    );
    return updated;
  }

  async deleteCard(id: string): Promise<boolean> {
    await this.init();
    await database.executeSql('DELETE FROM cards WHERE id = ?', [id]);
    return true;
  }

  async duplicateCard(cardId: string): Promise<Card | null> {
    await this.init();
    const originalCard = await this.getCardById(cardId);
    if (!originalCard) return null;

    // const id = this.generateUUID();
    // const now = new Date().toISOString();
    const fsrsParams = fsrs.initializeCard();

    const copiedQuestion = originalCard.question.includes('(copie)')
      ? originalCard.question
      : `${originalCard.question} (copie)`;

    const duplicatedCard: Omit<Card, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'isSynced'> = {
      deckId: originalCard.deckId,
      sectionId: originalCard.sectionId,
      question: copiedQuestion,
      answer: originalCard.answer,
      image: originalCard.image,
      tags: originalCard.tags,
      direction: originalCard.direction,
      status: fsrsParams.status,
      stability: fsrsParams.stability,
      difficulty: fsrsParams.difficulty,
      interval: fsrsParams.interval,
      nextDue: fsrsParams.nextDue,
    };

    return await this.createCard(duplicatedCard);
  }

  async getAllTags(): Promise<string[]> {
    await this.init();
    const rows = await database.getAll('SELECT DISTINCT tags FROM cards');
    const allTags = new Set<string>();
    rows.forEach(row => {
      const tags = asStringArray(row.tags);
      tags.forEach((tag: string) => allTags.add(tag));
    });
    return Array.from(allTags).sort();
  }

  async exportCardsToCSV(filters?: { deckId?: string; tags?: string[] }): Promise<string> {
    await this.init();
    let query = 'SELECT * FROM cards';
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (filters?.deckId) {
      conditions.push('deckId = ?');
      params.push(filters.deckId);
    }

    if (filters?.tags && filters.tags.length > 0) {
      // This is complex, for simplicity, we'll get all and filter in JS
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    const rows = await database.getAll(query, params);
    let cards = rows.map(row => this.mapRowToCard(row));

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
      'Stabilité',
      'Difficulté',
      'Intervalle',
      'Prochaine révision',
      'Créée le',
      'Modifiée le',
    ];
    let csv = headers.join(';') + '\n';

    // Pre-fetch all decks to avoid N+1 query problem
    const deckIds = [...new Set(cards.map(c => c.deckId))];
    const deckMap = new Map<string, Deck>();
    for (const deckId of deckIds) {
      const deck = await this.getDeckById(deckId);
      if (deck) {
        deckMap.set(deckId, deck);
      }
    }

    for (const card of cards) {
      const deck = deckMap.get(card.deckId);
      const tags = card.tags.join(',');
      const row = [
        card.id,
        `"${(card.question || '').replace(/"/g, '""')}"`,
        `"${(card.answer || '').replace(/"/g, '""')}"`,
        `"${tags.replace(/"/g, '""')}"`,
        deck?.name || '',
        '',
        card.status || 'new',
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

  // Reviews
  async getReviewsByCardId(cardId: string): Promise<Review[]> {
    await this.init();
    const rows = await database.getAll(
      'SELECT * FROM reviews WHERE cardId = ? ORDER BY date DESC',
      [cardId]
    );
    return rows.map(row => ({
      id: asString(row.id),
      cardId: asString(row.cardId),
      date: asString(row.date),
      rating: asString(row.rating) as Review['rating'],
      confidence: row.confidence as Review['confidence'],
      timeSpent: row.timeSpent as number | undefined,
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
    }));
  }

  async createReview(review: Omit<Review, 'id' | 'version' | 'isSynced'>): Promise<Review> {
    await this.init();
    const id = this.generateUUID();
    await database.executeSql(
      'INSERT INTO reviews (id, cardId, date, rating, confidence, timeSpent, version, isSynced) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        review.cardId,
        review.date,
        review.rating,
        review.confidence || null,
        review.timeSpent || null,
        1,
        0,
      ]
    );
    return {
      id,
      ...review,
      version: 1,
      isSynced: false,
    };
  }

  /**
   * Helper pour mapper une row de la DB vers un objet Card
   */
  private mapRowToCard(row: DbRow): Card {
    return {
      id: asString(row.id),
      deckId: asString(row.deckId),
      sectionId: row.sectionId as string | undefined,
      question: asString(row.question),
      answer: asString(row.answer),
      image: row.image as string | undefined,
      tags: asStringArray(row.tags),
      direction: row.direction as Card['direction'],
      status: asString(row.status, 'new') as Card['status'],
      stability: asNumber(row.stability, 0.5),
      difficulty: asNumber(row.difficulty, 2.5),
      interval: asNumber(row.interval, 0),
      nextDue: asString(row.nextDue),
      createdAt: asString(row.createdAt),
      updatedAt: asString(row.updatedAt),
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
    };
  }

  /**
   * US: Déterminer les cartes "dues"
   * US: Prioriser les cartes selon le plus faible P(rappel)
   * Récupère les cartes dues, triées par probabilité de rappel (plus faible = prioritaire)
   * Respecte les jours actifs configurés
   */
  async getDueCards(): Promise<Card[]> {
    await this.init();
    const settings = await this.getSettings();
    const now = new Date();

    // Vérifier si aujourd'hui est un jour actif
    const today = now.getDay(); // 0 = dimanche, 6 = samedi
    if (!fsrs.isActiveDay(today, settings.activeDays)) {
      return []; // Pas de cartes dues si ce n'est pas un jour actif
    }

    const nowISO = now.toISOString();
    const rows = await database.getAll(
      'SELECT * FROM cards WHERE nextDue <= ? AND status != "leech" ORDER BY nextDue ASC',
      [nowISO]
    );

    const cards = rows.map(row => this.mapRowToCard(row));

    // Calculer la probabilité de rappel pour chaque carte et trier
    // Les cartes avec la plus faible probabilité (plus urgentes) en premier
    const cardsWithProbability = cards.map(card => ({
      card,
      recallProbability: fsrs.calculateRecallProbability(card.stability, card.nextDue),
    }));

    // Trier par probabilité de rappel croissante (plus faible = plus prioritaire)
    cardsWithProbability.sort((a, b) => a.recallProbability - b.recallProbability);

    return cardsWithProbability.map(item => item.card);
  }

  /**
   * US: Gérer les nouvelles cartes (new cue)
   * Récupère les nouvelles cartes en respectant le quota configurable et les jours actifs
   */
  async getNewCards(limit?: number): Promise<Card[]> {
    await this.init();
    const settings = await this.getSettings();
    const now = new Date();

    // Vérifier si aujourd'hui est un jour actif
    const today = now.getDay();
    if (!fsrs.isActiveDay(today, settings.activeDays)) {
      return []; // Pas de nouvelles cartes si ce n'est pas un jour actif
    }

    // Utiliser le quota configuré si aucune limite n'est spécifiée
    const maxNew = limit !== undefined ? limit : settings.maxNewPerDay;

    const rows = await database.getAll(
      'SELECT * FROM cards WHERE status = "new" ORDER BY createdAt ASC LIMIT ?',
      [maxNew]
    );

    return rows.map(row => this.mapRowToCard(row));
  }

  // Placeholder methods for challenges and sessions (not implemented yet)
  async recordSession(totalCards: number, timeSpent: number, minCards: number): Promise<void> {
    // TODO: Implement session recording
    serviceLogger.debug('Session recorded', { totalCards, timeSpent, minCards });
  }

  async getAllChallenges(): Promise<Challenge[]> {
    await this.init();
    const rows = await database.getAll('SELECT * FROM challenges ORDER BY createdAt DESC');
    return rows.map(row => ({
      id: asString(row.id),
      type: asString(row.type) as Challenge['type'],
      target: asNumber(row.target),
      description: asString(row.description),
      active: asBool(row.active),
      progress: asNumber(row.progress),
      completed: asBool(row.completed),
      completedAt: row.completedAt as string | undefined,
      createdAt: asString(row.createdAt),
    }));
  }

  async createChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge> {
    await this.init();
    const id = this.generateUUID();
    const createdAt = new Date().toISOString();

    // Check if challenge with same description already exists
    const existing = await database.getFirst('SELECT id FROM challenges WHERE description = ?', [
      challenge.description,
    ]);

    if (existing) {
      // Update existing challenge
      await database.executeSql(
        'UPDATE challenges SET active = ?, progress = ?, completed = ? WHERE id = ?',
        [challenge.active ? 1 : 0, challenge.progress, challenge.completed ? 1 : 0, existing.id]
      );
      return {
        ...challenge,
        id: asString(existing.id),
        createdAt: asString(existing.createdAt),
      };
    }

    // Insert new challenge
    await database.executeSql(
      'INSERT INTO challenges (id, type, target, description, active, progress, completed, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        challenge.type,
        challenge.target,
        challenge.description,
        challenge.active ? 1 : 0,
        challenge.progress,
        challenge.completed ? 1 : 0,
        createdAt,
      ]
    );

    return {
      ...challenge,
      id,
      createdAt,
    };
  }

  async getCurrentStreak(): Promise<number> {
    // TODO: Implement streak calculation
    return 0;
  }

  async getWeeklyGoalProgress(): Promise<{
    progress: number;
    value: number;
    type: 'cards' | 'time';
  }> {
    // TODO: Implement weekly goal progress
    return { progress: 0, value: 10, type: 'cards' };
  }

  async updateChallengeProgress(challengeId: string, progress: number): Promise<void> {
    // TODO: Implement challenge progress update
    serviceLogger.debug('Challenge progress updated', { challengeId, progress });
  }

  async getEngagementStats(): Promise<EngagementStats> {
    try {
      await this.init();

      const currentStreak = await this.getCurrentStreak();
      const longestStreak = 0; // TODO: Implement longest streak calculation
      const totalMinutes = 0; // TODO: Implement total minutes calculation
      const goalProgress = await this.getWeeklyGoalProgress();
      const challengesCompleted = 0; // TODO: Implement challenges calculation

      // Get last 7 days activity
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        last7Days.push({
          date: dateStr,
          cards: 0, // TODO: Calculate from reviews
          minutes: 0, // TODO: Calculate from sessions
        });
      }

      return {
        currentStreak,
        longestStreak,
        totalMinutes,
        weeklyGoalProgress: goalProgress.progress,
        weeklyGoalValue: goalProgress.value,
        weeklyGoalType: goalProgress.type,
        challengesCompleted,
        bestDayCards: 0,
        last7Days,
      };
    } catch (error) {
      serviceLogger.error('Error getting engagement stats', error);
      // Return empty stats object if there's an error
      return {
        currentStreak: 0,
        longestStreak: 0,
        totalMinutes: 0,
        weeklyGoalProgress: 0,
        weeklyGoalValue: 10,
        weeklyGoalType: 'cards',
        challengesCompleted: 0,
        bestDayCards: 0,
        last7Days: Array(7)
          .fill(null)
          .map((_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - (6 - i));
            return {
              date: date.toISOString().split('T')[0],
              cards: 0,
              minutes: 0,
            };
          }),
      };
    }
  }

  /**
   * Returns a positive feedback message based on the percentage score
   */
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

const learningService = new LearningService();

export default learningService;
