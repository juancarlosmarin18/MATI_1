import { motion, AnimatePresence } from 'framer-motion';
import type { Translation } from '../types/index';

interface ActiveTranslationProps {
  translation: Translation | null;
  onVoicePlay: (text: string) => void;
  onCorrect: (id: string) => void;
}

function ConfidenceIndicator({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  const color = confidence < 0.7 ? 'text-amber-400' : 'text-blue-400';
  return (
    <div className={`flex items-center gap-1.5 ${color} bg-black/30 px-2 py-1 rounded-md text-xs font-medium`}>
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
      {pct}% Precisión
    </div>
  );
}

function ActionButton({ onClick, ariaLabel, icon }: { onClick: () => void; ariaLabel: string, icon: React.ReactNode }) {
  return (
    <button
      aria-label={ariaLabel}
      onClick={onClick}
      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/20 border border-white/5 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-zinc-300 hover:text-white"
    >
      {icon}
    </button>
  );
}

export function ActiveTranslation({ translation, onVoicePlay, onCorrect }: ActiveTranslationProps) {
  return (
    <div className="w-full flex-shrink-0 p-6 bg-gradient-to-b from-blue-900/10 to-transparent border-b border-white/5">
      <AnimatePresence mode="wait">
        {!translation ? (
          <motion.div 
            key="waiting"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-8 text-zinc-500 gap-3"
          >
            <div className="w-10 h-10 rounded-full border-2 border-zinc-700 border-t-blue-500 animate-spin" />
            <p className="text-sm font-medium tracking-wide">Esperando señas...</p>
          </motion.div>
        ) : (
          <motion.div 
            key={translation.id}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="flex flex-col gap-4"
          >
            <p className={`text-3xl sm:text-4xl font-bold leading-tight tracking-tight ${translation.confidence < 0.7 ? 'text-amber-400' : 'text-white'}`}>
              {translation.text}
            </p>

            <div className="flex items-center justify-between mt-2">
              <ConfidenceIndicator confidence={translation.confidence} />
              
              <div className="flex gap-2">
                <ActionButton
                  ariaLabel="Reproducir traducción"
                  onClick={() => onVoicePlay(translation.text)}
                  icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2.586l3.707 3.707A.996.996 0 0015 19V5a.996.996 0 00-1.707-.707L9.586 8H7a2 2 0 00-2 2z"/></svg>}
                />
                <ActionButton
                  ariaLabel="Corregir traducción"
                  onClick={() => onCorrect(translation.id)}
                  icon={<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
