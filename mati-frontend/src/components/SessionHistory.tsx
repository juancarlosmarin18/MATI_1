import { useEffect, useRef } from 'react';
import type { HistoryEntry as HistoryEntryType } from '../types/index';
import { HistoryEntry } from './HistoryEntry';

interface SessionHistoryProps {
  history: HistoryEntryType[];
  onVoicePlay: (text: string) => void;
  onCorrect: (id: string) => void;
}

export function SessionHistory({ history, onVoicePlay, onCorrect }: SessionHistoryProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <div className="overflow-y-auto flex-1 px-4 py-2" aria-label="Historial de traducciones">
      {sorted.map((entry) => (
        <HistoryEntry
          key={entry.id}
          entry={entry}
          onVoicePlay={onVoicePlay}
          onCorrect={onCorrect}
        />
      ))}
      <div ref={bottomRef} className="h-4" />
    </div>
  );
}
