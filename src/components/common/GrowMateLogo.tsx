import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const GrowMateLogo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { icon: 28, text: 'text-base font-bold' },
    md: { icon: 34, text: 'text-lg font-bold' },
    lg: { icon: 44, text: 'text-2xl font-extrabold' },
  };

  const dim = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className="relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-green-500 to-emerald-600 shadow-md shadow-emerald-500/20 text-white select-none overflow-hidden"
        style={{ width: dim.icon, height: dim.icon }}
      >
        {/* Glow ambient highlight */}
        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {/* Custom Stylized 'G' with Leaf Stem */}
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5/6 h-5/6 drop-shadow-sm"
        >
          <path
            d="M24 16C24 20.4183 20.4183 24 16 24C11.5817 24 8 20.4183 8 16C8 11.5817 11.5817 8 16 8C19.0435 8 21.6857 9.69755 23.0134 12.2"
            stroke="white"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M16 16H24"
            stroke="white"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="21" cy="9.5" r="2" fill="#BBF7D0" />
        </svg>
      </div>

      {showText && (
        <span className={`tracking-tight text-slate-900 ${dim.text}`}>
          Grow <span className="text-emerald-600">Mate</span>
        </span>
      )}
    </div>
  );
};
