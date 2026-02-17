/**
 * Service d'authentification
 * Gère l'inscription, la connexion, la déconnexion et la gestion de session
 * via Supabase Auth.
 */

import { User as SupabaseUser } from '@supabase/supabase-js';
import { logger } from '../utils/logger';
import { getSupabase } from './supabaseClient';
import { AuthUser } from '../types/Auth';

const authLog = logger.createContext('Auth');

class AuthService {
  private currentUser: AuthUser | null = null;

  /**
   * Inscription par email et mot de passe
   */
  async signUpWithEmail(email: string, password: string, displayName?: string): Promise<AuthUser> {
    const client = getSupabase();
    if (!client) {
      throw new Error("Supabase n'est pas configuré. L'inscription est indisponible.");
    }

    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName,
          },
        },
      });

      if (error) {
        authLog.error("Échec de l'inscription", error);
        throw error;
      }

      if (!data.user) {
        throw new Error("Aucun utilisateur retourné après l'inscription.");
      }

      const user = this.mapSupabaseUser(data.user);
      this.currentUser = user;
      authLog.info('Inscription réussie', { email: user.email });
      return user;
    } catch (error) {
      authLog.error("Erreur lors de l'inscription", error);
      throw error;
    }
  }

  /**
   * Connexion par email et mot de passe
   */
  async signInWithEmail(email: string, password: string): Promise<AuthUser> {
    const client = getSupabase();
    if (!client) {
      throw new Error("Supabase n'est pas configuré. La connexion est indisponible.");
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        authLog.error('Échec de la connexion', error);
        throw error;
      }

      if (!data.user) {
        throw new Error('Aucun utilisateur retourné après la connexion.');
      }

      const user = this.mapSupabaseUser(data.user);
      this.currentUser = user;
      authLog.info('Connexion réussie', { email: user.email });
      return user;
    } catch (error) {
      authLog.error('Erreur lors de la connexion', error);
      throw error;
    }
  }

  /**
   * Déconnexion de l'utilisateur
   */
  async signOut(): Promise<void> {
    const client = getSupabase();
    if (!client) {
      throw new Error("Supabase n'est pas configuré. La déconnexion est indisponible.");
    }

    try {
      const { error } = await client.auth.signOut();

      if (error) {
        authLog.error('Échec de la déconnexion', error);
        throw error;
      }

      this.currentUser = null;
      authLog.info('Déconnexion réussie');
    } catch (error) {
      authLog.error('Erreur lors de la déconnexion', error);
      throw error;
    }
  }

  /**
   * Réinitialisation du mot de passe par email
   */
  async resetPassword(email: string): Promise<void> {
    const client = getSupabase();
    if (!client) {
      throw new Error(
        "Supabase n'est pas configuré. La réinitialisation du mot de passe est indisponible."
      );
    }

    try {
      const { error } = await client.auth.resetPasswordForEmail(email);

      if (error) {
        authLog.error('Échec de la réinitialisation du mot de passe', error);
        throw error;
      }

      authLog.info('Email de réinitialisation envoyé', { email });
    } catch (error) {
      authLog.error('Erreur lors de la réinitialisation du mot de passe', error);
      throw error;
    }
  }

  /**
   * Récupère la session courante
   */
  async getSession() {
    const client = getSupabase();
    if (!client) {
      return null;
    }

    try {
      const { data, error } = await client.auth.getSession();

      if (error) {
        authLog.error('Échec de la récupération de la session', error);
        throw error;
      }

      return data.session;
    } catch (error) {
      authLog.error('Erreur lors de la récupération de la session', error);
      throw error;
    }
  }

  /**
   * Rafraîchit la session courante
   */
  async refreshSession() {
    const client = getSupabase();
    if (!client) {
      return null;
    }

    try {
      const { data, error } = await client.auth.refreshSession();

      if (error) {
        authLog.error('Échec du rafraîchissement de la session', error);
        throw error;
      }

      if (data.user) {
        this.currentUser = this.mapSupabaseUser(data.user);
      }

      authLog.info('Session rafraîchie avec succès');
      return data.session;
    } catch (error) {
      authLog.error('Erreur lors du rafraîchissement de la session', error);
      throw error;
    }
  }

  /**
   * Écoute les changements d'état d'authentification.
   * Returns null if Supabase is not configured.
   */
  onAuthStateChange(callback: (user: AuthUser | null) => void): { unsubscribe: () => void } | null {
    const client = getSupabase();
    if (!client) {
      return null;
    }

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const user = this.mapSupabaseUser(session.user);
        this.currentUser = user;
        callback(user);
      } else {
        this.currentUser = null;
        callback(null);
      }
    });

    return data.subscription;
  }

  /**
   * Retourne l'utilisateur courant
   */
  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  /**
   * Vérifie si un utilisateur est connecté
   */
  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  /**
   * Convertit un utilisateur Supabase en AuthUser
   */
  private mapSupabaseUser(user: SupabaseUser): AuthUser {
    return {
      id: user.id,
      email: user.email ?? '',
      displayName: user.user_metadata?.display_name ?? user.user_metadata?.full_name,
      avatarUrl: user.user_metadata?.avatar_url,
      provider: (user.app_metadata?.provider as AuthUser['provider']) ?? 'email',
      createdAt: user.created_at,
      lastLoginAt: user.last_sign_in_at ?? user.created_at,
    };
  }
}

// Export singleton instance
const authService = new AuthService();
export default authService;
