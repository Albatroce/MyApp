export interface Deck {
  id: string;
  name: string;
  description?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Section {
  id: string;
  deckId: string;
  name: string;
  createdAt: string;
}

export interface Card {
  id: string;
  deckId: string;
  sectionId?: string;
  question: string;
  answer: string;
  image?: string;
  tags: string[];
  status: 'new' | 'learning' | 'review' | 'leech';
  stability: number; // S in FSRS
  difficulty: number; // D in FSRS
  interval: number; // days
  nextDue: string; // ISO date
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  cardId: string;
  date: string; // ISO
  rating: 'again' | 'hard' | 'good' | 'easy';
  confidence?: 'low' | 'medium' | 'high';
  timeSpent?: number; // seconds
}

export interface Settings {
  maxReviewsPerDay: number;
  maxNewPerDay: number;
  activeDays: number[]; // 0-6 for Sun-Sat
  notificationsEnabled: boolean;
  rectoVersoEnabled: boolean;
  defaultSessionMode: 'complete' | 'timeboxed';
}

export interface Question {
  id: string;
  testId: string;
  question: string;
  type: 'text' | 'yes-no' | 'single-choice' | 'multiple-choice';
  options?: string[];
  correctAnswer?: number | string | string[];
  explanation?: string;
}

export interface Answer {
  id?: string;
  questionId: string;
  answer: number | string | string[];
  isCorrect: boolean;
}

export interface Test {
  id: string;
  deckId: string;
  name: string;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
}

export interface TestExecution {
  id: string;
  testId: string;
  testName: string;
  startedAt: string;
  completedAt?: string;
  answers: unknown[];
  score?: number;
  totalQuestions?: number;
}
