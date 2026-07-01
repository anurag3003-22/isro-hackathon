import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card } from '../components/ui/Card';
import { Satellite, ShieldAlert, Sliders, Globe, ArrowRight, Sun, Layers } from 'lucide-react';
import { motion } from 'framer-motion';

// High performance requestAnimationFrame counter
const Counter: React.FC<{ target: number; suffix?: string; decimals?: number; duration?: number }> = ({
  target,
  suffix = '',
  decimals = 0,
  duration = 1.8,
}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start: number | null = null;
    const step = (timestamp: number) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / (duration * 1000), 1);
      setCount(progress * target);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    const animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, [target, duration]);

  return <span className="telemetry-text">{count.toFixed(decimals)}{suffix}</span>;
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentCity } = useApp();

  const handleSelectCity = (city: 'indore' | 'ahmedabad') => {
    setCurrentCity(city);
    navigate(`/dashboard/${city}`);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as any } },
  };

  return (
    <div className="relative min-h-screen pt-16 flex flex-col items-center justify-between z-10 overflow-hidden">
      {/* Animated Starfield Backdrop */}
      <div className="starfield-container">
        <div className="stars-small animate-starfield-slow" />
      </div>

      {/* Hero Radial Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-[radial-gradient(circle_at_center,_rgba(45,212,191,0.08)_0%,_rgba(5,7,13,0)_70%)] pointer-events-none" />

      {/* SVG Orbital Motif */}
      <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] border border-dashed border-cyan-tech/10 rounded-full animate-orbit-spin pointer-events-none" style={{ animationDuration: '100s' }} />
      <div className="absolute top-[35%] left-[-15%] w-[600px] h-[600px] border border-dashed border-isro-orange/5 rounded-full animate-orbit-spin pointer-events-none" style={{ animationDuration: '150s', animationDirection: 'reverse' }} />

      {/* Hero Content */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col justify-center items-center text-center">
        {/* Sat Agency Mission Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-bg-panel border border-isro-orange/30 text-isro-orange text-xs font-space font-semibold uppercase tracking-wider rounded-full mb-6 shadow-[0_0_15px_rgba(255,122,26,0.15)]"
        >
          <Satellite size={14} className="animate-pulse" />
          <span>ISRO Geospatial Hackathon 2026</span>
        </motion.div>

        {/* Headline */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="max-w-4xl"
        >
          <motion.h1 
            variants={itemVariants} 
            className="text-4xl sm:text-6xl font-space font-extrabold tracking-tight text-text-primary leading-tight uppercase"
          >
            Mapping Heat.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-isro-orange to-isro-orange-glow">
              Engineering Cool
            </span>{' '}
            Cities.
          </motion.h1>
          
          <motion.p 
            variants={itemVariants}
            className="mt-6 text-base sm:text-lg text-text-secondary max-w-2xl mx-auto font-light leading-relaxed"
          >
            A space-agency-grade geospatial AI/ML platform mapping land surface temperature hotspots and modeling precision cooling interventions.
          </motion.p>
        </motion.div>

        {/* Dynamic Telemetry Stats Counters */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' as any }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 max-w-4xl w-full my-12"
        >
          <div className="glass-panel p-6 flex flex-col items-center justify-center border-border-glow/50">
            <span className="text-3xl sm:text-4xl font-bold text-cyan-tech telemetry-text">
              <Counter target={2} />
            </span>
            <span className="text-xs uppercase tracking-wider text-text-muted mt-2 font-space">
              Major Cities Mapped
            </span>
          </div>
          
          <div className="glass-panel p-6 flex flex-col items-center justify-center border-border-glow/50">
            <span className="text-3xl sm:text-4xl font-bold text-isro-orange-glow telemetry-text">
              <Counter target={392} />
            </span>
            <span className="text-xs uppercase tracking-wider text-text-muted mt-2 font-space">
              Grid Telemetry Cells
            </span>
          </div>

          <div className="glass-panel p-6 flex flex-col items-center justify-center border-border-glow/50">
            <span className="text-3xl sm:text-4xl font-bold text-success-green telemetry-text">
              <Counter target={18.4} suffix="%" decimals={1} />
            </span>
            <span className="text-xs uppercase tracking-wider text-text-muted mt-2 font-space">
              Avg Heat Reduction Potential
            </span>
          </div>
        </motion.div>

        {/* City Selector Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6, ease: 'easeOut' as any }}
          className="w-full max-w-4xl"
        >
          <h2 className="text-xs uppercase tracking-widest text-cyan-tech font-space font-semibold mb-6 flex items-center justify-center gap-2">
            <Globe size={14} className="animate-spin" style={{ animationDuration: '10s' }} />
            Select Target Telemetry Zone
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Indore Card */}
            <Card 
              onClick={() => handleSelectCity('indore')}
              className="group relative border border-border-glow/70 bg-bg-panel hover:border-isro-orange/50 p-8 h-80 flex flex-col justify-between"
            >
              {/* Subtle map backdrop representation */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,122,26,0.06)_0%,_transparent_60%)] group-hover:bg-[radial-gradient(circle_at_center,_rgba(255,122,26,0.12)_0%,_transparent_60%)] transition-all pointer-events-none" />
              
              <div className="relative z-10 flex justify-between items-start">
                <div>
                  <span className="text-xs uppercase tracking-wider telemetry-text text-isro-orange">Zone-01 // MP</span>
                  <h3 className="text-2xl font-space font-bold text-text-primary group-hover:text-isro-orange-glow transition-colors mt-1">INDORE</h3>
                </div>
                <Sun className="text-text-muted group-hover:text-isro-orange transition-colors" size={24} />
              </div>

              <div className="relative z-10 text-sm text-text-secondary leading-relaxed text-left">
                Analyze central urban clusters. High density grid showing intense dry core warming dynamics around Rajwada and Vijay Nagar.
              </div>

              <div className="relative z-10 flex items-center justify-between pt-4 border-t border-border-glow/40">
                <span className="text-xs text-text-muted uppercase tracking-wider telemetry-text">196 telemetry nodes</span>
                <span className="text-xs text-isro-orange font-bold uppercase tracking-wider flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Launch Console <ArrowRight size={14} />
                </span>
              </div>
            </Card>

            {/* Ahmedabad Card */}
            <Card 
              onClick={() => handleSelectCity('ahmedabad')}
              className="group relative border border-border-glow/70 bg-bg-panel hover:border-cyan-tech/50 p-8 h-80 flex flex-col justify-between"
            >
              {/* Subtle map backdrop representation */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(45,212,191,0.06)_0%,_transparent_60%)] group-hover:bg-[radial-gradient(circle_at_center,_rgba(45,212,191,0.12)_0%,_transparent_60%)] transition-all pointer-events-none" />

              <div className="relative z-10 flex justify-between items-start">
                <div>
                  <span className="text-xs uppercase tracking-wider telemetry-text text-cyan-tech">Zone-02 // GJ</span>
                  <h3 className="text-2xl font-space font-bold text-text-primary group-hover:text-cyan-glow transition-colors mt-1">AHMEDABAD</h3>
                </div>
                <Sun className="text-text-muted group-hover:text-cyan-tech transition-colors" size={24} />
              </div>

              <div className="relative z-10 text-sm text-text-secondary leading-relaxed text-left">
                Analyze Sabarmati riparian interface. Model thermal mitigation near Kankaria Lake, Vastrapur, and core industrial zones.
              </div>

              <div className="relative z-10 flex items-center justify-between pt-4 border-t border-border-glow/40">
                <span className="text-xs text-text-muted uppercase tracking-wider telemetry-text">196 telemetry nodes</span>
                <span className="text-xs text-cyan-tech font-bold uppercase tracking-wider flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Launch Console <ArrowRight size={14} />
                </span>
              </div>
            </Card>
          </div>
        </motion.div>

        {/* How It Works Section */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-100px' }}
          variants={containerVariants}
          className="w-full max-w-5xl my-24 border-t border-border-glow/40 pt-16"
        >
          <motion.h2 
            variants={itemVariants}
            className="text-2xl sm:text-3xl font-space font-bold text-text-primary uppercase tracking-wide mb-12"
          >
            Mission Protocol & Workflow
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div variants={itemVariants} className="flex flex-col items-center p-6 text-center">
              <div className="p-4 rounded-full bg-bg-panel border border-cyan-tech/20 text-cyan-tech mb-4 shadow-[0_0_15px_rgba(45,212,191,0.1)]">
                <ShieldAlert size={24} />
              </div>
              <h3 className="text-lg font-space font-semibold text-text-primary uppercase mb-2">1. Identify Hotspots</h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Ingest satellite-derived LST grids to isolate critical heat zones exceeding 40°C threshold values.
              </p>
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-col items-center p-6 text-center">
              <div className="p-4 rounded-full bg-bg-panel border border-isro-orange/20 text-isro-orange mb-4 shadow-[0_0_15px_rgba(255,122,26,0.1)]">
                <Layers size={24} />
              </div>
              <h3 className="text-lg font-space font-semibold text-text-primary uppercase mb-2">2. Analyze Drivers</h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Evaluate correlations between NDVI, impervious percent, and proximity metrics using our physics-informed validation.
              </p>
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-col items-center p-6 text-center">
              <div className="p-4 rounded-full bg-bg-panel border border-success-green/20 text-success-green mb-4 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
                <Sliders size={24} />
              </div>
              <h3 className="text-lg font-space font-semibold text-text-primary uppercase mb-2">3. Optimize Cooling</h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Run simulator equations and greedy allocation budgets to rank site-specific mitigation strategies.
              </p>
            </motion.div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border-glow/30 py-8 text-center text-xs text-text-muted font-space tracking-widest relative z-10 bg-bg-void/50">
        © 2026 HEATLENS AI // ISRO GEOSPATIAL LABS. ALL DATA RETRIEVED VIA SIMULATED TELEMETRY.
      </footer>
    </div>
  );
};
