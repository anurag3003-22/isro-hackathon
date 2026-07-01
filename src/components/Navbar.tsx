import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { CityType } from '../context/AppContext';
import { Satellite, ShieldAlert, BarChart3, Binary, Sliders, FileSpreadsheet, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentCity, setCurrentCity } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Check scroll position to apply opacity
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isDashboardRoute = location.pathname.startsWith('/dashboard');

  // Handle city change and update URL if currently in dashboard
  const handleCityChange = (city: CityType) => {
    setCurrentCity(city);
    setDropdownOpen(false);
    
    if (isDashboardRoute) {
      // Retain the current tab if in sub-dashboard
      const pathParts = location.pathname.split('/');
      const tab = pathParts[3] || ''; // 'drivers', 'model', 'simulate', 'summary' or empty for map
      navigate(`/dashboard/${city}/${tab}`);
    } else {
      navigate(`/dashboard/${city}`);
    }
  };

  const cityDisplayNames = {
    indore: 'Indore (MP)',
    ahmedabad: 'Ahmedabad (GJ)',
  };

  const navLinks = [
    { to: `/dashboard/${currentCity}`, label: 'Hotspot Map', icon: <ShieldAlert size={16} />, exact: true },
    { to: `/dashboard/${currentCity}/drivers`, label: 'Drivers', icon: <BarChart3 size={16} /> },
    { to: `/dashboard/${currentCity}/model`, label: 'Model Validation', icon: <Binary size={16} /> },
    { to: `/dashboard/${currentCity}/simulate`, label: 'Simulator', icon: <Sliders size={16} /> },
    { to: `/dashboard/${currentCity}/summary`, label: 'City Summary', icon: <FileSpreadsheet size={16} /> },
  ];

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 border-b ${
        isScrolled
          ? 'bg-bg-panel/90 backdrop-blur-md border-border-glow/60 shadow-lg shadow-bg-void/40'
          : 'bg-transparent border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
          <div className="p-2 rounded-lg bg-isro-orange/10 border border-isro-orange/30 text-isro-orange animate-pulse-glow">
            <Satellite className="w-5 h-5 animate-satellite-spin" style={{ animationDuration: '8s' }} />
          </div>
          <span className="font-space font-bold text-lg tracking-wider text-text-primary bg-gradient-to-r from-text-primary via-isro-orange-glow to-cyan-glow bg-clip-text text-transparent">
            HEATLENS AI
          </span>
        </Link>

        {/* Global Controls & Sub Navigation */}
        <div className="flex items-center gap-6">
          {isDashboardRoute && (
            <nav className="hidden lg:flex items-center gap-1.5 bg-bg-void/45 border border-border-glow/40 p-1 rounded-xl">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.exact}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 text-xs font-space font-medium tracking-wide uppercase rounded-lg transition-all ${
                      isActive
                        ? 'bg-bg-panel-raised border border-cyan-tech/40 text-cyan-tech shadow-[0_0_12px_rgba(45,212,191,0.25)]'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-panel/50'
                    }`
                  }
                >
                  {link.icon}
                  {link.label}
                </NavLink>
              ))}
            </nav>
          )}

          {/* City Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center justify-between gap-2.5 px-4 py-2 bg-bg-panel border border-border-glow hover:border-cyan-tech text-text-primary text-xs uppercase tracking-wider font-space font-semibold rounded-xl transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-tech/30"
            >
              <span>{cityDisplayNames[currentCity]}</span>
              <ChevronDown size={14} className={`transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-48 bg-bg-panel-raised border border-border-glow/80 rounded-xl shadow-xl overflow-hidden z-20"
                  >
                    <div className="py-1">
                      {(Object.keys(cityDisplayNames) as CityType[]).map((city) => (
                        <button
                          key={city}
                          onClick={() => handleCityChange(city)}
                          className={`w-full text-left px-4 py-3 text-xs uppercase tracking-wider font-space font-medium transition-colors ${
                            currentCity === city
                              ? 'bg-cyan-tech/10 text-cyan-tech'
                              : 'text-text-secondary hover:bg-bg-panel hover:text-text-primary'
                          }`}
                        >
                          {cityDisplayNames[city]}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* Mobile Sub Navigation bar (scrollable horizontal bar on small screens) */}
      {isDashboardRoute && (
        <div className="lg:hidden w-full border-t border-border-glow/40 bg-bg-void/80 backdrop-blur overflow-x-auto flex no-scrollbar py-2 px-4 gap-2">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.exact}
              className={({ isActive }) =>
                `whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-space font-medium tracking-wide uppercase rounded-md transition-all ${
                  isActive
                    ? 'bg-bg-panel-raised border border-cyan-tech/40 text-cyan-tech'
                    : 'text-text-secondary hover:text-text-primary'
                }`
              }
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  );
};
