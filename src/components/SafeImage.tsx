import React, { useEffect, useState } from 'react';
import { Film, Tv } from 'lucide-react';
import { MediaKind } from '../types/media';

interface SafeImageProps {
  src?: string;
  alt: string;
  kind?: MediaKind;
  className?: string;
  style?: React.CSSProperties;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  kind = 'movie',
  className = '',
  style,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={className}
        style={{
          ...style,
          background:
            kind === 'anime'
              ? 'linear-gradient(145deg, #1f1438 0%, #311042 45%, #111827 100%)'
              : 'linear-gradient(145deg, #2a0a0e 0%, #191926 55%, #0c0c12 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          textAlign: 'center',
          gap: '10px',
        }}
      >
        {kind === 'anime' ? (
          <Tv size={28} color="#c4b5fd" strokeWidth={1.75} />
        ) : (
          <Film size={28} color="#fca5a5" strokeWidth={1.75} />
        )}
        <span
          style={{
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#f5f5f7',
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
};
