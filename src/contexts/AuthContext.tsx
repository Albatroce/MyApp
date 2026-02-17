import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { AuthUser, AuthState, AuthAction } from '../types/Auth';
import authService from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';

interface AuthContextType {
  state: AuthState;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  skipAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const initialState: AuthState = {
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,
  isOfflineMode: false,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload.user,
        session: action.payload.session ?? state.session,
        isAuthenticated: action.payload.user !== null,
        isOfflineMode: false,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SIGN_OUT':
      return {
        ...state,
        user: null,
        session: null,
        isAuthenticated: false,
        isOfflineMode: false,
      };
    case 'SET_OFFLINE_MODE':
      return {
        ...state,
        isOfflineMode: action.payload,
        isAuthenticated: false,
        isLoading: false,
      };
    default:
      return state;
  }
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    // If Supabase is not configured, go straight to offline mode
    if (!isSupabaseConfigured()) {
      dispatch({ type: 'SET_OFFLINE_MODE', payload: true });
      return;
    }

    const subscription = authService.onAuthStateChange((user: AuthUser | null) => {
      dispatch({ type: 'SET_USER', payload: { user, session: null } });
      dispatch({ type: 'SET_LOADING', payload: false });
    });

    const initializeAuth = async () => {
      try {
        const session = await authService.getSession();
        if (session?.user) {
          const user: AuthUser = {
            id: session.user.id,
            email: session.user.email ?? '',
            provider: 'email',
            createdAt: session.user.created_at,
            lastLoginAt: session.user.last_sign_in_at ?? session.user.created_at,
          };
          dispatch({ type: 'SET_USER', payload: { user, session } });
        }
      } catch {
        // Session retrieval failed, go to offline mode
        dispatch({ type: 'SET_OFFLINE_MODE', payload: true });
      } finally {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };

    initializeAuth();

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const signInWithEmail = async (email: string, password: string): Promise<void> => {
    const user = await authService.signInWithEmail(email, password);
    dispatch({ type: 'SET_USER', payload: { user, session: null } });
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    displayName?: string
  ): Promise<void> => {
    const user = await authService.signUpWithEmail(email, password, displayName);
    dispatch({ type: 'SET_USER', payload: { user, session: null } });
  };

  const signOut = async (): Promise<void> => {
    await authService.signOut();
    dispatch({ type: 'SIGN_OUT' });
  };

  const resetPassword = async (email: string): Promise<void> => {
    await authService.resetPassword(email);
  };

  const skipAuth = (): void => {
    dispatch({ type: 'SET_OFFLINE_MODE', payload: true });
  };

  const value: AuthContextType = {
    state,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    resetPassword,
    skipAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
