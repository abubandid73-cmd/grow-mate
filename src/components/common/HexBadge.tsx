import React from 'react';
import { motion } from 'framer-motion';

interface HexBadgeProps {
  level?: number;
  className?: string;
  size?: number;
}

export const HexBadge: React.FC<HexBadgeProps> = ({ level = 12, className = '', size = 96 }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Outer ambient glow */}
      <div
        className="absolute rounded-full bg-emerald-400/25 blur-xl -z-10"
        style={{ width: size * 1.3, height: size * 1.3 }}
      />

      <motion.div
        whileHover={{ scale: 1.05, rotate: 2 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        style={{ width: size, height: size }}
        className="relative cursor-pointer select-none drop-shadow-lg"
      >
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id="hexOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="50%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
            <linearGradient id="hexInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#16A34A" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="bevelTop" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Hexagon Outer Body */}
          <polygon
            points="50,6 90,26 90,74 50,94 10,74 10,26"
            fill="url(#hexOuterGrad)"
            stroke="#BBF7D0"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Hexagon Inner Chamfer */}
          <polygon
            points="50,14 82,30 82,70 50,86 18,70 18,30"
            fill="#15803D"
            fillOpacity="0.4"
            stroke="url(#hexInnerGrad)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          {/* Top highlight facet */}
          <polygon
            points="50,14 82,30 50,50 18,30"
            fill="url(#bevelTop)"
          />

          {/* Star Emblem */}
          <path
            d="M50 28L54.6 40.5L68 41.5L57.5 50.2L60.8 63.5L50 56.5L39.2 63.5L42.5 50.2L32 41.5L45.4 40.5L50 28Z"
            fill="#FFFFFF"
            filter="drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))"
          />
        </svg>
      </motion.div>
    </div>
  );
};

