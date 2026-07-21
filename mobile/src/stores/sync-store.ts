import { create } from 'zustand';

import type { SyncMetadata } from '@/types/sync';

export type SyncPhase = 'idle' | 'syncing' | 'success' | 'error' | 'cancelled';

type SyncState = {
  phase: SyncPhase;
  cursor: number;
  completedPages: number;
  lastSuccessfulSyncAt: string | null;
  lastAttemptAt: string | null;
  error: string | null;
  manualRequestId: number;
  cancelRequestId: number;
  requestSync: () => void;
  requestCancel: () => void;
  hydrate: (metadata: SyncMetadata) => void;
  start: () => void;
  progress: (cursor: number, completedPages: number) => void;
  succeed: (cursor: number, completedPages: number, completedAt: string) => void;
  fail: (message: string) => void;
  cancel: () => void;
};

export const useSyncStore = create<SyncState>((set) => ({
  phase: 'idle',
  cursor: 0,
  completedPages: 0,
  lastSuccessfulSyncAt: null,
  lastAttemptAt: null,
  error: null,
  manualRequestId: 0,
  cancelRequestId: 0,
  requestSync: () => set((state) => ({ manualRequestId: state.manualRequestId + 1 })),
  requestCancel: () => set((state) => ({ cancelRequestId: state.cancelRequestId + 1 })),
  hydrate: (metadata) =>
    set((state) => ({
      cursor: state.phase === 'syncing' ? state.cursor : metadata.cursor,
      lastSuccessfulSyncAt: metadata.lastSuccessfulSyncAt,
      lastAttemptAt: state.phase === 'syncing' ? state.lastAttemptAt : metadata.lastAttemptAt,
      error: state.phase === 'syncing' ? state.error : metadata.lastError,
      phase: state.phase === 'syncing' ? state.phase : metadata.lastError ? 'error' : 'idle',
    })),
  start: () =>
    set({
      phase: 'syncing',
      completedPages: 0,
      lastAttemptAt: new Date().toISOString(),
      error: null,
    }),
  progress: (cursor, completedPages) => set({ cursor, completedPages }),
  succeed: (cursor, completedPages, completedAt) =>
    set({
      phase: 'success',
      cursor,
      completedPages,
      lastSuccessfulSyncAt: completedAt,
      error: null,
    }),
  fail: (message) => set({ phase: 'error', error: message }),
  cancel: () => set({ phase: 'cancelled', error: null }),
}));
