import { useSyncStore } from '@/stores/sync-store';

describe('useSyncStore', () => {
  beforeEach(() => {
    useSyncStore.setState({
      phase: 'idle',
      cursor: 0,
      completedPages: 0,
      lastSuccessfulSyncAt: null,
      lastAttemptAt: null,
      error: null,
      manualRequestId: 0,
      cancelRequestId: 0,
    });
  });

  it('tracks a complete synchronization lifecycle', () => {
    const store = useSyncStore.getState();
    store.start();
    useSyncStore.getState().progress(12, 2);
    useSyncStore.getState().succeed(12, 2, '2026-07-21T12:00:00.000Z');

    expect(useSyncStore.getState()).toMatchObject({
      phase: 'success',
      cursor: 12,
      completedPages: 2,
      lastSuccessfulSyncAt: '2026-07-21T12:00:00.000Z',
      error: null,
    });
  });

  it('does not overwrite live progress while hydrating persisted metadata', () => {
    useSyncStore.getState().start();
    useSyncStore.getState().progress(8, 1);

    useSyncStore.getState().hydrate({
      cursor: 3,
      lastSuccessfulSyncAt: '2026-07-20T12:00:00.000Z',
      lastAttemptAt: '2026-07-20T12:00:00.000Z',
      serverTime: null,
      lastError: 'ancienne erreur',
    });

    expect(useSyncStore.getState()).toMatchObject({
      phase: 'syncing',
      cursor: 8,
      completedPages: 1,
      error: null,
    });
  });

  it('increments manual synchronization and cancellation requests', () => {
    useSyncStore.getState().requestSync();
    useSyncStore.getState().requestSync();
    useSyncStore.getState().requestCancel();

    expect(useSyncStore.getState()).toMatchObject({ manualRequestId: 2, cancelRequestId: 1 });
  });
});
