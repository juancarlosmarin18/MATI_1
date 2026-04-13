/**
 * Unit tests for WebSocket reconnection logic in connector.ts
 * Requirements: 4.3, 4.4
 *
 * Uses Vitest fake timers to simulate reconnection intervals without real waiting.
 * Mocks the global WebSocket class to control connection behavior.
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { createWSConnector } from './connector';
import type { WSStatus } from '../../types/index';

// ─── Mock WebSocket ───────────────────────────────────────────────────────────

interface MockWSInstance {
  url: string;
  readyState: number;
  onopen: (() => void) | null;
  onclose: ((e: Partial<CloseEvent>) => void) | null;
  onerror: (() => void) | null;
  onmessage: ((e: MessageEvent) => void) | null;
  send: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
  triggerOpen(): void;
  triggerClose(): void;
  triggerError(): void;
}

let mockInstances: MockWSInstance[] = [];

class MockWebSocket implements MockWSInstance {
  url: string;
  readyState = 0; // CONNECTING
  onopen: (() => void) | null = null;
  onclose: ((e: Partial<CloseEvent>) => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  send = vi.fn();
  close = vi.fn().mockImplementation(() => {
    this.readyState = 3;
    this.onclose?.({});
  });

  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  constructor(url: string) {
    this.url = url;
    mockInstances.push(this);
  }

  triggerOpen() {
    this.readyState = 1;
    this.onopen?.();
  }

  triggerClose() {
    this.readyState = 3;
    this.onclose?.({});
  }

  triggerError() {
    this.onerror?.();
  }
}

// ─── Test setup ──────────────────────────────────────────────────────────────

beforeEach(() => {
  mockInstances = [];
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', MockWebSocket);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns the most recently created mock WebSocket instance. */
function latestSocket(): MockWSInstance {
  return mockInstances[mockInstances.length - 1];
}

/** Connects the connector and resolves the initial open handshake. */
async function connectAndOpen(url = 'ws://test', sessionId = 'session-1') {
  const connector = createWSConnector(url);
  const connectPromise = connector.connect(sessionId);
  latestSocket().triggerOpen();
  await connectPromise;
  return connector;
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('WebSocket reconnection logic', () => {
  // ── Test 1 ──────────────────────────────────────────────────────────────────
  test('emits "reconnecting" status when WebSocket closes unexpectedly', async () => {
    const statuses: WSStatus[] = [];
    const connector = await connectAndOpen();
    connector.onStatusChange((s) => statuses.push(s));

    // Simulate unexpected close
    latestSocket().triggerClose();

    expect(statuses).toContain('reconnecting');
  });

  // ── Test 2 ──────────────────────────────────────────────────────────────────
  test('attempts to reconnect after 3 seconds on unexpected close', async () => {
    const connector = await connectAndOpen();
    const socketCountBefore = mockInstances.length;

    // Simulate unexpected close
    latestSocket().triggerClose();

    // No new socket yet
    expect(mockInstances.length).toBe(socketCountBefore);

    // Advance exactly 3 seconds
    vi.advanceTimersByTime(3_000);

    // A new WebSocket should have been created
    expect(mockInstances.length).toBe(socketCountBefore + 1);
  });

  // ── Test 3 ──────────────────────────────────────────────────────────────────
  test('emits "disconnected" definitively after exactly 5 failed reconnection attempts', async () => {
    const statuses: WSStatus[] = [];
    const connector = await connectAndOpen();
    connector.onStatusChange((s) => statuses.push(s));

    // Trigger 5 failed reconnection cycles:
    // Each cycle: close current socket → wait 3s → new socket created → close it immediately
    for (let attempt = 0; attempt < 5; attempt++) {
      latestSocket().triggerClose();   // unexpected close → schedules reconnect
      vi.advanceTimersByTime(3_000);   // timer fires → new socket created
      // The new socket fails to open (close without open)
      latestSocket().triggerClose();
    }

    // After 5 exhausted attempts the connector must emit 'disconnected'
    const lastStatus = statuses[statuses.length - 1];
    expect(lastStatus).toBe('disconnected');

    // Should not create any more sockets after max attempts
    const socketCountAfterExhaustion = mockInstances.length;
    vi.advanceTimersByTime(10_000);
    expect(mockInstances.length).toBe(socketCountAfterExhaustion);
  });

  // ── Test 4 ──────────────────────────────────────────────────────────────────
  test('resets reconnectAttempts and emits "connected" after a successful reconnect', async () => {
    const statuses: WSStatus[] = [];
    const connector = await connectAndOpen();
    connector.onStatusChange((s) => statuses.push(s));

    // Trigger one failed attempt then a successful reconnect
    latestSocket().triggerClose();     // unexpected close → 'reconnecting'
    vi.advanceTimersByTime(3_000);     // timer fires → new socket created
    latestSocket().triggerOpen();      // reconnect succeeds → 'connected'

    expect(statuses).toContain('reconnecting');
    expect(statuses[statuses.length - 1]).toBe('connected');

    // After a successful reconnect, the counter resets to 0.
    // A new unexpected close should allow 5 more attempts (not fewer).
    const socketCountAfterReconnect = mockInstances.length;
    latestSocket().triggerClose();
    vi.advanceTimersByTime(3_000);
    expect(mockInstances.length).toBe(socketCountAfterReconnect + 1);
  });

  // ── Test 5 ──────────────────────────────────────────────────────────────────
  test('does not attempt reconnection when disconnect() is called intentionally', async () => {
    const statuses: WSStatus[] = [];
    const connector = await connectAndOpen();
    connector.onStatusChange((s) => statuses.push(s));

    const socketCountBefore = mockInstances.length;

    // Intentional disconnect
    connector.disconnect();

    // Advance time well past the reconnect delay
    vi.advanceTimersByTime(10_000);

    // No new sockets should have been created
    expect(mockInstances.length).toBe(socketCountBefore);

    // Status should be 'disconnected', never 'reconnecting'
    expect(statuses).not.toContain('reconnecting');
    expect(statuses).toContain('disconnected');
  });
});
