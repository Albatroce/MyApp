import { Session } from '@supabase/supabase-js';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  provider: 'email' | 'google' | 'apple';
  createdAt: string;
  lastLoginAt: string;
}

export interface AuthState {
  user: AuthUser | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOfflineMode: boolean;
}

export type AuthAction =
  | { type: 'SET_USER'; payload: { user: AuthUser | null; session: Session | null } }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SIGN_OUT' }
  | { type: 'SET_OFFLINE_MODE'; payload: boolean };
