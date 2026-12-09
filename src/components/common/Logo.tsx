import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  tone?: 'dark' | 'light';
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  tone = 'dark',
}) => {
  const iconDimensions = {
    sm: 'w-6 h-6 rounded-md',
    md: 'w-8 h-8 rounded-[8px]',
    lg: 'w-10 h-10 rounded-[10px]',
  }[size];

  const textSizes = {
    sm: 'text-base font-semibold tracking-tight',
    md: 'text-lg font-semibold tracking-tight',
    lg: 'text-2xl font-semibold tracking-tight',
  }[size];

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 group select-none ${className}`}
      aria-label="AIvalytics home"
    >
      <div
        className={`${iconDimensions} flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.03] overflow-hidden shrink-0 ${
          tone === 'light'
            ? 'frosted-glass-dark p-1'
            : ''
        }`}
      >
        <img
          src={tone === 'light' ? '/logo-mark.png?v=3' : '/icon.png?v=3'}
          alt="AIvalytics logo"
          width={40}
          height={40}
          className="w-full h-full object-contain"
        />
      </div>
      {showText && (
        <span
          className={`${textSizes} font-sans tracking-[-0.02em] ${
            tone === 'light' ? 'text-brand-dark-ink' : 'text-ink'
          }`}
        >
          AIvalytics
        </span>
      )}
    </Link>
  );
};
