import { NativeStackScreenProps } from '@react-navigation/native-stack';

/**
 * Type definitions for the app's navigation system.
 * These types ensure type-safe navigation throughout the app.
 */

/**
 * Root stack parameter list defining all screens and their parameters.
 */
export type RootStackParamList = {
  // Auth screens
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  // App screens
  Home: undefined;
  CreateDeck: undefined;
  DeckDetail: { deckId: string };
  CreateCard: { deckId: string };
  EditCard: { cardId: string; deckId?: string };
  CardDetail: { cardId: string };
  Session: { mode?: 'complete' | 'timeboxed'; maxCards?: number };
  SessionSummary: {
    stats: {
      again: number;
      hard: number;
      good: number;
      easy: number;
      totalCards: number;
      timeSpent?: number;
      failedCardIds?: string[];
    };
  };
  Settings: undefined;
  ImportCSV: { deckId: string };
  Engagement: undefined;
  Challenges: undefined;
  CreateTest: { deckId?: string } | undefined;
  TestList: undefined;
  Questionnaire: { testId: string };
  Leeches: undefined;
  CardSearch: { deckId?: string } | undefined;
};

// Screen-specific prop types
export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type CreateDeckScreenProps = NativeStackScreenProps<RootStackParamList, 'CreateDeck'>;
export type DeckDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'DeckDetail'>;
export type CreateCardScreenProps = NativeStackScreenProps<RootStackParamList, 'CreateCard'>;
export type EditCardScreenProps = NativeStackScreenProps<RootStackParamList, 'EditCard'>;
export type CardDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'CardDetail'>;
export type SessionScreenProps = NativeStackScreenProps<RootStackParamList, 'Session'>;
export type SessionSummaryScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'SessionSummary'
>;
export type SettingsScreenProps = NativeStackScreenProps<RootStackParamList, 'Settings'>;
export type ImportCSVScreenProps = NativeStackScreenProps<RootStackParamList, 'ImportCSV'>;
export type EngagementScreenProps = NativeStackScreenProps<RootStackParamList, 'Engagement'>;
export type ChallengesScreenProps = NativeStackScreenProps<RootStackParamList, 'Challenges'>;
export type CreateTestScreenProps = NativeStackScreenProps<RootStackParamList, 'CreateTest'>;
export type TestListScreenProps = NativeStackScreenProps<RootStackParamList, 'TestList'>;
export type QuestionnaireScreenProps = NativeStackScreenProps<RootStackParamList, 'Questionnaire'>;
export type LeechesScreenProps = NativeStackScreenProps<RootStackParamList, 'Leeches'>;
export type CardSearchScreenProps = NativeStackScreenProps<RootStackParamList, 'CardSearch'>;
export type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
export type SignUpScreenProps = NativeStackScreenProps<RootStackParamList, 'SignUp'>;
export type ForgotPasswordScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ForgotPassword'
>;
