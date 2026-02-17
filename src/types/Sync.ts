export interface SyncableEntity {
  id: string;
  version: number;
  isSynced: boolean;
  lastSyncedAt?: string;
  updatedAt?: string;
  deletedAt?: string;
  userId?: string;
}

export interface SyncResult {
  success: boolean;
  pushed: { table: string; count: number }[];
  pulled: { table: string; count: number }[];
  conflicts: { table: string; id: string; resolution: 'local' | 'remote' }[];
  errors: string[];
  timestamp: string;
}

export interface SyncState {
  isSyncing: boolean;
  lastSyncAt: string | null;
  lastSyncResult: SyncResult | null;
  pendingChanges: number;
}

export type SyncAction =
  | { type: 'SYNC_START' }
  | { type: 'SYNC_COMPLETE'; payload: SyncResult }
  | { type: 'SYNC_ERROR'; payload: string }
  | { type: 'SET_PENDING_CHANGES'; payload: number }
  | { type: 'SET_LAST_SYNC'; payload: string | null };

export type SyncTableName =
  | 'settings'
  | 'decks'
  | 'sections'
  | 'cards'
  | 'reviews'
  | 'sessions'
  | 'challenges';

/** Order in which tables should be synced (respects foreign keys) */
export const SYNC_TABLE_ORDER: SyncTableName[] = [
  'settings',
  'decks',
  'sections',
  'cards',
  'reviews',
  'sessions',
  'challenges',
];
