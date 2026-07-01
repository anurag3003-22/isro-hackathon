import React from 'react';
import { motion } from 'framer-motion';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  glow?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  icon,
  iconPosition = 'left',
  glow = false,
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-space font-medium rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-bg-void disabled:opacity-50 disabled:pointer-events-none cursor-pointer';
  
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3 text-base',
  };
  
  const variantStyles = {
    primary: 'bg-isro-orange hover:bg-isro-orange-glow text-text-primary border border-isro-orange-glow/30 focus:ring-isro-orange',
    secondary: 'bg-cyan-tech hover:bg-cyan-glow text-bg-void font-semibold focus:ring-cyan-tech',
    outline: 'bg-transparent border border-border-glow hover:border-cyan-tech hover:text-cyan-tech text-text-primary focus:ring-cyan-tech',
    ghost: 'bg-transparent hover:bg-bg-panel-raised text-text-secondary hover:text-text-primary focus:ring-border-glow',
    danger: 'bg-alert-red/20 hover:bg-alert-red/35 border border-alert-red/40 text-text-primary focus:ring-alert-red',
  };

  const glowStyles = glow 
    ? variant === 'primary' 
      ? 'shadow-[0_0_15px_rgba(255,122,26,0.35)] hover:shadow-[0_0_25px_rgba(255,122,26,0.6)]'
      : variant === 'secondary'
      ? 'shadow-[0_0_15px_rgba(45,212,191,0.35)] hover:shadow-[0_0_25px_rgba(45,212,191,0.6)]'
      : 'shadow-[0_0_15px_rgba(45,212,191,0.15)] hover:shadow-[0_0_20px_rgba(45,212,191,0.3)]'
    : '';

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${glowStyles} ${className}`}
    >
      {icon && iconPosition === 'left' && <span className="mr-2">{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className="ml-2">{icon}</span>}
    </motion.button>
  );
};
