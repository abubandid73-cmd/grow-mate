import React from 'react';
import { motion } from 'framer-motion';

interface GrowthArrowProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const GrowthArrow: React.FC<GrowthArrowProps> = ({ className = '', size = 'md' }) => {
  const sizeMap = {
    sm: { width: 70, height: 50 },
    md: { width: 110, height: 75 },
    lg: { width: 140, height: 95 },
  };

  const dim = sizeMap[size];

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <motion.svg
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: dim.width, height: dim.height }}
        initial={{ opacity: 0.8, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <defs>
          <linearGradient id="arrowRibbon" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#DCFCE7" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
          <linearGradient id="arrowHead" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <filter id="glowGreen" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Shadow / Glow track */}
        <path
          d="M10 70 Q 40 68, 60 45 T 100 20"
          stroke="#86EFAC"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.3"
          filter="url(#glowGreen)"
        />

        {/* Main curved gradient ascending ribbon */}
        <path
          d="M10 70 Q 45 66, 65 42 T 102 18"
          stroke="url(#arrowRibbon)"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* 3D Arrowhead */}
        <polygon
          points="102,6 116,18 98,28 104,18"
          fill="url(#arrowHead)"
          filter="drop-shadow(0 2px 4px rgba(22, 163, 74, 0.4))"
        />

        {/* Decorative sparkles */}
        <circle cx="55" cy="52" r="2" fill="#86EFAC" />
        <circle cx="85" cy="30" r="2.5" fill="#4ADE80" />
        <circle cx="108" cy="12" r="1.5" fill="#BBF7D0" />
      </motion.svg>
    </div>
  );
};

