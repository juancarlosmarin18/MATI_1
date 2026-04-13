import { describe, it, expect, beforeEach } from 'vitest';
import { useConnectionStore } from './connectionStore';

describe('connectionStore', () => {
  beforeEach(() => {
    useConnectionStore.setState({
      wsStatus: 'disconnected',
      reconnectAttempts: 0,
      cameraStatus: 'disconnected',
      handStatus: 'no-signal',
    });
  });

  it('has correct initial state', () => {
    const state = useConnectionStore.getState();
    expect(state.wsStatus).toBe('disconnected');
    expect(state.reconnectAttempts).toBe(0);
    expect(state.cameraStatus).toBe('disconnected');
    expect(state.handStatus).toBe('no-signal');
  });

  describe('setWsStatus', () => {
    it('updates wsStatus to connected', () => {
      useConnectionStore.getState().setWsStatus('connected');
      expect(useConnectionStore.getState().wsStatus).toBe('connected');
    });

    it('updates wsStatus to reconnecting', () => {
      useConnectionStore.getState().setWsStatus('reconnecting');
      expect(useConnectionStore.getState().wsStatus).toBe('reconnecting');
    });

    it('updates wsStatus to disconnected', () => {
      useConnectionStore.getState().setWsStatus('connected');
      useConnectionStore.getState().setWsStatus('disconnected');
      expect(useConnectionStore.getState().wsStatus).toBe('disconnected');
    });
  });

  describe('setCameraStatus', () => {
    it('updates cameraStatus to active', () => {
      useConnectionStore.getState().setCameraStatus('active');
      expect(useConnectionStore.getState().cameraStatus).toBe('active');
    });

    it('updates cameraStatus to no-permission', () => {
      useConnectionStore.getState().setCameraStatus('no-permission');
      expect(useConnectionStore.getState().cameraStatus).toBe('no-permission');
    });

    it('updates cameraStatus to disconnected', () => {
      useConnectionStore.getState().setCameraStatus('active');
      useConnectionStore.getState().setCameraStatus('disconnected');
      expect(useConnectionStore.getState().cameraStatus).toBe('disconnected');
    });
  });

  describe('setHandStatus', () => {
    it('updates handStatus to detected', () => {
      useConnectionStore.getState().setHandStatus('detected');
      expect(useConnectionStore.getState().handStatus).toBe('detected');
    });

    it('updates handStatus to no-signal', () => {
      useConnectionStore.getState().setHandStatus('detected');
      useConnectionStore.getState().setHandStatus('no-signal');
      expect(useConnectionStore.getState().handStatus).toBe('no-signal');
    });
  });

  describe('incrementReconnectAttempts', () => {
    it('increments reconnectAttempts by 1', () => {
      useConnectionStore.getState().incrementReconnectAttempts();
      expect(useConnectionStore.getState().reconnectAttempts).toBe(1);
    });

    it('increments multiple times correctly', () => {
      useConnectionStore.getState().incrementReconnectAttempts();
      useConnectionStore.getState().incrementReconnectAttempts();
      useConnectionStore.getState().incrementReconnectAttempts();
      expect(useConnectionStore.getState().reconnectAttempts).toBe(3);
    });
  });

  describe('resetReconnectAttempts', () => {
    it('resets reconnectAttempts to 0', () => {
      useConnectionStore.getState().incrementReconnectAttempts();
      useConnectionStore.getState().incrementReconnectAttempts();
      useConnectionStore.getState().resetReconnectAttempts();
      expect(useConnectionStore.getState().reconnectAttempts).toBe(0);
    });
  });

  it('actions do not affect unrelated state fields', () => {
    useConnectionStore.getState().setWsStatus('connected');
    const state = useConnectionStore.getState();
    expect(state.cameraStatus).toBe('disconnected');
    expect(state.handStatus).toBe('no-signal');
    expect(state.reconnectAttempts).toBe(0);
  });
});
