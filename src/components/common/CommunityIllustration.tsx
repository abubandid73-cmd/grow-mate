import React from 'react';
import { motion } from 'framer-motion';

export const CommunityIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Background Soft Glow */}
      <div className="absolute inset-0 bg-emerald-200/40 rounded-full blur-2xl -z-10" />

      <motion.svg
        viewBox="0 0 240 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[260px] h-auto drop-shadow-md"
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <defs>
          <linearGradient id="globeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="60%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient id="personGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCFCE7" />
          </linearGradient>
          <linearGradient id="centerPersonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>

        {/* Emerald Globe in Center Background */}
        <circle cx="120" cy="70" r="46" fill="url(#globeGrad)" />
        {/* Globe Grid Latitudes/Longitudes */}
        <ellipse cx="120" cy="70" rx="46" ry="18" stroke="#BBF7D0" strokeWidth="1.5" strokeOpacity="0.6" />
        <ellipse cx="120" cy="70" rx="22" ry="46" stroke="#BBF7D0" strokeWidth="1.5" strokeOpacity="0.6" />

        {/* Silhouette / 3D stylized figures surrounding the globe */}
        {/* Left Outer Figure */}
        <g opacity="0.85">
          <circle cx="54" cy="62" r="10" fill="url(#personGrad)" />
          <path d="M40 92 C40 78 68 78 68 92 Z" fill="url(#personGrad)" />
        </g>

        {/* Left Mid Figure */}
        <g opacity="0.95">
          <circle cx="82" cy="56" r="11" fill="url(#centerPersonGrad)" />
          <path d="M68 92 C68 74 96 74 96 92 Z" fill="url(#centerPersonGrad)" />
        </g>

        {/* Center Main Figure */}
        <g>
          <circle cx="120" cy="48" r="13" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2.5" />
          <path d="M104 92 C104 68 136 68 136 92 Z" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
        </g>

        {/* Right Mid Figure */}
        <g opacity="0.95">
          <circle cx="158" cy="56" r="11" fill="url(#centerPersonGrad)" />
          <path d="M144 92 C144 74 172 74 172 92 Z" fill="url(#centerPersonGrad)" />
        </g>

        {/* Right Outer Figure */}
        <g opacity="0.85">
          <circle cx="186" cy="62" r="10" fill="url(#personGrad)" />
          <path d="M172 92 C172 78 200 78 200 92 Z" fill="url(#personGrad)" />
        </g>

        {/* Ambient base platform */}
        <ellipse cx="120" cy="98" rx="85" ry="8" fill="#166534" fillOpacity="0.12" />
      </motion.svg>
    </div>
  );
};

