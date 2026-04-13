import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { login } from '../modules/auth/db';
import { useAuthStore } from '../stores/authStore';

/* ── Input ─────────────────────────────────────────────────────────── */
function InputField({
  id, label, type, value, onChange, placeholder, icon, disabled
}: {
  id: string; label: string; type: string;
  value: string; onChange: (v: string) => void;
  placeholder: string; icon: React.ReactNode;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label
        htmlFor={id}
        className="text-xs font-medium tracking-wide transition-colors duration-200"
        style={{ color: focused ? '#60A5FA' : '#9CA3AF' }}
      >
        {label}
      </label>
      <div
        className={`relative flex items-center rounded-xl overflow-hidden glass-panel transition-all duration-300 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        style={{
          border: `1px solid ${focused ? 'rgba(59, 130, 246, 0.4)' : 'rgba(255, 255, 255, 0.08)'}`,
          boxShadow: focused ? '0 0 0 4px rgba(59, 130, 246, 0.1)' : 'none',
        }}
      >
        <span className="absolute left-4 transition-colors duration-300 flex items-center justify-center"
          style={{ color: focused ? '#60A5FA' : '#6B7280' }}>
          {icon}
        </span>
        <input
          id={id} type={type} value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={type === 'password' ? 'current-password' : 'username'}
          className="w-full min-h-[52px] pl-11 pr-4 bg-transparent text-sm font-medium text-white placeholder-zinc-500 focus:outline-none"
        />
        {/* Glow effect on focus */}
        {focused && (
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.05), transparent)'
          }} />
        )}
      </div>
    </div>
  );
}

/* ── Main ──────────────────────────────────────────────────────────── */
export function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState<string | null>(null);
  const [shake, setShake]       = useState(false);
  const [success, setSuccess]   = useState(false);
  const loginStore = useAuthStore((s) => s.login);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (success) return;
    setError(null);
    const result = login(username, password);
    if (result.success && result.username) {
      setSuccess(true);
      setTimeout(() => loginStore(result.username!), 1200);
    } else {
      setError(result.error ?? 'Credenciales incorrectas.');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-zinc-950 overflow-hidden relative">

      {/* ── Background Effects ── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Grid pattern */}
        <div className="absolute inset-0"
          style={{
            backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)'
          }}
        />
        
        {/* Dynamic Orbs */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
            rotate: [0, 90, 0]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 -right-1/4 w-[600px] h-[600px] rounded-full blur-[100px]"
          style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%)' }}
        />
        
        <motion.div
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.2, 0.4, 0.2],
            x: [0, 100, 0],
            y: [0, -50, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-1/4 -left-1/4 w-[800px] h-[800px] rounded-full blur-[120px]"
          style={{ background: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 70%)' }}
        />
      </div>

      {/* ── Foreground Content ── */}
      <div className="relative z-10 w-full max-w-5xl flex flex-col lg:flex-row gap-0 lg:gap-8 px-6 lg:px-12 items-center justify-between">
        
        {/* Left Side: Branding & Info */}
        <motion.div 
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="hidden lg:flex flex-col flex-1 gap-8 text-white pr-10"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.4)]">
              <span className="text-2xl font-black tracking-tighter">M</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">M.A.T.I</h1>
              <p className="text-blue-300 font-medium text-sm tracking-widest uppercase">Traducción Inclusiva</p>
            </div>
          </div>
          
          <div className="mt-8">
            <h2 className="text-5xl font-bold leading-[1.1] tracking-tight mb-6">
              Ventanilla <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                Accesible Inteligente.
              </span>
            </h2>
            <p className="text-zinc-400 text-lg leading-relaxed max-w-md">
              Sistema de traducción de Lengua de Señas Colombiana impulsado por IA, diseñado para experiencias sin barreras.
            </p>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-3 mt-4">
            {['LSC', 'MediaPipe AI', 'Baja Latencia', 'Neural TTS'].map((badge) => (
              <span key={badge} className="px-3 py-1.5 rounded-full text-xs font-medium glass-panel text-zinc-300 border border-white/10">
                {badge}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Right Side: Login Form */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          <div className="glass-panel-heavy rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
            {/* Inner glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent blur-sm" />
            
            {/* Mobile Branding */}
            <div className="flex lg:hidden items-center gap-3 mb-8 justify-center">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                <span className="text-xl font-black">M</span>
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">M.A.T.I</h1>
            </div>

            <div className="mb-8 text-center lg:text-left">
              <h3 className="text-2xl font-semibold text-white">Bienvenido de nuevo</h3>
              <p className="text-zinc-400 text-sm mt-2">Ingresa tus credenciales operativas</p>
            </div>

            <motion.form 
              onSubmit={handleSubmit}
              className="flex flex-col gap-5"
              animate={shake ? { x: [-10, 10, -10, 10, -5, 5, 0] } : {}}
              transition={{ duration: 0.4 }}
            >
              <InputField
                id="username" label="USUARIO" type="text"
                value={username} onChange={setUsername}
                disabled={success}
                placeholder="Identificador del asesor"
                icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>}
              />
              
              <InputField
                id="password" label="CONTRASEÑA" type="password"
                value={password} onChange={setPassword}
                disabled={success}
                placeholder="••••••••"
                icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>}
              />

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -10 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -10 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium">
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M12 8v4m0 4h.01"/></svg>
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={success}
                whileHover={!success ? { scale: 1.02 } : {}}
                whileTap={!success ? { scale: 0.98 } : {}}
                className={`relative w-full h-[52px] rounded-xl font-bold text-sm tracking-wide text-white overflow-hidden mt-2 transition-all duration-300 ${
                  success ? 'bg-emerald-500' : 'bg-blue-600 hover:bg-blue-500'
                }`}
                style={{
                  boxShadow: success ? '0 0 30px rgba(16, 185, 129, 0.4)' : '0 10px 25px -5px rgba(37, 99, 235, 0.4)'
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    {success ? (
                      <motion.div 
                        key="success"
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-2"
                      >
                        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                        ACCESO CONCEDIDO
                      </motion.div>
                    ) : (
                      <motion.span key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        INICIAR SESIÓN
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </motion.button>
            </motion.form>

            <div className="mt-8 pt-6 border-t border-white/10">
              <button
                type="button"
                disabled={success}
                onClick={() => { setUsername('admin'); setPassword('admin123'); }}
                className="w-full flex flex-col items-center justify-center p-3 rounded-xl border border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group"
              >
                <span className="text-xs font-semibold text-zinc-400 group-hover:text-blue-400 mb-1 transition-colors">Modo Administrador (Demo)</span>
                <span className="text-[10px] text-zinc-600">Click para autocompletar</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

    </div>
  );
}
