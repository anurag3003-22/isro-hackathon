import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { SatelliteSpinner } from '../components/ui/SatelliteSpinner';
import { motion, AnimatePresence } from 'framer-motion';

export const DashboardLayout: React.FC = () => {
  const { loading } = useApp();

  return (
    <div className="relative min-h-screen bg-bg-void overflow-x-hidden flex flex-col pt-16 lg:pt-16">
      {/* Background Starfield */}
      <div className="starfield-container z-0 opacity-40">
        <div className="stars-small animate-starfield-slow" />
      </div>

      {/* Global Navigation Header */}
      <Navbar />

      {/* Main Content Area */}
      <div className="relative z-10 flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-grow flex items-center justify-center min-h-[60vh]"
            >
              <SatelliteSpinner size="md" />
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="flex-grow flex flex-col"
            >
              <Outlet />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Muted Telemetry Footer */}
      <footer className="w-full border-t border-border-glow/10 py-6 text-center text-[10px] text-text-muted font-space tracking-widest relative z-10 bg-bg-void/40">
        HEATLENS AI CONSOLE // LATENCY: 42MS // SYSTEM HEALTH: 100% // SOURCE: SENTINEL-5P & INSAT-3DR
      </footer>
    </div>
  );
};
