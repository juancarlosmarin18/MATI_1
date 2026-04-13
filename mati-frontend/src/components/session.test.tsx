import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionGate } from './SessionGate';
import { SessionLayout } from './SessionLayout';
import { useSessionStore } from '../stores/sessionStore';

// Capture original actions before any test can replace them
const originalActions = {
  startSession: useSessionStore.getState().startSession,
  endSession: useSessionStore.getState().endSession,
};

// Reset store state before each test
beforeEach(() => {
  useSessionStore.setState({
    sessionId: null,
    isActive: false,
    startedAt: null,
    activeTranslation: null,
    history: [],
    startSession: originalActions.startSession,
    endSession: originalActions.endSession,
  });
  vi.restoreAllMocks();
});

// ─── SessionGate tests ────────────────────────────────────────────────────────

describe('SessionGate', () => {
  it('shows "Iniciar atención" button when session is not active', () => {
    render(
      <SessionGate onSessionStart={vi.fn()}>
        <div>children</div>
      </SessionGate>
    );
    expect(screen.getByRole('button', { name: /iniciar atención/i })).toBeTruthy();
  });

  it('does NOT show "Iniciar atención" button when session is active (shows children instead)', () => {
    useSessionStore.setState({ isActive: true, sessionId: 'abc', startedAt: Date.now() });
    render(
      <SessionGate onSessionStart={vi.fn()}>
        <div>children content</div>
      </SessionGate>
    );
    expect(screen.queryByRole('button', { name: /iniciar atención/i })).toBeNull();
    expect(screen.getByText('children content')).toBeTruthy();
  });

  it('clicking "Iniciar atención" calls onSessionStart prop', () => {
    const onSessionStart = vi.fn();
    render(
      <SessionGate onSessionStart={onSessionStart}>
        <div>children</div>
      </SessionGate>
    );
    fireEvent.click(screen.getByRole('button', { name: /iniciar atención/i }));
    expect(onSessionStart).toHaveBeenCalledTimes(1);
  });

  it('clicking "Iniciar atención" calls SessionStore.startSession()', () => {
    const startSession = vi.fn();
    useSessionStore.setState({ startSession } as any);

    render(
      <SessionGate onSessionStart={vi.fn()}>
        <div>children</div>
      </SessionGate>
    );
    fireEvent.click(screen.getByRole('button', { name: /iniciar atención/i }));
    expect(startSession).toHaveBeenCalledTimes(1);
  });
});

// ─── SessionLayout tests ──────────────────────────────────────────────────────

describe('SessionLayout', () => {
  const defaultProps = {
    onSessionEnd: vi.fn(),
    cameraSlot: <div>camera</div>,
    translationSlot: <div>translation</div>,
  };

  it('shows "Finalizar atención" button always', () => {
    render(<SessionLayout {...defaultProps} />);
    expect(screen.getByRole('button', { name: /finalizar atención/i })).toBeTruthy();
  });

  it('clicking "Finalizar atención" shows a confirmation dialog', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<SessionLayout {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: /finalizar atención/i }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
  });

  it('when confirmation is accepted, calls onSessionEnd prop', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onSessionEnd = vi.fn();
    render(<SessionLayout {...defaultProps} onSessionEnd={onSessionEnd} />);
    fireEvent.click(screen.getByRole('button', { name: /finalizar atención/i }));
    expect(onSessionEnd).toHaveBeenCalledTimes(1);
  });

  it('when confirmation is accepted, calls SessionStore.endSession()', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const endSession = vi.fn();
    useSessionStore.setState({ endSession } as any);

    render(<SessionLayout {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: /finalizar atención/i }));
    expect(endSession).toHaveBeenCalledTimes(1);
  });

  it('when confirmation is cancelled, does NOT call onSessionEnd', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onSessionEnd = vi.fn();
    render(<SessionLayout {...defaultProps} onSessionEnd={onSessionEnd} />);
    fireEvent.click(screen.getByRole('button', { name: /finalizar atención/i }));
    expect(onSessionEnd).not.toHaveBeenCalled();
  });

  it('history is cleared after session ends (SessionStore.history is empty)', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    // Pre-populate history
    useSessionStore.setState({
      isActive: true,
      sessionId: 'test-session',
      startedAt: Date.now(),
      history: [
        {
          id: '1',
          originalText: 'hola',
          displayText: 'hola',
          confidence: 0.9,
          timestamp: Date.now(),
          corrected: false,
        },
      ],
    });

    render(<SessionLayout {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: /finalizar atención/i }));

    expect(useSessionStore.getState().history).toHaveLength(0);
  });
});
