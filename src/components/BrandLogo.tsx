import React, { useId } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  showWordmark = true,
}) => {
  const uid = useId();
  const bgId = `cf-bg-${uid}`;
  const arcId = `cf-arc-${uid}`;
  const iconPx = size === 'lg' ? 42 : 30;
  const fontSize = size === 'lg' ? '2.45rem' : '1.78rem';
  const gap = size === 'lg' ? '12px' : '9px';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap,
        userSelect: 'none',
      }}
    >
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{
          flexShrink: 0,
          filter: 'drop-shadow(0 4px 12px rgba(229, 9, 20, 0.28))',
        }}
      >
        <defs>
          <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#191926" />
            <stop offset="100%" stopColor="#09090e" />
          </linearGradient>
          <linearGradient id={arcId} x1="14" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff2836" />
            <stop offset="100%" stopColor="#c40611" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill={`url(#${bgId})`}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.25"
        />
        <path
          d="M 46.12 19.29 A 19 19 0 1 0 46.12 44.71 L 40.55 39.70 A 11.5 11.5 0 1 1 40.55 24.30 Z"
          fill={`url(#${arcId})`}
        />
        <rect
          x="27.375"
          y="27.375"
          width="9.25"
          height="9.25"
          rx="0.8"
          transform="rotate(45 32 32)"
          fill="#f8f8fc"
        />
      </svg>

      {showWordmark && (
        <span
          className="font-display"
          style={{
            fontSize,
            lineHeight: 1,
            letterSpacing: '0.07em',
            display: 'inline-flex',
            alignItems: 'baseline',
          }}
        >
          <span style={{ color: '#f5f5f7' }}>CORE</span>
          <span style={{ color: '#e50914' }}>FLIX</span>
        </span>
      )}
    </span>
  );
};
