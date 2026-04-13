import { motion } from 'framer-motion';
import type { HistoryEntry as HistoryEntryType } from '../types/index';

interface HistoryEntryProps {
  entry: HistoryEntryType;
  onVoicePlay: (text: string) => void;
  onCorrect: (id: string) => void;
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function CorrectionBadge() {
  return (
    <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30">
      Corregido
    </span>
  );
}

function ActionButton({ onClick, ariaLabel, icon }: { onClick: () => void; ariaLabel: string, icon: React.ReactNode }) {
  return (
    <button
      aria-label={ariaLabel}
      onClick={onClick}
      className="w-9 h-9 flex items-center justify-center rounded-lg bg-zinc-800/50 hover:bg-blue-500/20 text-zinc-400 hover:text-blue-400 border border-transparent hover:border-blue-500/30 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50"
    >
      {icon}
    </button>
  );
}

export function HistoryEntry({ entry, onVoicePlay, onCorrect }: HistoryEntryProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      className="group relative flex items-start gap-4 py-3 px-4 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800/60 border border-white/5 transition-all mb-2"
    >
      {/* Glow on hover */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/0 via-blue-500/0 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      <span className="text-[11px] text-zinc-500 font-medium mt-1 shrink-0">
        {formatTimestamp(entry.timestamp)}
      </span>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-100 break-words leading-relaxed">{entry.displayText}</p>
        {entry.corrected && (
          <div className="mt-1.5 flex">
            <CorrectionBadge />
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <ActionButton
          ariaLabel="Reproducir entrada del historial"
          onClick={() => onVoicePlay(entry.displayText)}
          icon={<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2.586l3.707 3.707A.996.996 0 0015 19V5a.996.996 0 00-1.707-.707L9.586 8H7a2 2 0 00-2 2z"/></svg>}
        />
        <ActionButton
          ariaLabel="Corregir entrada del historial"
          onClick={() => onCorrect(entry.id)}
          icon={<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>}
        />
      </div>
    </motion.div>
  );
}
