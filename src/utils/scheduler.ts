/**
 * FSRS (Free Spaced Repetition Scheduler) Implementation
 * Basé sur l'algorithme FSRS pour la répétition espacée adaptative
 */

// Constantes FSRS
const FSRS_CONSTANTS = {
  // Valeurs initiales
  INITIAL_STABILITY: 0.5, // S₀ en jours
  INITIAL_DIFFICULTY: 2.5, // D₀ (1-5)

  // Facteurs de mise à jour de la difficulté
  DIFFICULTY_AGAIN: 0.3,
  DIFFICULTY_HARD: 0.15,
  DIFFICULTY_GOOD: -0.15,
  DIFFICULTY_EASY: -0.3,

  // Facteurs de mise à jour de la stabilité
  STABILITY_AGAIN: 0.1, // Multiplicateur pour Again
  STABILITY_HARD: 0.5, // Multiplicateur pour Hard
  STABILITY_GOOD: 1.5, // Multiplicateur pour Good
  STABILITY_EASY: 2.5, // Multiplicateur pour Easy

  // Intervalles minimaux (en jours)
  MIN_INTERVAL_AGAIN: 0.1, // ~2.4 heures
  MIN_INTERVAL_HARD: 0.5, // ~12 heures
  MIN_INTERVAL_GOOD: 1.0, // 1 jour
  MIN_INTERVAL_EASY: 2.0, // 2 jours

  // Limites
  MAX_DIFFICULTY: 5.0,
  MIN_DIFFICULTY: 1.0,
  MIN_STABILITY: 0.1,
};

export const fsrs = {
  /**
   * Initialise les paramètres FSRS d'une nouvelle carte
   * US: Initialiser les paramètres FSRS d'une carte
   */
  initializeCard(): {
    status: 'new';
    stability: number;
    difficulty: number;
    interval: number;
    nextDue: string;
  } {
    const now = new Date().toISOString();
    return {
      status: 'new',
      stability: FSRS_CONSTANTS.INITIAL_STABILITY,
      difficulty: FSRS_CONSTANTS.INITIAL_DIFFICULTY,
      interval: 0,
      nextDue: now, // Disponible immédiatement pour la première révision
    };
  },

  /**
   * Calcule la probabilité de rappel P = e^(-t/S)
   * où t = temps écoulé depuis la dernière révision (en jours)
   * et S = stabilité actuelle (en jours)
   * US: Prioriser les cartes selon le plus faible P(rappel)
   */
  calculateRecallProbability(stability: number, lastReviewDate: string): number {
    const now = new Date();
    const lastReview = new Date(lastReviewDate);
    const elapsedDays = (now.getTime() - lastReview.getTime()) / (1000 * 60 * 60 * 24);

    if (elapsedDays <= 0 || stability <= 0) {
      return 1.0; // Carte récemment revue ou stabilité invalide
    }

    // P = e^(-t/S)
    return Math.exp(-elapsedDays / stability);
  },

  /**
   * Met à jour la stabilité S et la difficulté D après une review
   * US: Mettre à jour stabilité S et difficulté D
   */
  updateParameters(
    stability: number,
    difficulty: number,
    rating: 'again' | 'hard' | 'good' | 'easy',
    currentInterval: number = 0
  ): {
    newStability: number;
    newDifficulty: number;
    interval: number;
    newStatus: 'learning' | 'review';
  } {
    let newDifficulty = difficulty;
    let newStability = stability;
    let interval = 0;
    let newStatus: 'learning' | 'review' = 'review';

    // Mise à jour de la difficulté D
    switch (rating) {
      case 'again':
        newDifficulty = Math.min(
          FSRS_CONSTANTS.MAX_DIFFICULTY,
          difficulty + FSRS_CONSTANTS.DIFFICULTY_AGAIN
        );
        newStability = Math.max(
          FSRS_CONSTANTS.MIN_STABILITY,
          stability * FSRS_CONSTANTS.STABILITY_AGAIN
        );
        interval = FSRS_CONSTANTS.MIN_INTERVAL_AGAIN;
        newStatus = 'learning';
        break;
      case 'hard':
        newDifficulty = Math.min(
          FSRS_CONSTANTS.MAX_DIFFICULTY,
          difficulty + FSRS_CONSTANTS.DIFFICULTY_HARD
        );
        newStability = Math.max(
          FSRS_CONSTANTS.MIN_STABILITY,
          stability * FSRS_CONSTANTS.STABILITY_HARD
        );
        // Pour Hard, on utilise 0.5 * intervalle actuel ou minimum
        interval = Math.max(FSRS_CONSTANTS.MIN_INTERVAL_HARD, currentInterval * 0.5);
        newStatus = currentInterval > 0 ? 'review' : 'learning';
        break;
      case 'good':
        newDifficulty = Math.max(
          FSRS_CONSTANTS.MIN_DIFFICULTY,
          difficulty + FSRS_CONSTANTS.DIFFICULTY_GOOD
        );
        newStability = stability * FSRS_CONSTANTS.STABILITY_GOOD;
        // Pour Good, on multiplie l'intervalle par un facteur basé sur la nouvelle stabilité
        interval = Math.max(FSRS_CONSTANTS.MIN_INTERVAL_GOOD, newStability);
        newStatus = 'review';
        break;
      case 'easy':
        newDifficulty = Math.max(
          FSRS_CONSTANTS.MIN_DIFFICULTY,
          difficulty + FSRS_CONSTANTS.DIFFICULTY_EASY
        );
        newStability = stability * FSRS_CONSTANTS.STABILITY_EASY;
        // Pour Easy, intervalle plus long
        interval = Math.max(FSRS_CONSTANTS.MIN_INTERVAL_EASY, newStability * 1.5);
        newStatus = 'review';
        break;
    }

    // S'assurer que la stabilité ne dépasse pas des valeurs raisonnables
    newStability = Math.min(newStability, 365); // Maximum 1 an

    return { newStability, newDifficulty, interval, newStatus };
  },

  /**
   * Calcule l'intervalle optimal via FSRS
   * US: Calculer l'intervalle optimal via FSRS
   */
  calculateInterval(
    stability: number,
    difficulty: number,
    rating: 'again' | 'hard' | 'good' | 'easy',
    currentInterval: number = 0
  ): number {
    const { interval } = this.updateParameters(stability, difficulty, rating, currentInterval);
    return interval;
  },

  /**
   * Calcule la prochaine date de révision
   */
  getNextDueDate(interval: number): string {
    const now = new Date();
    // Convertir l'intervalle en millisecondes
    const intervalMs = interval * 24 * 60 * 60 * 1000;
    const nextDue = new Date(now.getTime() + intervalMs);
    return nextDue.toISOString();
  },

  /**
   * Vérifie si une carte est due pour révision
   */
  isDue(nextDue: string): boolean {
    return new Date(nextDue) <= new Date();
  },

  /**
   * Vérifie si un jour est actif selon les paramètres utilisateur
   */
  isActiveDay(dayOfWeek: number, activeDays: number[]): boolean {
    return activeDays.includes(dayOfWeek);
  },
};
