import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverEffect?: boolean;
  delay?: number;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  onClick,
  hoverEffect = true,
  delay = 0,
}) => {
  const Component = onClick ? motion.button : motion.div;

  return (
    <Component
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4, ease: 'easeOut', delay }}
      whileHover={hoverEffect && onClick ? { scale: 1.02 } : undefined}
      whileTap={hoverEffect && onClick ? { scale: 0.98 } : undefined}
      onClick={onClick}
      className={`glass-panel p-6 text-left relative overflow-hidden focus:outline-none focus:ring-2 focus:ring-cyan-tech/50 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Subtle grid pattern background for cards */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-tech/5 via-transparent to-transparent pointer-events-none opacity-50" />
      <div className="relative z-10">{children}</div>
    </Component>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  change?: string | number;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  subtext?: string;
  className?: string;
  delay?: number;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  unit = '',
  change,
  changeType = 'neutral',
  icon,
  subtext,
  className = '',
  delay = 0,
}) => {
  return (
    <Card hoverEffect className={`flex flex-col justify-between min-h-[140px] ${className}`} delay={delay}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-text-secondary font-space font-medium mb-1">
            {title}
          </p>
          <div className="flex items-baseline">
            <span className="text-3xl font-bold text-text-primary telemetry-text tracking-tight">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-medium text-text-secondary ml-1 font-space">
                {unit}
              </span>
            )}
          </div>
        </div>
        {icon && (
          <div className="p-2.5 rounded-lg bg-bg-panel-raised border border-border-glow text-cyan-tech">
            {icon}
          </div>
        )}
      </div>
      
      {(change !== undefined || subtext) && (
        <div className="mt-4 pt-3 border-t border-border-glow/50 flex items-center justify-between text-xs">
          {change !== undefined && (
            <span
              className={`font-semibold telemetry-text ${
                changeType === 'positive'
                  ? 'text-success-green'
                  : changeType === 'negative'
                  ? 'text-alert-red'
                  : 'text-text-secondary'
              }`}
            >
              {changeType === 'positive' ? '↓' : changeType === 'negative' ? '↑' : ''} {change}
            </span>
          )}
          {subtext && <span className="text-text-muted italic ml-auto">{subtext}</span>}
        </div>
      )}
    </Card>
  );
};
