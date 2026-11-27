import React from 'react';

interface ArieLogoProps {
  className?: string;
  size?: number;
}

export const ArieLogo: React.FC<ArieLogoProps> = ({ className = '', size = 32 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="arie-logo-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d061" />
          <stop offset="50%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#aa8210" />
        </linearGradient>
      </defs>
      <path
        d="M 23 72 C 37 67 47 42 50 18 C 53 42 63 67 77 72"
        stroke="url(#arie-logo-gold)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M 37 52 C 47 59 50 56 63 52"
        stroke="url(#arie-logo-gold)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="50"
        y1="18"
        x2="50"
        y2="76"
        stroke="url(#arie-logo-gold)"
        strokeWidth="1.5"
        strokeDasharray="1 2.5"
      />
      <path d="M 50 37 L 55 43 L 50 49 L 45 43 Z" fill="url(#arie-logo-gold)" />
    </svg>
  );
};
