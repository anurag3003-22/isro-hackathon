import React from 'react';

interface SatelliteSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const SatelliteSpinner: React.FC<SatelliteSpinnerProps> = ({
  size = 'md',
  label = 'Calculating Telemetry...',
}) => {
  const dimensions = {
    sm: { container: 'w-16 h-16', planet: 'w-4 h-4', orbit: 'w-12 h-12', satellite: 'w-2 h-2', translate: 'translate-x-6' },
    md: { container: 'w-28 h-28', planet: 'w-6 h-6', orbit: 'w-20 h-20', satellite: 'w-4 h-4', translate: 'translate-x-10' },
    lg: { container: 'w-40 h-40', planet: 'w-10 h-10', orbit: 'w-32 h-32', satellite: 'w-6 h-6', translate: 'translate-x-16' },
  };

  const current = dimensions[size];

  return (
    <div className="flex flex-col items-center justify-center p-6 select-none">
      <div className={`relative flex items-center justify-center ${current.container}`}>
        {/* Central Planet (Earth/India) */}
        <div className={`absolute rounded-full bg-isro-orange shadow-[0_0_15px_#FF7A1A] animate-pulse ${current.planet}`} />
        
        {/* Orbit Path Ring */}
        <div className={`absolute rounded-full border border-dashed border-cyan-tech/30 ${current.orbit}`} />

        {/* Orbiting Satellite Container */}
        <div className="absolute inset-0 flex items-center justify-center animate-spin" style={{ animationDuration: '3s' }}>
          {/* Satellite */}
          <div 
            className={`absolute rounded bg-cyan-glow border border-cyan-tech flex items-center justify-center shadow-[0_0_8px_#5EEAD4] ${current.satellite}`}
            style={{ transform: `${current.translate} rotate(45deg)` }}
          >
            {/* SVG Details inside satellite */}
            <svg viewBox="0 0 24 24" className="w-full h-full text-bg-void fill-current">
              <rect x="2" y="10" width="6" height="4" rx="1" />
              <rect x="16" y="10" width="6" height="4" rx="1" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
        </div>
      </div>
      {label && (
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-cyan-tech telemetry-text animate-pulse">
          {label}
        </p>
      )}
    </div>
  );
};
