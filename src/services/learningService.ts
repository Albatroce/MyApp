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
    // Parse notificationSettings from JSON string if stored
    let notificationSettings: Settings['notificationSettings'];
    if (row.notificationSettings) {
      try {
        notificationSettings =
          typeof row.notificationSettings === 'string'
            ? JSON.parse(row.notificationSettings)
            : (row.notificationSettings as Settings['notificationSettings']);
      } catch {
        notificationSettings = undefined;
      }
    }

    return {
      id: asString(row.id, DEFAULT_SETTINGS_ID),
      maxReviewsPerDay: asNumber(row.maxReviewsPerDay, 20),
      maxNewPerDay: asNumber(row.maxNewPerDay, 10),
      activeDays: asNumberArray(row.activeDays),
      notificationsEnabled: asBool(row.notificationsEnabled),
      rectoVersoEnabled: asBool(row.rectoVersoEnabled),
      defaultSessionMode: asString(row.defaultSessionMode, 'complete') as 'complete' | 'timeboxed',
      weeklyGoalType: row.weeklyGoalType as 'cards' | 'time' | undefined,
      weeklyGoalValue: row.weeklyGoalValue as number | undefined,
      notificationTime: row.notificationTime as string | undefined,
      notificationSettings,
      theme: row.theme as 'light' | 'dark' | 'auto' | undefined,
      timeboxDuration: row.timeboxDuration as number | undefined,
      language: row.language as string | undefined,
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
        weeklyGoalType = ?,
        weeklyGoalValue = ?,
        notificationTime = ?,
        notificationSettings = ?,
        theme = ?,
        timeboxDuration = ?,
        language = ?,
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
        updated.weeklyGoalType || null,
        updated.weeklyGoalValue || null,
        updated.notificationTime || null,
        updated.notificationSettings ? JSON.stringify(updated.notificationSettings) : null,
        updated.theme || null,
        updated.timeboxDuration || null,
        updated.language || null,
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

  // E01-T07: Update section (for reordering)
  async updateSection(
    sectionId: string,
    updates: { name?: string; order?: number }
  ): Promise<void> {
    await this.init();
    const fields: string[] = [];
    const values: (string | number)[] = [];
    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.order !== undefined) {
      fields.push('"order" = ?');
      values.push(updates.order);
    }
    if (fields.length === 0) return;
    values.push(sectionId);
    await database.executeSql(`UPDATE sections SET ${fields.join(', ')} WHERE id = ?`, values);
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
      'INSERT INTO reviews (id, cardId, date, rating, confidence, notes, timeSpent, version, isSynced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        review.cardId,
        review.date,
        review.rating,
        review.confidence || null,
        review.notes || null,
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

  // Sessions
  /**
   * Records a learning session to the database
   * @param totalCards Number of cards reviewed in the session
   * @param timeSpent Time spent in seconds
   * @param minCards Minimum cards required for a "complete" session
   */
  async recordSession(totalCards: number, timeSpent: number, minCards: number): Promise<void> {
    await this.init();
    const id = this.generateUUID();
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const createdAt = now.toISOString();
    const completed = totalCards >= minCards;

    try {
      await database.executeSql(
        'INSERT INTO sessions (id, date, cardsReviewed, timeSpent, completed, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        [id, dateStr, totalCards, timeSpent, completed ? 1 : 0, createdAt]
      );
      serviceLogger.info('Session recorded', { id, totalCards, timeSpent, completed });
    } catch (error) {
      serviceLogger.error('Error recording session', error);
      throw error;
    }
  }

  /**
   * Gets all sessions for a specific date
   */
  async getSessionsByDate(date: string): Promise<
    Array<{
      id: string;
      date: string;
      cardsReviewed: number;
      timeSpent: number;
      completed: boolean;
      createdAt: string;
    }>
  > {
    await this.init();
    const rows = await database.getAll(
      'SELECT * FROM sessions WHERE date = ? ORDER BY createdAt DESC',
      [date]
    );
    return rows.map(row => ({
      id: asString(row.id),
      date: asString(row.date),
      cardsReviewed: asNumber(row.cardsReviewed),
      timeSpent: asNumber(row.timeSpent),
      completed: asBool(row.completed),
      createdAt: asString(row.createdAt),
    }));
  }

  /**
   * Gets dates with completed sessions (for streak calculation)
   */
  private async getDatesWithCompletedSessions(): Promise<string[]> {
    await this.init();
    const rows = await database.getAll(
      'SELECT DISTINCT date FROM sessions WHERE completed = 1 ORDER BY date DESC'
    );
    return rows.map(row => asString(row.date));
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
      version: asNumber(row.version, 1),
      isSynced: asBool(row.isSynced),
      lastSyncedAt: row.lastSyncedAt as string | undefined,
      deletedAt: row.deletedAt as string | undefined,
    }));
  }

  async createChallenge(
    challenge: Omit<Challenge, 'id' | 'createdAt' | 'version' | 'isSynced'>
  ): Promise<Challenge> {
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
        version: 1,
        isSynced: false,
      } as Challenge;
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
      version: 1,
      isSynced: false,
    } as Challenge;
  }

  /**
   * Calculates the current streak of consecutive days with completed sessions
   * A streak is maintained if the user completes at least one session per active day
   */
  async getCurrentStreak(): Promise<number> {
    await this.init();
    const completedDates = await this.getDatesWithCompletedSessions();

    if (completedDates.length === 0) {
      return 0;
    }

    const settings = await this.getSettings();
    const activeDays = settings.activeDays;

    // Sort dates in descending order (most recent first)
    const sortedDates = [...completedDates].sort((a, b) => b.localeCompare(a));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    // Check if today or yesterday has a session (streak can continue)
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const hasSessionToday = sortedDates.includes(todayStr);
    const hasSessionYesterday = sortedDates.includes(yesterdayStr);

    // If no session today or yesterday, check if today is an active day
    const todayDayOfWeek = today.getDay();
    const isTodayActive = activeDays.includes(todayDayOfWeek);

    // If today is active but no session today or yesterday, streak is broken
    if (isTodayActive && !hasSessionToday && !hasSessionYesterday) {
      return 0;
    }

    // Count consecutive days with sessions (considering active days only)
    let streak = 0;
    let checkDate = hasSessionToday ? today : yesterday;

    for (let i = 0; i < 365; i++) {
      // Max 1 year lookback
      const checkDateStr = checkDate.toISOString().split('T')[0];
      const dayOfWeek = checkDate.getDay();
      const isActiveDay = activeDays.includes(dayOfWeek);

      if (isActiveDay) {
        if (sortedDates.includes(checkDateStr)) {
          streak++;
        } else {
          // Active day without session - streak broken
          break;
        }
      }
      // Non-active days don't break the streak

      // Move to previous day
      checkDate.setDate(checkDate.getDate() - 1);
    }

    return streak;
  }

  /**
   * Calculates the longest streak ever achieved
   */
  async getLongestStreak(): Promise<number> {
    await this.init();
    const completedDates = await this.getDatesWithCompletedSessions();

    if (completedDates.length === 0) {
      return 0;
    }

    const settings = await this.getSettings();
    const activeDays = settings.activeDays;

    // Sort dates in ascending order (oldest first)
    const sortedDates = [...completedDates].sort((a, b) => a.localeCompare(b));

    let longestStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    for (const dateStr of sortedDates) {
      const currentDate = new Date(dateStr);
      currentDate.setHours(0, 0, 0, 0);

      if (lastDate === null) {
        currentStreak = 1;
      } else {
        // Check if this continues the streak
        let expectedDate = new Date(lastDate);
        let foundGap = false;

        // Move forward day by day until we reach currentDate
        while (expectedDate < currentDate) {
          expectedDate.setDate(expectedDate.getDate() + 1);
          const expectedDayOfWeek = expectedDate.getDay();
          const isActiveDay = activeDays.includes(expectedDayOfWeek);

          if (expectedDate.getTime() === currentDate.getTime()) {
            // We reached the current date
            currentStreak++;
            break;
          } else if (isActiveDay) {
            // This is an active day without a session - streak broken
            foundGap = true;
            break;
          }
          // Non-active days are skipped
        }

        if (foundGap) {
          longestStreak = Math.max(longestStreak, currentStreak);
          currentStreak = 1;
        }
      }

      lastDate = currentDate;
    }

    longestStreak = Math.max(longestStreak, currentStreak);
    return longestStreak;
  }

  /**
   * Calculates weekly goal progress based on settings
   * Returns progress percentage, goal value, and goal type
   */
  async getWeeklyGoalProgress(): Promise<{
    progress: number;
    value: number;
    type: 'cards' | 'time';
  }> {
    await this.init();
    const settings = await this.getSettings();

    const goalType = settings.weeklyGoalType || 'cards';
    const goalValue = settings.weeklyGoalValue || 10;

    // Get start of current week (Monday)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Adjust for Monday start
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - diff);
    weekStart.setHours(0, 0, 0, 0);
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Get all sessions from this week
    const rows = await database.getAll('SELECT * FROM sessions WHERE date >= ? ORDER BY date ASC', [
      weekStartStr,
    ]);

    let achieved = 0;

    if (goalType === 'cards') {
      // Sum all cards reviewed this week
      achieved = rows.reduce((sum, row) => sum + asNumber(row.cardsReviewed), 0);
    } else {
      // Sum all time spent this week (in minutes)
      const totalSeconds = rows.reduce((sum, row) => sum + asNumber(row.timeSpent), 0);
      achieved = Math.floor(totalSeconds / 60);
    }

    // Calculate progress percentage (capped at 100)
    const progress = Math.min(100, Math.round((achieved / goalValue) * 100));

    return { progress, value: goalValue, type: goalType };
  }

  /**
   * Gets total minutes spent learning (all time)
   */
  async getTotalMinutes(): Promise<number> {
    await this.init();
    const rows = await database.getAll('SELECT timeSpent FROM sessions');
    const totalSeconds = rows.reduce((sum, row) => sum + asNumber(row.timeSpent), 0);
    return Math.floor(totalSeconds / 60);
  }

  /**
   * Gets the best day (most cards reviewed) with date
   */
  async getBestDay(): Promise<{ cards: number; date: string | undefined }> {
    await this.init();
    const rows = await database.getAll(
      'SELECT date, cardsReviewed FROM sessions ORDER BY cardsReviewed DESC LIMIT 1'
    );
    if (rows.length === 0) {
      return { cards: 0, date: undefined };
    }
    return {
      cards: asNumber(rows[0].cardsReviewed),
      date: asString(rows[0].date),
    };
  }

  /**
   * Gets activity data for the last 7 days
   */
  async getLast7DaysActivity(): Promise<Array<{ date: string; cards: number; minutes: number }>> {
    await this.init();
    const result: Array<{ date: string; cards: number; minutes: number }> = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const rows = await database.getAll(
        'SELECT cardsReviewed, timeSpent FROM sessions WHERE date = ?',
        [dateStr]
      );

      const cards = rows.reduce((sum, row) => sum + asNumber(row.cardsReviewed), 0);
      const seconds = rows.reduce((sum, row) => sum + asNumber(row.timeSpent), 0);

      result.push({
        date: dateStr,
        cards,
        minutes: Math.floor(seconds / 60),
      });
    }

    return result;
  }

  /**
   * Gets count of completed challenges
   */
  async getCompletedChallengesCount(): Promise<number> {
    await this.init();
    const rows = await database.getAll('SELECT id FROM challenges WHERE completed = 1');
    return rows.length;
  }

  /**
   * Updates the progress of a challenge and marks it complete if target is reached
   */
  async updateChallengeProgress(challengeId: string, progress: number): Promise<void> {
    await this.init();

    // Get current challenge to check target
    const row = await database.getFirst('SELECT * FROM challenges WHERE id = ?', [challengeId]);
    if (!row) {
      serviceLogger.warn('Challenge not found for progress update', { challengeId });
      return;
    }

    const target = asNumber(row.target);
    const completed = progress >= target;
    const completedAt = completed ? new Date().toISOString() : null;

    await database.executeSql(
      'UPDATE challenges SET progress = ?, completed = ?, completedAt = ? WHERE id = ?',
      [progress, completed ? 1 : 0, completedAt, challengeId]
    );

    serviceLogger.info('Challenge progress updated', { challengeId, progress, completed });
  }

  async getEngagementStats(): Promise<EngagementStats> {
    try {
      await this.init();

      // Fetch all stats in parallel for better performance
      const [
        currentStreak,
        longestStreak,
        totalMinutes,
        goalProgress,
        challengesCompleted,
        bestDay,
        last7Days,
      ] = await Promise.all([
        this.getCurrentStreak(),
        this.getLongestStreak(),
        this.getTotalMinutes(),
        this.getWeeklyGoalProgress(),
        this.getCompletedChallengesCount(),
        this.getBestDay(),
        this.getLast7DaysActivity(),
      ]);

      return {
        currentStreak,
        longestStreak,
        totalMinutes,
        weeklyGoalProgress: goalProgress.progress,
        weeklyGoalValue: goalProgress.value,
        weeklyGoalType: goalProgress.type,
        challengesCompleted,
        bestDayCards: bestDay.cards,
        bestDayDate: bestDay.date,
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

  // ============================================
  // E06: Analytics Methods
  // ============================================

  /**
   * E06-3: Calculate global retention rate over the last 7 days
   * Returns the percentage of successful reviews (good + easy) vs total reviews
   */
  async getGlobalRetentionRate(): Promise<{ rate: number; totalReviews: number }> {
    await this.init();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoISO = sevenDaysAgo.toISOString();

    const rows = await database.getAll(
      'SELECT rating FROM reviews WHERE date >= ? ORDER BY date DESC',
      [sevenDaysAgoISO]
    );

    if (rows.length === 0) {
      return { rate: 0, totalReviews: 0 };
    }

    const successful = rows.filter(
      row => asString(row.rating) === 'good' || asString(row.rating) === 'easy'
    ).length;

    const rate = Math.round((successful / rows.length) * 100);
    return { rate, totalReviews: rows.length };
  }

  /**
   * E06-5: Get review load forecast for the next N days
   * Returns array of dates with predicted due card counts
   */
  async getReviewLoadForecast(
    days: number = 7
  ): Promise<Array<{ date: string; dueCards: number }>> {
    await this.init();
    const forecast: Array<{ date: string; dueCards: number }> = [];

    const allCards = await database.getAll(
      'SELECT nextDue, status FROM cards WHERE status != "leech"'
    );

    for (let i = 0; i < days; i++) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + i);
      targetDate.setHours(23, 59, 59, 999);
      const targetISO = targetDate.toISOString();
      const dateStr = targetDate.toISOString().split('T')[0];

      const dueCards = allCards.filter(row => {
        const nextDue = asString(row.nextDue);
        return nextDue && nextDue <= targetISO;
      }).length;

      forecast.push({ date: dateStr, dueCards });
    }

    return forecast;
  }

  /**
   * E06-6: Get cards ranked by memory robustness (stability and recall probability)
   * Returns cards sorted by recall probability (ascending = most fragile first)
   */
  async getCardsByRobustness(limit: number = 50): Promise<
    Array<{
      card: Card;
      recallProbability: number;
      isFragile: boolean;
    }>
  > {
    await this.init();
    const allCards = await database.getAll('SELECT * FROM cards WHERE status != "new"');

    const cardsWithStats = allCards.map(row => {
      const card = this.mapRowToCard(row);
      const recallProbability = fsrs.calculateRecallProbability(card.stability, card.nextDue);
      return {
        card,
        recallProbability,
        isFragile: recallProbability < 0.6,
      };
    });

    // Sort by recall probability (ascending = most fragile first)
    cardsWithStats.sort((a, b) => a.recallProbability - b.recallProbability);

    return cardsWithStats.slice(0, limit);
  }

  /**
   * E06-7: Get analytics aggregated by tag
   */
  async getTagAnalytics(): Promise<
    Array<{
      tag: string;
      cardCount: number;
      avgRetention: number;
      leechCount: number;
    }>
  > {
    await this.init();
    const allCards = await database.getAll('SELECT * FROM cards');
    const tagStats = new Map<string, { cards: Card[]; leeches: number }>();

    allCards.forEach(row => {
      const card = this.mapRowToCard(row);
      card.tags.forEach(tag => {
        if (!tagStats.has(tag)) {
          tagStats.set(tag, { cards: [], leeches: 0 });
        }
        const stats = tagStats.get(tag)!;
        stats.cards.push(card);
        if (card.status === 'leech') {
          stats.leeches++;
        }
      });
    });

    const result: Array<{
      tag: string;
      cardCount: number;
      avgRetention: number;
      leechCount: number;
    }> = [];

    tagStats.forEach((stats, tag) => {
      const avgRetention =
        stats.cards.length > 0
          ? stats.cards.reduce((sum, card) => {
              return sum + fsrs.calculateRecallProbability(card.stability, card.nextDue);
            }, 0) / stats.cards.length
          : 0;

      result.push({
        tag,
        cardCount: stats.cards.length,
        avgRetention: Math.round(avgRetention * 100),
        leechCount: stats.leeches,
      });
    });

    // Sort by card count descending
    result.sort((a, b) => b.cardCount - a.cardCount);

    return result;
  }

  /**
   * E06-8: Calculate quality score for a card
   * Returns score 0-100 and classification (too easy, optimal, too hard)
   */
  getCardQualityScore(card: Card): {
    score: number;
    classification: 'too_easy' | 'optimal' | 'too_hard' | 'new';
  } {
    if (card.status === 'new') {
      return { score: 50, classification: 'new' };
    }

    const recallProbability = fsrs.calculateRecallProbability(card.stability, card.nextDue);

    // Score based on difficulty and stability
    // Optimal cards have moderate difficulty and good stability
    let score = 50;

    // Adjust based on difficulty (optimal around 2.5)
    const difficultyPenalty = Math.abs(card.difficulty - 2.5) * 10;
    score -= difficultyPenalty;

    // Adjust based on stability (higher is better, capped at 30 days impact)
    const stabilityBonus = Math.min(card.stability / 30, 1) * 30;
    score += stabilityBonus;

    // Adjust based on recall probability
    if (recallProbability > 0.95) {
      score += 10; // Very well remembered
    } else if (recallProbability < 0.5) {
      score -= 20; // Fragile
    }

    // Clamp score to 0-100
    score = Math.max(0, Math.min(100, Math.round(score)));

    // Classification
    let classification: 'too_easy' | 'optimal' | 'too_hard' | 'new';
    if (card.difficulty < 1.5 && card.stability > 60) {
      classification = 'too_easy';
    } else if (card.difficulty > 4 || card.status === 'leech') {
      classification = 'too_hard';
    } else {
      classification = 'optimal';
    }

    return { score, classification };
  }

  /**
   * E06-10: Get data for forgetting curve visualization
   * Returns decay curve data points based on card stability
   */
  async getForgettingCurveData(deckId?: string): Promise<{
    avgStability: number;
    curvePoints: Array<{ day: number; retention: number }>;
  }> {
    await this.init();
    let query = 'SELECT stability FROM cards WHERE status != "new"';
    const params: unknown[] = [];

    if (deckId) {
      query += ' AND deckId = ?';
      params.push(deckId);
    }

    const rows = await database.getAll(query, params);

    if (rows.length === 0) {
      return {
        avgStability: 0,
        curvePoints: [],
      };
    }

    const avgStability =
      rows.reduce((sum, row) => sum + asNumber(row.stability, 0.5), 0) / rows.length;

    // Generate curve points for 30 days
    const curvePoints: Array<{ day: number; retention: number }> = [];
    for (let day = 0; day <= 30; day++) {
      // P = e^(-t/S)
      const retention = Math.exp(-day / avgStability) * 100;
      curvePoints.push({ day, retention: Math.round(retention) });
    }

    return { avgStability, curvePoints };
  }

  // ============================================
  // Export Methods
  // ============================================

  /**
   * EXP-2: Export review logs to CSV
   */
  async exportReviewLogsToCSV(): Promise<string> {
    await this.init();
    const rows = await database.getAll('SELECT * FROM reviews ORDER BY date DESC');

    const headers = ['ID', 'Card ID', 'Date', 'Rating', 'Confidence', 'Time Spent (s)'];
    let csv = headers.join(';') + '\n';

    for (const row of rows) {
      const csvRow = [
        asString(row.id),
        asString(row.cardId),
        asString(row.date),
        asString(row.rating),
        row.confidence || '',
        row.timeSpent || '',
      ];
      csv += csvRow.join(';') + '\n';
    }

    return csv;
  }

  /**
   * EXP-3: Export full profile as JSON
   */
  async exportFullProfile(): Promise<string> {
    await this.init();

    const [decks, settings, challenges, allReviews] = await Promise.all([
      this.getAllDecks(),
      this.getSettings(),
      this.getAllChallenges(),
      database.getAll('SELECT * FROM reviews'),
    ]);

    // Get all cards with their data
    const cards: Card[] = [];
    const sections: Section[] = [];

    for (const deck of decks) {
      const deckCards = await this.getCardsByDeckId(deck.id);
      const deckSections = await this.getSectionsByDeckId(deck.id);
      cards.push(...deckCards);
      sections.push(...deckSections);
    }

    const profile = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      decks,
      sections,
      cards,
      reviews: allReviews.map(row => ({
        id: asString(row.id),
        cardId: asString(row.cardId),
        date: asString(row.date),
        rating: asString(row.rating),
        confidence: row.confidence,
        timeSpent: row.timeSpent,
      })),
      settings,
      challenges,
      stats: await this.getEngagementStats(),
    };

    return JSON.stringify(profile, null, 2);
  }

  /**
   * STK-4: Create a full backup of all data
   */
  async createBackup(): Promise<{
    success: boolean;
    data?: string;
    error?: string;
  }> {
    try {
      const profileJson = await this.exportFullProfile();
      return { success: true, data: profileJson };
    } catch (error) {
      serviceLogger.error('Error creating backup', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ========== E01-T04: Saved search filters ==========

  private readonly SAVED_FILTERS_KEY = '@myapp_saved_filters';

  async saveSearchFilter(
    name: string,
    filters: {
      deckId: string | null;
      sectionId: string | null;
      status: string | null;
      tags: string[];
    }
  ): Promise<void> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const existing = await this.getSavedFilters();
    existing.push({ name, filters, createdAt: new Date().toISOString() });
    await AsyncStorage.setItem(this.SAVED_FILTERS_KEY, JSON.stringify(existing));
  }

  async getSavedFilters(): Promise<
    Array<{
      name: string;
      filters: {
        deckId: string | null;
        sectionId: string | null;
        status: string | null;
        tags: string[];
      };
      createdAt: string;
    }>
  > {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const data = await AsyncStorage.getItem(this.SAVED_FILTERS_KEY);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  async deleteSavedFilter(name: string): Promise<void> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const existing = await this.getSavedFilters();
    const filtered = existing.filter(f => f.name !== name);
    await AsyncStorage.setItem(this.SAVED_FILTERS_KEY, JSON.stringify(filtered));
  }

  // ========== E03-T09: Session state persistence for recovery ==========

  private readonly SESSION_STATE_KEY = '@myapp_session_state';

  async saveSessionState(state: {
    cardIds: string[];
    currentIndex: number;
    stats: { again: number; hard: number; good: number; easy: number };
    timestamp: number;
    failedCardIds: string[];
  }): Promise<void> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.setItem(this.SESSION_STATE_KEY, JSON.stringify(state));
  }

  async getSessionState(): Promise<{
    cardIds: string[];
    currentIndex: number;
    stats: { again: number; hard: number; good: number; easy: number };
    timestamp: number;
    failedCardIds: string[];
  } | null> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const data = await AsyncStorage.getItem(this.SESSION_STATE_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  async clearSessionState(): Promise<void> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.removeItem(this.SESSION_STATE_KEY);
  }

  // ========== E05-T09: Update review note retroactively ==========

  async updateReviewNote(cardId: string, notes: string): Promise<void> {
    await this.init();
    // Find the most recent review for this card
    const reviews = await database.getAll(
      'SELECT * FROM reviews WHERE cardId = ? ORDER BY date DESC',
      [cardId]
    );
    if (reviews.length > 0) {
      const reviewId = reviews[0].id as string;
      await database.executeSql('UPDATE reviews SET notes = ? WHERE id = ?', [notes, reviewId]);
    }
  }

  // ========== E06: Analytics methods ==========

  async getRatingDistribution(): Promise<{
    again: number;
    hard: number;
    good: number;
    easy: number;
  }> {
    await this.init();
    const reviews = await database.getAll('SELECT * FROM reviews');
    const distribution = { again: 0, hard: 0, good: 0, easy: 0 };
    for (const row of reviews) {
      const rating = row.rating as string;
      if (rating in distribution) {
        distribution[rating as keyof typeof distribution]++;
      }
    }
    return distribution;
  }

  async getReviewsByTimeOfDay(): Promise<{
    morning: number;
    afternoon: number;
    evening: number;
    night: number;
  }> {
    await this.init();
    const reviews = await database.getAll('SELECT * FROM reviews');
    const result = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    for (const row of reviews) {
      const date = new Date(row.date as string);
      const hour = date.getHours();
      if (hour >= 6 && hour < 12) result.morning++;
      else if (hour >= 12 && hour < 18) result.afternoon++;
      else if (hour >= 18 && hour < 22) result.evening++;
      else result.night++;
    }
    return result;
  }

  async getStatsByTag(): Promise<
    Array<{ tag: string; total: number; successRate: number; avgStability: number }>
  > {
    await this.init();
    const allDecks = await this.getAllDecks();
    const tagMap = new Map<string, { total: number; good: number; stabilitySum: number }>();

    for (const deck of allDecks) {
      const cards = await this.getCardsByDeckId(deck.id);
      for (const card of cards) {
        for (const tag of card.tags) {
          if (!tagMap.has(tag)) {
            tagMap.set(tag, { total: 0, good: 0, stabilitySum: 0 });
          }
          const entry = tagMap.get(tag)!;
          entry.total++;
          entry.stabilitySum += card.stability;
          if (card.status === 'review' || card.status === 'learning') {
            entry.good++;
          }
        }
      }
    }

    return Array.from(tagMap.entries()).map(([tag, data]) => ({
      tag,
      total: data.total,
      successRate: data.total > 0 ? Math.round((data.good / data.total) * 100) : 0,
      avgStability: data.total > 0 ? Math.round((data.stabilitySum / data.total) * 100) / 100 : 0,
    }));
  }

  async getDeckQualityScore(deckId: string): Promise<number> {
    await this.init();
    const cards = await this.getCardsByDeckId(deckId);
    if (cards.length === 0) return 0;

    const leechCount = cards.filter(c => c.status === 'leech').length;
    const reviewCount = cards.filter(c => c.status === 'review').length;
    const avgStability = cards.reduce((sum, c) => sum + c.stability, 0) / cards.length;

    // Score: penalize leeches, reward review cards, reward high stability
    const leechPenalty = (leechCount / cards.length) * 30;
    const reviewBonus = (reviewCount / cards.length) * 40;
    const stabilityBonus = Math.min(avgStability / 10, 1) * 30;

    return Math.round(Math.max(0, Math.min(100, reviewBonus + stabilityBonus - leechPenalty)));
  }

  // ========== E06-T09: Cards to reinforce ==========

  async getCardsToReinforce(
    limit: number = 10
  ): Promise<Array<{ id: string; question: string; stability: number; deckName: string }>> {
    await this.init();
    const decks = await this.getAllDecks();
    const results: Array<{ id: string; question: string; stability: number; deckName: string }> =
      [];

    for (const deck of decks) {
      const cards = await this.getCardsByDeckId(deck.id);
      for (const card of cards) {
        if (card.status !== 'leech' && card.stability < 3 && card.stability > 0) {
          results.push({
            id: card.id,
            question: card.question,
            stability: card.stability,
            deckName: deck.name,
          });
        }
      }
    }

    return results.sort((a, b) => a.stability - b.stability).slice(0, limit);
  }

  /**
   * STK-4: Restore from a backup
   * Warning: This will overwrite all existing data
   */
  async restoreFromBackup(backupJson: string): Promise<{
    success: boolean;
    error?: string;
    stats?: { decks: number; cards: number; reviews: number };
  }> {
    try {
      const backup = JSON.parse(backupJson);

      // Validate backup structure
      if (!backup.decks || !backup.cards || !backup.version) {
        return { success: false, error: 'Invalid backup format' };
      }

      // Clear existing data (order matters for foreign keys)
      await database.executeSql('DELETE FROM reviews', []);
      await database.executeSql('DELETE FROM cards', []);
      await database.executeSql('DELETE FROM sections', []);
      await database.executeSql('DELETE FROM decks', []);

      // Restore decks
      for (const deck of backup.decks) {
        await database.executeSql(
          'INSERT INTO decks (id, name, description, tags, notificationsEnabled, createdAt, updatedAt, version, isSynced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            deck.id,
            deck.name,
            deck.description || null,
            JSON.stringify(deck.tags || []),
            deck.notificationsEnabled ? 1 : 0,
            deck.createdAt,
            deck.updatedAt,
            deck.version || 1,
            0,
          ]
        );
      }

      // Restore sections
      if (backup.sections) {
        for (const section of backup.sections) {
          await database.executeSql(
            'INSERT INTO sections (id, deckId, name, createdAt, version, isSynced) VALUES (?, ?, ?, ?, ?, ?)',
            [section.id, section.deckId, section.name, section.createdAt, section.version || 1, 0]
          );
        }
      }

      // Restore cards
      for (const card of backup.cards) {
        await database.executeSql(
          `INSERT INTO cards (id, deckId, sectionId, question, answer, image, tags, direction, status, stability, difficulty, interval, nextDue, createdAt, updatedAt, version, isSynced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            card.id,
            card.deckId,
            card.sectionId || null,
            card.question,
            card.answer,
            card.image || null,
            JSON.stringify(card.tags || []),
            card.direction || null,
            card.status || 'new',
            card.stability || 0.5,
            card.difficulty || 2.5,
            card.interval || 0,
            card.nextDue || new Date().toISOString(),
            card.createdAt,
            card.updatedAt,
            card.version || 1,
            0,
          ]
        );
      }

      // Restore reviews
      if (backup.reviews) {
        for (const review of backup.reviews) {
          await database.executeSql(
            'INSERT INTO reviews (id, cardId, date, rating, confidence, timeSpent, version, isSynced) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
              review.id,
              review.cardId,
              review.date,
              review.rating,
              review.confidence || null,
              review.timeSpent || null,
              1,
              0,
            ]
          );
        }
      }

      // Restore settings if present
      if (backup.settings) {
        await this.saveSettings(backup.settings);
      }

      serviceLogger.info('Backup restored successfully', {
        decks: backup.decks.length,
        cards: backup.cards.length,
        reviews: backup.reviews?.length || 0,
      });

      return {
        success: true,
        stats: {
          decks: backup.decks.length,
          cards: backup.cards.length,
          reviews: backup.reviews?.length || 0,
        },
      };
    } catch (error) {
      serviceLogger.error('Error restoring backup', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================
  // Sync Support Methods
  // ============================================

  /**
   * Get all unsynced records count across all tables
   */
  async getUnsyncedCount(): Promise<number> {
    await this.init();
    let count = 0;
    for (const table of [
      'decks',
      'cards',
      'sections',
      'reviews',
      'sessions',
      'challenges',
      'settings',
    ]) {
      const rows = await database.getAll(`SELECT id FROM ${table} WHERE isSynced = 0`);
      count += rows.length;
    }
    return count;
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
