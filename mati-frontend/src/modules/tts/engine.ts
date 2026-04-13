// M.A.T.I Frontend — TTS Engine (Web Speech API wrapper)
// Requirements: 7.2, 7.3, 7.4, 7.5, 7.6

import type { TTSEngine } from '../../types/index';

export class WebSpeechTTSEngine implements TTSEngine {
  private startHandler: (() => void) | null = null;
  private endHandler: (() => void) | null = null;

  isAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  speak(text: string, lang: string = 'es-CO'): void {
    if (!this.isAvailable()) return;

    if (window.speechSynthesis.speaking) {
      this.stop();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;

    if (this.startHandler) {
      utterance.onstart = this.startHandler;
    }
    if (this.endHandler) {
      utterance.onend = this.endHandler;
    }

    window.speechSynthesis.speak(utterance);
  }

  stop(): void {
    if (!this.isAvailable()) return;
    window.speechSynthesis.cancel();
  }

  onStart(handler: () => void): void {
    this.startHandler = handler;
  }

  onEnd(handler: () => void): void {
    this.endHandler = handler;
  }
}

export const ttsEngine: TTSEngine = new WebSpeechTTSEngine();
