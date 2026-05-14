import React from 'react';
import { motion } from 'framer-motion';

const Loader = () => {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
        <div className="absolute w-[300px] h-[300px] bg-[var(--accent-1)] rounded-full blur-[120px] opacity-[0.08] animate-pulse"></div>
      </div>
      
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="relative w-16 h-16 flex items-center justify-center">
          {/* Outer rotating ring */}
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-[rgba(255,255,255,0.05)] border-t-[var(--accent-1)] border-r-[var(--accent-2)]"
          />
          {/* Inner pulsing circle */}
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-6 h-6 rounded-full border border-[var(--accent-3)] bg-[var(--accent-1)]/10 shadow-[0_0_15px_var(--accent-1)]"
          />
        </div>
        <motion.p 
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="text-sm font-bold tracking-[0.2em] text-[var(--text-secondary)] uppercase"
        >
          Loading
        </motion.p>
      </div>
    </div>
  );
};

export default Loader;
