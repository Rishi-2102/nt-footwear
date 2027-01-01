import React from 'react';

export default function BrandLogo({ variant = 'light', className = '' }) {
  const isDarkBg = variant === 'dark';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="44"
        height="34"
        viewBox="0 0 64 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ntGrad-${variant}`} x1="0" y1="0" x2="64" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isDarkBg ? '#FACC15' : '#160F29'} />
            <stop offset="55%" stopColor={isDarkBg ? '#F5B818' : '#6D28D9'} />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        {/* Stylized N + T wing */}
        <path
          d="M5 38L13 8H20.5L26.5 24.5L31.5 8H49L46.5 14.5H39.5L33.5 38H26.5L20 20.5L15 38H5Z"
          fill={`url(#ntGrad-${variant})`}
        />
        {/* Dynamic sneaker swoosh / sole wing */}
        <path
          d="M36 27C43.5 27 52.5 23 59 15.5C57 25 49 34 36.5 36.5C33.5 37 31 35.5 32 32.5C32.7 30.3 34 27 36 27Z"
          fill={isDarkBg ? '#FFFFFF' : '#6D28D9'}
        />
        <path
          d="M38 38.5C47 37.5 55.5 33 61 25C58 34.5 49.5 41 37 41.5L38 38.5Z"
          fill="#FACC15"
        />
      </svg>
      <div className="leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-lg sm:text-xl block ${
            isDarkBg ? 'text-white' : 'text-[#160F29]'
          }`}
        >
          NT <span className={isDarkBg ? 'text-[#FACC15]' : 'text-[#6D28D9]'}>FOOTWEAR</span>
        </span>
      </div>
    </div>
  );
}
