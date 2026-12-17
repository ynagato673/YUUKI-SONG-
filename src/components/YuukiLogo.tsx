import React from 'react';

interface YuukiLogoProps {
  size?: number;
  className?: string;
}

export const YuukiLogo: React.FC<YuukiLogoProps> = ({ size = 34, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="YUUKI SONG Logo"
    >
      <defs>
        <linearGradient id="yuuki-prism-grad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="48%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id="yuuki-rim-grad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="yuuki-core-glow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#6366F1" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#050711" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Glass prism outer vessel */}
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="18"
        fill="url(#yuuki-core-glow)"
        stroke="url(#yuuki-rim-grad)"
        strokeWidth="1.4"
      />

      {/* Stylized refractive Y */}
      <path
        d="M17.5 15.5L32 34.5L46.5 15.5"
        stroke="url(#yuuki-prism-grad)"
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 34.5V50"
        stroke="url(#yuuki-prism-grad)"
        strokeWidth="5.4"
        strokeLinecap="round"
      />

      {/* Specular crystal light highlight along left arm */}
      <path
        d="M18.2 16.2L30.8 32.8"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Light node at prism intersection */}
      <circle cx="32" cy="34.5" r="2.8" fill="#E0F2FE" fillOpacity="0.9" />
    </svg>
  );
};
