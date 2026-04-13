import { create } from 'zustand';
import type { ConnectionState, WSStatus } from '../types/index';

interface ConnectionActions {
  setWsStatus: (status: WSStatus) => void;
  setCameraStatus: (status: 'active' | 'no-permission' | 'disconnected') => void;
  setHandStatus: (status: 'detected' | 'no-signal') => void;
  incrementReconnectAttempts: () => void;
  resetReconnectAttempts: () => void;
}

type ConnectionStore = ConnectionState & ConnectionActions;

export const useConnectionStore = create<ConnectionStore>((set) => ({
  // Initial state
  wsStatus: 'disconnected',
  reconnectAttempts: 0,
  cameraStatus: 'disconnected',
  handStatus: 'no-signal',

  setWsStatus: (status: WSStatus) => set({ wsStatus: status }),

  setCameraStatus: (status: 'active' | 'no-permission' | 'disconnected') =>
    set({ cameraStatus: status }),

  setHandStatus: (status: 'detected' | 'no-signal') => set({ handStatus: status }),

  incrementReconnectAttempts: () =>
    set((state) => ({ reconnectAttempts: state.reconnectAttempts + 1 })),

  resetReconnectAttempts: () => set({ reconnectAttempts: 0 }),
}));
