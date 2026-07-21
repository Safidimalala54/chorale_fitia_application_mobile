import { useDownloadStore } from '@/stores/download-store';

describe('useDownloadStore', () => {
  beforeEach(() => useDownloadStore.setState({ items: {} }));

  it('clamps download progress between zero and one', () => {
    useDownloadStore.getState().update('asset-1', 'DOWNLOADING', 150, 100);
    useDownloadStore.getState().update('asset-2', 'DOWNLOADING', -10, 100);

    expect(useDownloadStore.getState().items['asset-1'].progress).toBe(1);
    expect(useDownloadStore.getState().items['asset-2'].progress).toBe(0);
  });

  it('keeps failure details and can clear a runtime entry', () => {
    useDownloadStore.getState().update('asset-1', 'FAILED', 10, 100, 'Connexion interrompue');
    expect(useDownloadStore.getState().items['asset-1']).toMatchObject({
      status: 'FAILED',
      progress: 0.1,
      error: 'Connexion interrompue',
    });

    useDownloadStore.getState().clear('asset-1');
    expect(useDownloadStore.getState().items['asset-1']).toBeUndefined();
  });
});
