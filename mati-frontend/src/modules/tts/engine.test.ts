/**
 * Unit tests for TTS Engine (Web Speech API wrapper)
 * Requirements: 7.5, 7.6
 *
 * Mocks window.speechSynthesis to test engine behaviour without a real browser
 * speech synthesis implementation.
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebSpeechTTSEngine } from './engine';

// ─── Mock helpers ─────────────────────────────────────────────────────────────

interface MockSpeechSynthesis {
  speaking: boolean;
  speak: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
}

function createMockSpeechSynthesis(speaking = false): MockSpeechSynthesis {
  return {
    speaking,
    speak: vi.fn(),
    cancel: vi.fn(),
  };
}

/**
 * Minimal SpeechSynthesisUtterance mock — jsdom does not implement the
 * Web Speech API, so we provide a lightweight stand-in that stores the
 * properties the engine sets and exposes the event handlers.
 */
class MockSpeechSynthesisUtterance {
  text: string;
  lang: string = '';
  onstart: ((e: Event) => void) | null = null;
  onend: ((e: Event) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

// ─── Test setup ───────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('TTS Engine', () => {
  // ── Test 1 ──────────────────────────────────────────────────────────────────
  test('isAvailable() returns false when speechSynthesis is not in window', () => {
    // Remove speechSynthesis from window
    const original = (window as any).speechSynthesis;
    delete (window as any).speechSynthesis;

    const engine = new WebSpeechTTSEngine();
    expect(engine.isAvailable()).toBe(false);

    // Restore
    (window as any).speechSynthesis = original;
  });

  // ── Test 2 ──────────────────────────────────────────────────────────────────
  test('isAvailable() returns true when speechSynthesis is available', () => {
    vi.stubGlobal('speechSynthesis', createMockSpeechSynthesis());

    const engine = new WebSpeechTTSEngine();
    expect(engine.isAvailable()).toBe(true);
  });

  // ── Test 3 ──────────────────────────────────────────────────────────────────
  test('speak() calls speechSynthesis.speak() with an utterance containing the correct text', () => {
    const mock = createMockSpeechSynthesis();
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    engine.speak('Hola mundo');

    expect(mock.speak).toHaveBeenCalledOnce();
    const utterance: MockSpeechSynthesisUtterance = mock.speak.mock.calls[0][0];
    expect(utterance).toBeInstanceOf(MockSpeechSynthesisUtterance);
    expect(utterance.text).toBe('Hola mundo');
  });

  // ── Test 4 ──────────────────────────────────────────────────────────────────
  test("speak() uses 'es-CO' as default language", () => {
    const mock = createMockSpeechSynthesis();
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    engine.speak('Texto de prueba');

    const utterance: MockSpeechSynthesisUtterance = mock.speak.mock.calls[0][0];
    expect(utterance.lang).toBe('es-CO');
  });

  // ── Test 5 ──────────────────────────────────────────────────────────────────
  test('speak() calls speechSynthesis.cancel() first when speech is already active', () => {
    const mock = createMockSpeechSynthesis(true); // speaking: true
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    engine.speak('Nuevo texto');

    // cancel() must be called before speak()
    expect(mock.cancel).toHaveBeenCalledOnce();
    expect(mock.speak).toHaveBeenCalledOnce();

    const cancelOrder = mock.cancel.mock.invocationCallOrder[0];
    const speakOrder = mock.speak.mock.invocationCallOrder[0];
    expect(cancelOrder).toBeLessThan(speakOrder);
  });

  // ── Test 6 ──────────────────────────────────────────────────────────────────
  test('stop() calls speechSynthesis.cancel()', () => {
    const mock = createMockSpeechSynthesis();
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    engine.stop();

    expect(mock.cancel).toHaveBeenCalledOnce();
  });

  // ── Test 7 ──────────────────────────────────────────────────────────────────
  test('onStart handler is called when utterance starts', () => {
    const mock = createMockSpeechSynthesis();
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    const onStart = vi.fn();
    engine.onStart(onStart);
    engine.speak('Texto');

    const utterance: MockSpeechSynthesisUtterance = mock.speak.mock.calls[0][0];
    // Simulate the browser firing the onstart event
    utterance.onstart?.(new Event('start'));

    expect(onStart).toHaveBeenCalledOnce();
  });

  // ── Test 8 ──────────────────────────────────────────────────────────────────
  test('onEnd handler is called when utterance ends', () => {
    const mock = createMockSpeechSynthesis();
    vi.stubGlobal('speechSynthesis', mock);

    const engine = new WebSpeechTTSEngine();
    const onEnd = vi.fn();
    engine.onEnd(onEnd);
    engine.speak('Texto');

    const utterance: MockSpeechSynthesisUtterance = mock.speak.mock.calls[0][0];
    // Simulate the browser firing the onend event
    utterance.onend?.(new Event('end'));

    expect(onEnd).toHaveBeenCalledOnce();
  });
});
