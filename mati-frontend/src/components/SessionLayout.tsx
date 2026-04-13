import React, { useState } from 'react';
import { useSessionStore } from '../stores/sessionStore';
import { motion } from 'framer-motion';

interface SessionLayoutProps {
  onSessionEnd: () => void;
  cameraSlot: React.ReactNode;
  translationSlot: React.ReactNode;
}

export function SessionLayout({ onSessionEnd, cameraSlot, translationSlot }: SessionLayoutProps) {
  const endSession = useSessionStore((s) => s.endSession);
  const [layoutMode, setLayoutMode] = useState<'overlay' | 'split'>('overlay');

  const handleEnd = () => {
    const confirmed = window.confirm('¿Desea finalizar la atención en ventanilla?');
    if (confirmed) {
      endSession();
      onSessionEnd();
    }
  };

  return (
    <div className="relative flex min-h-screen bg-zinc-950 overflow-hidden font-sans">
      
      {/* Background / Main Camera Area */}
      <div 
        className={`absolute inset-0 z-0 transition-all duration-700 ease-in-out ${
          layoutMode === 'split' ? 'lg:w-[50%]' : 'w-full'
        }`}
      >
        <div className="w-full h-full relative">
          {cameraSlot}
          {/* Subtle vignette over the camera for better UI contrast */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgba(0,0,0,0.6)_100%)] pointer-events-none" />
        </div>
      </div>

      {/* Floating UI Area (Right side or overlapping) */}
      <div 
        className={`relative z-10 w-full h-full flex flex-col justify-end lg:justify-center p-4 lg:p-8 pointer-events-none transition-all duration-700 ease-in-out ${
          layoutMode === 'split' ? 'lg:ml-[50%] lg:w-[50%]' : 'lg:items-end'
        }`}
      >
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={`w-full max-w-md xl:max-w-lg h-[60vh] lg:h-[80vh] flex flex-col pointer-events-auto rounded-3xl overflow-hidden shadow-2xl glass-panel-heavy`}
        >
          {/* Top toolbar of the panel */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-white/5">
            <h2 className="text-white font-semibold text-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              Atención Activa
            </h2>
            <div className="flex gap-2">
               <button 
                onClick={() => setLayoutMode(prev => prev === 'overlay' ? 'split' : 'overlay')}
                title="Cambiar Vista"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
               >
                 <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                 </svg>
               </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden relative">
            {translationSlot}
          </div>
          
          <div className="p-4 border-t border-white/5 bg-zinc-950/40 backdrop-blur-md">
            <button
              aria-label="Finalizar atención"
              onClick={handleEnd}
              className="w-full h-[48px] bg-red-500/10 hover:bg-red-500 active:bg-red-600 border border-red-500/20 text-red-500 hover:text-white font-bold rounded-xl transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-red-500/30 flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              FINALIZAR SESIÓN
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
