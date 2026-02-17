/**
 * Unit Tests for AuthService
 *
 * Tests the authService singleton with mocked Supabase client and logger.
 * Covers signUp, signIn, signOut, resetPassword, session management,
 * and auth state change listener.
 */

import authService from '../../src/services/authService';
import { getSupabase } from '../../src/services/supabaseClient';

jest.mock('../../src/services/supabaseClient', () => ({
  getSupabase: jest.fn(),
  isSupabaseConfigured: jest.fn(),
}));

jest.mock('../../src/utils/logger', () => ({
  logger: {
    createContext: jest.fn(() => ({
      info: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    })),
  },
}));

const mockAuth = {
  signUp: jest.fn(),
  signInWithPassword: jest.fn(),
  signOut: jest.fn(),
  resetPasswordForEmail: jest.fn(),
  getSession: jest.fn(),
  refreshSession: jest.fn(),
  onAuthStateChange: jest.fn(),
};

const mockSupabaseClient = { auth: mockAuth };

/**
 * Helper: creates a fake Supabase User object matching the shape
 * that mapSupabaseUser expects.
 */
function createMockSupabaseUser(overrides: Record<string, any> = {}) {
  return {
    id: 'user-123',
    email: 'test@example.com',
    user_metadata: {
      display_name: 'Test User',
      avatar_url: 'https://example.com/avatar.png',
    },
    app_metadata: {
      provider: 'email',
    },
    created_at: '2025-01-01T00:00:00Z',
    last_sign_in_at: '2025-06-01T12:00:00Z',
    ...overrides,
  };
}

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset internal currentUser state between tests
    (authService as any).currentUser = null;
  });

  // ──────────────────────────────────────────────
  // signUpWithEmail
  // ──────────────────────────────────────────────
  describe('signUpWithEmail', () => {
    it('should sign up successfully and return an AuthUser', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signUp.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signUpWithEmail(
        'test@example.com',
        'password123',
        'Test User'
      );

      expect(mockAuth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
        options: {
          data: {
            display_name: 'Test User',
          },
        },
      });
      expect(result).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: 'https://example.com/avatar.png',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-06-01T12:00:00Z',
      });
      // currentUser should be updated
      expect(authService.getCurrentUser()).toEqual(result);
      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should throw when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      await expect(
        authService.signUpWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('Supabase n\'est pas configuré');
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Email already registered');
      mockAuth.signUp.mockResolvedValue({
        data: { user: null },
        error: supabaseError,
      });

      await expect(
        authService.signUpWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('Email already registered');
    });

    it('should throw when no user is returned after sign up', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signUp.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      await expect(
        authService.signUpWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('Aucun utilisateur retourné après l\'inscription.');
    });

    it('should pass undefined displayName when not provided', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signUp.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      await authService.signUpWithEmail('test@example.com', 'password123');

      expect(mockAuth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
        options: {
          data: {
            display_name: undefined,
          },
        },
      });
    });
  });

  // ──────────────────────────────────────────────
  // signInWithEmail
  // ──────────────────────────────────────────────
  describe('signInWithEmail', () => {
    it('should sign in successfully and return an AuthUser', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signInWithEmail(
        'test@example.com',
        'password123'
      );

      expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: 'https://example.com/avatar.png',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-06-01T12:00:00Z',
      });
      expect(authService.getCurrentUser()).toEqual(result);
      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should throw when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      await expect(
        authService.signInWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('Supabase n\'est pas configuré');
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Invalid login credentials');
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: supabaseError,
      });

      await expect(
        authService.signInWithEmail('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid login credentials');
    });

    it('should throw when no user is returned after sign in', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      await expect(
        authService.signInWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('Aucun utilisateur retourné après la connexion.');
    });
  });

  // ──────────────────────────────────────────────
  // signOut
  // ──────────────────────────────────────────────
  describe('signOut', () => {
    it('should sign out successfully and clear currentUser', async () => {
      // First, sign in so currentUser is set
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });
      await authService.signInWithEmail('test@example.com', 'password123');
      expect(authService.isAuthenticated()).toBe(true);

      // Now sign out
      mockAuth.signOut.mockResolvedValue({ error: null });

      await authService.signOut();

      expect(mockAuth.signOut).toHaveBeenCalled();
      expect(authService.getCurrentUser()).toBeNull();
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should throw when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      await expect(authService.signOut()).rejects.toThrow(
        'Supabase n\'est pas configuré'
      );
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Sign out failed');
      mockAuth.signOut.mockResolvedValue({ error: supabaseError });

      await expect(authService.signOut()).rejects.toThrow('Sign out failed');
    });
  });

  // ──────────────────────────────────────────────
  // resetPassword
  // ──────────────────────────────────────────────
  describe('resetPassword', () => {
    it('should send a reset password email successfully', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null });

      await expect(
        authService.resetPassword('test@example.com')
      ).resolves.toBeUndefined();

      expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith(
        'test@example.com'
      );
    });

    it('should throw when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      await expect(
        authService.resetPassword('test@example.com')
      ).rejects.toThrow('Supabase n\'est pas configuré');
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Rate limit exceeded');
      mockAuth.resetPasswordForEmail.mockResolvedValue({
        error: supabaseError,
      });

      await expect(
        authService.resetPassword('test@example.com')
      ).rejects.toThrow('Rate limit exceeded');
    });
  });

  // ──────────────────────────────────────────────
  // getSession
  // ──────────────────────────────────────────────
  describe('getSession', () => {
    it('should return the current session', async () => {
      const mockSession = {
        access_token: 'token-abc',
        refresh_token: 'refresh-xyz',
        user: createMockSupabaseUser(),
      };
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null,
      });

      const result = await authService.getSession();

      expect(result).toEqual(mockSession);
      expect(mockAuth.getSession).toHaveBeenCalled();
    });

    it('should return null when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      const result = await authService.getSession();

      expect(result).toBeNull();
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Session retrieval failed');
      mockAuth.getSession.mockResolvedValue({
        data: { session: null },
        error: supabaseError,
      });

      await expect(authService.getSession()).rejects.toThrow(
        'Session retrieval failed'
      );
    });

    it('should return null when there is no active session', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.getSession.mockResolvedValue({
        data: { session: null },
        error: null,
      });

      const result = await authService.getSession();

      expect(result).toBeNull();
    });
  });

  // ──────────────────────────────────────────────
  // refreshSession
  // ──────────────────────────────────────────────
  describe('refreshSession', () => {
    it('should refresh the session and update currentUser', async () => {
      const mockUser = createMockSupabaseUser();
      const mockSession = {
        access_token: 'new-token',
        refresh_token: 'new-refresh',
        user: mockUser,
      };
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.refreshSession.mockResolvedValue({
        data: { session: mockSession, user: mockUser },
        error: null,
      });

      const result = await authService.refreshSession();

      expect(result).toEqual(mockSession);
      expect(authService.getCurrentUser()).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: 'https://example.com/avatar.png',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-06-01T12:00:00Z',
      });
    });

    it('should return null when Supabase is not configured', async () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      const result = await authService.refreshSession();

      expect(result).toBeNull();
    });

    it('should throw when Supabase returns an error', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      const supabaseError = new Error('Refresh failed');
      mockAuth.refreshSession.mockResolvedValue({
        data: { session: null, user: null },
        error: supabaseError,
      });

      await expect(authService.refreshSession()).rejects.toThrow(
        'Refresh failed'
      );
    });

    it('should not update currentUser when no user is returned', async () => {
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.refreshSession.mockResolvedValue({
        data: { session: { access_token: 'token' }, user: null },
        error: null,
      });

      // Pre-set a currentUser
      (authService as any).currentUser = {
        id: 'old-user',
        email: 'old@example.com',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-01-01T00:00:00Z',
      };

      await authService.refreshSession();

      // currentUser should remain unchanged since data.user was null
      expect(authService.getCurrentUser()?.id).toBe('old-user');
    });
  });

  // ──────────────────────────────────────────────
  // onAuthStateChange
  // ──────────────────────────────────────────────
  describe('onAuthStateChange', () => {
    it('should return null when Supabase is not configured', () => {
      (getSupabase as jest.Mock).mockReturnValue(null);

      const result = authService.onAuthStateChange(jest.fn());

      expect(result).toBeNull();
    });

    it('should subscribe to auth state changes and return unsubscribe handle', () => {
      const mockUnsubscribe = jest.fn();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.onAuthStateChange.mockReturnValue({
        data: {
          subscription: { unsubscribe: mockUnsubscribe },
        },
      });

      const callback = jest.fn();
      const result = authService.onAuthStateChange(callback);

      expect(result).toEqual({ unsubscribe: mockUnsubscribe });
      expect(mockAuth.onAuthStateChange).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    it('should call the callback with an AuthUser when session has a user', () => {
      const mockUnsubscribe = jest.fn();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);

      let capturedListener: Function;
      mockAuth.onAuthStateChange.mockImplementation((listener: Function) => {
        capturedListener = listener;
        return {
          data: {
            subscription: { unsubscribe: mockUnsubscribe },
          },
        };
      });

      const callback = jest.fn();
      authService.onAuthStateChange(callback);

      // Simulate an auth state change event with a user
      const mockUser = createMockSupabaseUser();
      capturedListener!('SIGNED_IN', { user: mockUser });

      expect(callback).toHaveBeenCalledWith({
        id: 'user-123',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: 'https://example.com/avatar.png',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-06-01T12:00:00Z',
      });
      expect(authService.getCurrentUser()).toEqual(
        expect.objectContaining({ id: 'user-123' })
      );
    });

    it('should call the callback with null when session has no user', () => {
      const mockUnsubscribe = jest.fn();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);

      let capturedListener: Function;
      mockAuth.onAuthStateChange.mockImplementation((listener: Function) => {
        capturedListener = listener;
        return {
          data: {
            subscription: { unsubscribe: mockUnsubscribe },
          },
        };
      });

      // Pre-set a currentUser
      (authService as any).currentUser = {
        id: 'user-123',
        email: 'test@example.com',
        provider: 'email',
        createdAt: '2025-01-01T00:00:00Z',
        lastLoginAt: '2025-01-01T00:00:00Z',
      };

      const callback = jest.fn();
      authService.onAuthStateChange(callback);

      // Simulate a sign-out event (no session user)
      capturedListener!('SIGNED_OUT', null);

      expect(callback).toHaveBeenCalledWith(null);
      expect(authService.getCurrentUser()).toBeNull();
    });
  });

  // ──────────────────────────────────────────────
  // getCurrentUser
  // ──────────────────────────────────────────────
  describe('getCurrentUser', () => {
    it('should return null when no user is signed in', () => {
      expect(authService.getCurrentUser()).toBeNull();
    });

    it('should return the current user after sign in', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      await authService.signInWithEmail('test@example.com', 'password123');

      const currentUser = authService.getCurrentUser();
      expect(currentUser).not.toBeNull();
      expect(currentUser!.id).toBe('user-123');
      expect(currentUser!.email).toBe('test@example.com');
    });
  });

  // ──────────────────────────────────────────────
  // isAuthenticated
  // ──────────────────────────────────────────────
  describe('isAuthenticated', () => {
    it('should return false when no user is signed in', () => {
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should return true after successful sign in', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      await authService.signInWithEmail('test@example.com', 'password123');

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should return false after sign out', async () => {
      const mockUser = createMockSupabaseUser();
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });
      await authService.signInWithEmail('test@example.com', 'password123');
      expect(authService.isAuthenticated()).toBe(true);

      mockAuth.signOut.mockResolvedValue({ error: null });
      await authService.signOut();

      expect(authService.isAuthenticated()).toBe(false);
    });
  });

  // ──────────────────────────────────────────────
  // mapSupabaseUser (tested indirectly)
  // ──────────────────────────────────────────────
  describe('mapSupabaseUser (via signIn)', () => {
    it('should use empty string for email when Supabase user email is undefined', async () => {
      const mockUser = createMockSupabaseUser({ email: undefined });
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signInWithEmail('test@example.com', 'password123');

      expect(result.email).toBe('');
    });

    it('should fall back to full_name when display_name is not set', async () => {
      const mockUser = createMockSupabaseUser({
        user_metadata: {
          full_name: 'Full Name User',
          avatar_url: null,
        },
      });
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signInWithEmail('test@example.com', 'password123');

      expect(result.displayName).toBe('Full Name User');
    });

    it('should use created_at as lastLoginAt when last_sign_in_at is null', async () => {
      const mockUser = createMockSupabaseUser({ last_sign_in_at: null });
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signInWithEmail('test@example.com', 'password123');

      expect(result.lastLoginAt).toBe('2025-01-01T00:00:00Z');
    });

    it('should default provider to email when app_metadata.provider is missing', async () => {
      const mockUser = createMockSupabaseUser({
        app_metadata: {},
      });
      (getSupabase as jest.Mock).mockReturnValue(mockSupabaseClient);
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await authService.signInWithEmail('test@example.com', 'password123');

      expect(result.provider).toBe('email');
    });
  });
});
