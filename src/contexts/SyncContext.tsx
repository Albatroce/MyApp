import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { SyncState, SyncAction, SyncResult } from '../types/Sync';
import syncService from '../services/syncService';
import { useAuth } from './AuthContext';
import { onAppForeground } from '../utils/networkUtils';

interface SyncContextType {
  state: SyncState;
  triggerSync: () => Promise<void>;
  fullSync: () => Promise<void>;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

const initialState: SyncState = {
  isSyncing: false,
  lastSyncAt: null,
  lastSyncResult: null,
  pendingChanges: 0,
};

function syncReducer(state: SyncState, action: SyncAction): SyncState {
  switch (action.type) {
    case 'SYNC_START':
      return {
        ...state,
        isSyncing: true,
      };
    case 'SYNC_COMPLETE':
      return {
        ...state,
        isSyncing: false,
        lastSyncAt: action.payload.timestamp,
        lastSyncResult: action.payload,
      };
    case 'SYNC_ERROR':
      return {
        ...state,
        isSyncing: false,
      };
    case 'SET_PENDING_CHANGES':
      return {
        ...state,
        pendingChanges: action.payload,
      };
    case 'SET_LAST_SYNC':
      return {
        ...state,
        lastSyncAt: action.payload,
      };
    default:
      return state;
  }
}

interface SyncProviderProps {
  children: ReactNode;
}

export function SyncProvider({ children }: SyncProviderProps) {
  const [state, dispatch] = useReducer(syncReducer, initialState);
  const { state: authState } = useAuth();

  const triggerSync = useCallback(async (): Promise<void> => {
    if (!authState.isAuthenticated || authState.isOfflineMode) {
      return;
    }

    try {
      dispatch({ type: 'SYNC_START' });
      const result: SyncResult = await syncService.incrementalSync();
      dispatch({ type: 'SYNC_COMPLETE', payload: result });
    } catch (error) {
      dispatch({
        type: 'SYNC_ERROR',
        payload: error instanceof Error ? error.message : 'Sync failed',
      });
    }
  }, [authState.isAuthenticated, authState.isOfflineMode]);

  const doFullSync = useCallback(async (): Promise<void> => {
    if (!authState.isAuthenticated || authState.isOfflineMode) {
      return;
    }

    try {
      dispatch({ type: 'SYNC_START' });
      const result: SyncResult = await syncService.fullSync();
      dispatch({ type: 'SYNC_COMPLETE', payload: result });
    } catch (error) {
      dispatch({
        type: 'SYNC_ERROR',
        payload: error instanceof Error ? error.message : 'Full sync failed',
      });
    }
  }, [authState.isAuthenticated, authState.isOfflineMode]);

  // Initialize sync when authenticated
  useEffect(() => {
    if (authState.isAuthenticated && !authState.isOfflineMode) {
      syncService.init();
      doFullSync();
      syncService.startAutoSync();

      return () => {
        syncService.stopAutoSync();
      };
    }
  }, [authState.isAuthenticated, authState.isOfflineMode, doFullSync]);

  // Trigger sync when app comes to foreground
  useEffect(() => {
    const unsubscribe = onAppForeground(() => {
      triggerSync();
    });

    return unsubscribe;
  }, [triggerSync]);

  // Periodically update pending changes count
  useEffect(() => {
    const updatePendingChanges = async () => {
      try {
        const count = await syncService.getPendingChangesCount();
        dispatch({ type: 'SET_PENDING_CHANGES', payload: count });
      } catch {
        // Silently ignore errors when fetching pending changes
      }
    };

    updatePendingChanges();

    const interval = setInterval(updatePendingChanges, 30000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const value: SyncContextType = {
    state,
    triggerSync,
    fullSync: doFullSync,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextType {
  const context = useContext(SyncContext);
  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
}
