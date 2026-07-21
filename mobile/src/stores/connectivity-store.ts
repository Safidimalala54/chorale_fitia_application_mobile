import { create } from 'zustand';

export type NetworkStatus = 'unknown' | 'online' | 'offline';

type ConnectivityState = {
  status: NetworkStatus;
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  setNetworkState: (isConnected: boolean | null, isInternetReachable: boolean | null) => void;
};

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  status: 'unknown',
  isConnected: null,
  isInternetReachable: null,
  setNetworkState: (isConnected, isInternetReachable) => {
    const definitelyOffline = isConnected === false || isInternetReachable === false;
    const definitelyOnline = isConnected === true && isInternetReachable !== false;

    set({
      isConnected,
      isInternetReachable,
      status: definitelyOffline ? 'offline' : definitelyOnline ? 'online' : 'unknown',
    });
  },
}));

