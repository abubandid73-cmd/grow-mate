import React from 'react';
import { motion } from 'framer-motion';

interface RobotAvatarProps {
  className?: string;
}

export const RobotAvatar: React.FC<RobotAvatarProps> = ({ className = '' }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Background Soft Green Glow & Hills */}
      <div className="absolute inset-0 -top-4 bg-gradient-to-b from-emerald-100/60 via-emerald-50/40 to-transparent rounded-3xl blur-md -z-10" />

      {/* Animated Floating Robot Container */}
      <motion.div
        animate={{
          y: [-4, 6, -4],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative w-44 h-44 select-none drop-shadow-xl"
      >
        <svg
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <radialGradient id="robotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="headGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id="visorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <linearGradient id="greenAccent" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
          </defs>

          {/* Ambient Glow */}
          <circle cx="100" cy="100" r="85" fill="url(#robotGlow)" />

          {/* Antenna */}
          <rect x="97" y="18" width="6" height="18" rx="3" fill="#CBD5E1" />
          <circle cx="100" cy="16" r="7" fill="url(#greenAccent)" />
          <circle cx="100" cy="16" r="3" fill="#BBF7D0" />

          {/* Floating Left Hand */}
          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="22" y="105" width="22" height="26" rx="11" fill="url(#headGrad)" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="33" cy="118" r="4" fill="url(#greenAccent)" />
          </motion.g>

          {/* Floating Right Hand (Pointing / Waving) */}
          <motion.g
            animate={{ rotate: [0, 8, -4, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '150px', originY: '110px' }}
          >
            {/* Forearm */}
            <rect x="148" y="98" width="26" height="18" rx="9" fill="url(#headGrad)" stroke="#CBD5E1" strokeWidth="1.5" transform="rotate(-15 148 98)" />
            {/* Hand with Pointing Finger */}
            <circle cx="172" cy="94" r="9" fill="url(#headGrad)" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="174" y="86" width="12" height="6" rx="3" fill="url(#greenAccent)" transform="rotate(-25 174 86)" />
          </motion.g>

          {/* Robot Head */}
          <rect
            x="48"
            y="32"
            width="104"
            height="82"
            rx="32"
            fill="url(#headGrad)"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          {/* Head Ear Pads */}
          <rect x="42" y="58" width="8" height="28" rx="4" fill="url(#greenAccent)" />
          <rect x="150" y="58" width="8" height="28" rx="4" fill="url(#greenAccent)" />

          {/* Screen Visor */}
          <rect
            x="58"
            y="46"
            width="84"
            height="52"
            rx="18"
            fill="url(#visorGrad)"
          />

          {/* Glowing Green Eyes */}
          <motion.g
            animate={{
              scaleY: [1, 1, 0.1, 1, 1],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              times: [0, 0.85, 0.88, 0.92, 1],
            }}
            style={{ originY: '72px' }}
          >
            <rect x="74" y="62" width="14" height="20" rx="7" fill="#4ADE80" filter="drop-shadow(0 0 6px #22C55E)" />
            <rect x="112" y="62" width="14" height="20" rx="7" fill="#4ADE80" filter="drop-shadow(0 0 6px #22C55E)" />
            <circle cx="78" cy="67" r="2.5" fill="#FFFFFF" />
            <circle cx="116" cy="67" r="2.5" fill="#FFFFFF" />
          </motion.g>

          {/* Robot Neck */}
          <rect x="88" y="112" width="24" height="10" rx="3" fill="#94A3B8" />

          {/* Robot Torso / Body */}
          <path
            d="M62 122C62 122 75 120 100 120C125 120 138 122 138 122C145 122 152 128 150 144L144 175C143 182 136 186 128 186H72C64 186 57 182 56 175L50 144C48 128 55 122 62 122Z"
            fill="url(#headGrad)"
            stroke="#CBD5E1"
            strokeWidth="2"
          />

          {/* Chest Light / Badge */}
          <circle cx="100" cy="148" r="14" fill="white" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="100" cy="148" r="9" fill="url(#greenAccent)" />
          <circle cx="98" cy="145" r="3" fill="#BBF7D0" />
        </svg>
      </motion.div>
    </div>
  );
};

