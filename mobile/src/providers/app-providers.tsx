import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import type { PropsWithChildren } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DATABASE_NAME } from '@/database/constants';
import { migrateDatabase } from '@/database/migrations/migrate-database';
import { AudioProvider } from '@/providers/audio-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { getSyncMetadata } from '@/repositories/sync-metadata-repository';
import { reconcileDownloadFiles } from '@/services/downloads/download-manager';
import { isAbortError, syncCatalog, toSyncErrorMessage } from '@/services/sync/sync-engine';
import { useConnectivityStore } from '@/stores/connectivity-store';
import { useSyncStore } from '@/stores/sync-store';
import { colors, spacing, typography } from '@/theme/tokens';

export function AppProviders({ children }: PropsWithChildren) {
  const [databaseError, setDatabaseError] = useState<string | null>(null);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            networkMode: 'always',
            retry: 0,
            staleTime: Number.POSITIVE_INFINITY,
          },
          mutations: {
            networkMode: 'online',
            retry: 0,
          },
        },
      }),
  );

  if (databaseError) {
    return (
      <View style={styles.databaseErrorScreen}>
        <Text accessibilityRole="header" style={styles.databaseErrorTitle}>
          Base locale indisponible
        </Text>
        <Text style={styles.databaseErrorDescription}>{databaseError}</Text>
        <Text style={styles.databaseErrorHint}>Fermez puis relancez l’application.</Text>
      </View>
    );
  }

  return (
    <SQLiteProvider
      databaseName={DATABASE_NAME}
      onError={(error) => {
        if (__DEV__) {
          console.error('[sqlite] initialisation impossible', error);
        }
        setDatabaseError(error.message || 'La base SQLite ne peut pas être initialisée.');
      }}
      onInit={migrateDatabase}
      options={{ enableChangeListener: true }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AudioProvider>
            <RuntimeCoordinator>{children}</RuntimeCoordinator>
          </AudioProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}

function RuntimeCoordinator({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();
  const networkStatus = useConnectivityStore((state) => state.status);
  const setNetworkState = useConnectivityStore((state) => state.setNetworkState);
  const manualRequestId = useSyncStore((state) => state.manualRequestId);
  const cancelRequestId = useSyncStore((state) => state.cancelRequestId);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeSyncRef = useRef<Promise<void> | null>(null);
  const lastManualRequestRef = useRef(manualRequestId);
  const lastCancelRequestRef = useRef(cancelRequestId);

  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      setNetworkState(state.isConnected, state.isInternetReachable);
      onlineManager.setOnline(state.isConnected === true && state.isInternetReachable !== false);
    });
  }, [setNetworkState]);

  useEffect(() => {
    void getSyncMetadata(db).then((metadata) => useSyncStore.getState().hydrate(metadata));
  }, [db]);

  useEffect(() => {
    void reconcileDownloadFiles(db)
      .then(async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['local', 'downloads'] }),
          queryClient.invalidateQueries({ queryKey: ['local', 'songs'] }),
        ]);
      })
      .catch((error) => {
        if (__DEV__) {
          console.error('[downloads] réconciliation impossible', error);
        }
      });
  }, [db, queryClient]);

  const runSync = useCallback(async () => {
    if (activeSyncRef.current) {
      return activeSyncRef.current;
    }
    if (useConnectivityStore.getState().status !== 'online') {
      useSyncStore.getState().fail('Connexion requise pour mettre à jour le catalogue.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    useSyncStore.getState().start();

    const task = (async () => {
      try {
        const result = await syncCatalog(db, {
          signal: controller.signal,
          onProgress: ({ cursor, completedPages }) =>
            useSyncStore.getState().progress(cursor, completedPages),
        });
        useSyncStore.getState().succeed(result.cursor, result.completedPages, result.completedAt);
        await queryClient.invalidateQueries({ queryKey: ['local'] });
      } catch (error) {
        if (isAbortError(error)) {
          useSyncStore.getState().cancel();
        } else {
          useSyncStore.getState().fail(toSyncErrorMessage(error));
        }
      } finally {
        abortControllerRef.current = null;
        activeSyncRef.current = null;
      }
    })();

    activeSyncRef.current = task;
    return task;
  }, [db, queryClient]);

  useEffect(() => {
    if (networkStatus === 'online') {
      void runSync();
    }
  }, [networkStatus, runSync]);

  useEffect(() => {
    if (manualRequestId !== lastManualRequestRef.current) {
      lastManualRequestRef.current = manualRequestId;
      void runSync();
    }
  }, [manualRequestId, runSync]);

  useEffect(() => {
    if (cancelRequestId !== lastCancelRequestRef.current) {
      lastCancelRequestRef.current = cancelRequestId;
      abortControllerRef.current?.abort();
    }
  }, [cancelRequestId]);

  useEffect(() => () => abortControllerRef.current?.abort(), []);

  return children;
}

const styles = StyleSheet.create({
  databaseErrorScreen: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  databaseErrorTitle: {
    color: colors.primary900,
    fontSize: typography.title,
    fontWeight: '900',
    textAlign: 'center',
  },
  databaseErrorDescription: {
    color: colors.error,
    fontSize: typography.body,
    lineHeight: 24,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  databaseErrorHint: {
    color: colors.textMuted,
    fontSize: typography.small,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
