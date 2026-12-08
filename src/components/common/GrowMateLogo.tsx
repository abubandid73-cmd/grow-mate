import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const GrowMateLogo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = false,
  className = '',
}) => {
  const sizeMap = {
    sm: { icon: 30, text: 'text-[15px] font-extrabold', radius: 'rounded-xl' },
    md: { icon: 36, text: 'text-[18px] font-extrabold', radius: 'rounded-2xl' },
    lg: { icon: 52, text: 'text-[24px] font-extrabold', radius: 'rounded-[18px]' },
    xl: { icon: 96, text: 'text-[30px] font-extrabold', radius: 'rounded-[28px]' },
  };

  const dim = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo.png"
        alt="Grow Mate Logo"
        style={{ width: dim.icon, height: dim.icon }}
        className={`${dim.radius} object-cover shadow-md select-none shrink-0 ring-1 ring-black/10`}
      />

      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`tracking-tight text-slate-900 ${dim.text}`}>
            Grow <span className="text-[#14C4B5]">Mate</span>
          </span>
          {showTagline && (
            <span className="text-[10px] font-medium text-slate-500 mt-0.5">
              Find your people. Grow together.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
