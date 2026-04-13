// M.A.T.I Frontend — SystemStatusBar component
import { motion } from 'framer-motion';

export type CameraStatus = 'active' | 'no-permission' | 'disconnected';
export type WsStatus = 'connected' | 'reconnecting' | 'disconnected';
export type HandStatus = 'detected' | 'no-signal';

export interface SystemStatusBarProps {
  cameraStatus: CameraStatus;
  wsStatus: WsStatus;
  handStatus: HandStatus;
}

// ── Mapping functions ──────────────────────────────────

export function getCameraStatusText(status: CameraStatus): string {
  const map: Record<CameraStatus, string> = {
    active: 'Cámara Activa',
    'no-permission': 'Sin permiso',
    disconnected: 'Cámara Desconectada',
  };
  return map[status];
}

export function getWsStatusText(status: WsStatus): string {
  const map: Record<WsStatus, string> = {
    connected: 'Conexión Estable',
    reconnecting: 'Reconectando...',
    disconnected: 'Sin conexión',
  };
  return map[status];
}

export function getHandStatusText(status: HandStatus): string {
  const map: Record<HandStatus, string> = {
    detected: 'Manos Detectadas',
    'no-signal': 'Buscando Manos...',
  };
  return map[status];
}

export function isErrorStatus(status: string): boolean {
  return (
    status === 'no-permission' ||
    status === 'disconnected' ||
    status === 'reconnecting' ||
    status === 'no-signal'
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

interface IndicatorProps {
  label: string;
  value: string;
  error: boolean;
  pulse?: boolean;
}

function StatusIndicator({ value, error, pulse }: IndicatorProps) {
  const colorClass = error ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-green-500/10 text-green-400 border-green-500/20';
  const dotColor = error ? 'bg-red-500' : 'bg-green-400';

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/5 bg-zinc-900/60 backdrop-blur-md shadow-lg ${colorClass}`}>
      <span className="relative flex h-2 w-2">
        {pulse && <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}></span>}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`}></span>
      </span>
      <span className="text-[11px] font-semibold tracking-wide uppercase">{value}</span>
    </div>
  );
}

export function SystemStatusBar({ cameraStatus, wsStatus, handStatus }: SystemStatusBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute bottom-6 left-6 z-50 flex flex-col sm:flex-row flex-wrap gap-2 pointer-events-none"
    >
      <StatusIndicator
        label="Cámara"
        value={getCameraStatusText(cameraStatus)}
        error={isErrorStatus(cameraStatus)}
        pulse={cameraStatus === 'active'}
      />
      <StatusIndicator
        label="Conexión"
        value={getWsStatusText(wsStatus)}
        error={isErrorStatus(wsStatus)}
        pulse={wsStatus === 'reconnecting'}
      />
      <StatusIndicator
        label="Manos"
        value={getHandStatusText(handStatus)}
        error={isErrorStatus(handStatus)}
        pulse={handStatus === 'detected'}
      />
    </motion.div>
  );
}
