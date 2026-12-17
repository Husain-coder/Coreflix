import React from 'react';
import { Play, Info, Plus, Check, Star, Tv, Film } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/media';
import { SafeImage } from './SafeImage';

interface HeroBannerProps {
  items: MediaItem[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  isInWatchlist: (id: string) => boolean;
  getProgress: (id: string) => WatchProgress | undefined;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  items,
  activeIndex,
  onSelectIndex,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
  isInWatchlist,
  getProgress,
}) => {
  const item = items[activeIndex] ?? items[0];
  if (!item) return null;

  const progress = getProgress(item.id);
  const hasResume = Boolean(progress && progress.currentTime > 10 && progress.duration > 0);
  const inList = isInWatchlist(item.id);

  return (
    <section
      style={{
        position: 'relative',
        minHeight: 'clamp(460px, 72vh, 660px)',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '110px clamp(16px, 4vw, 48px) 52px',
        overflow: 'hidden',
      }}
    >
      <SafeImage
        src={item.backdropUrl || item.posterUrl}
        alt={item.title}
        kind={item.kind}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center 25%',
          filter: 'brightness(0.62) saturate(1.1)',
          transform: 'scale(1.02)',
        }}
      />

      {/* Cinematic gradients */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(11,11,15,0.96) 0%, rgba(11,11,15,0.72) 48%, rgba(11,11,15,0.2) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(11,11,15,0.5) 0%, transparent 35%, rgba(11,11,15,1) 100%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '640px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '12px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background:
                item.kind === 'anime'
                  ? 'rgba(139, 92, 246, 0.25)'
                  : 'rgba(229, 9, 20, 0.25)',
              border:
                item.kind === 'anime'
                  ? '1px solid rgba(167, 139, 250, 0.5)'
                  : '1px solid rgba(248, 113, 113, 0.45)',
              color: '#ffffff',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              padding: '4px 10px',
              borderRadius: '999px',
              textTransform: 'uppercase',
            }}
          >
            {item.kind === 'anime' ? <Tv size={12} /> : <Film size={12} />}
            {item.kind === 'anime' ? 'Anime Spotlight' : 'Free Movie Spotlight'}
          </span>

          <span
            style={{
              fontSize: '0.74rem',
              color: '#d1d1dc',
              background: 'rgba(255,255,255,0.1)',
              padding: '4px 10px',
              borderRadius: '999px',
              fontWeight: 500,
            }}
          >
            {item.license}
          </span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.1rem, 5vw, 3.6rem)',
            fontWeight: 800,
            lineHeight: 1.06,
            margin: '0 0 12px',
            textShadow: '0 4px 24px rgba(0,0,0,0.6)',
          }}
        >
          {item.title}
        </h1>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            fontSize: '0.9rem',
            color: '#d1d1dc',
            marginBottom: '14px',
          }}
        >
          {item.score && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: '#fbbf24',
                fontWeight: 700,
              }}
            >
              <Star size={14} fill="#fbbf24" />
              {item.score}
            </span>
          )}
          <span>{item.year}</span>
          <span
            style={{
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: '4px',
              padding: '1px 6px',
              fontSize: '0.76rem',
              fontWeight: 600,
            }}
          >
            {item.rating}
          </span>
          <span>{item.duration}</span>
          <span style={{ color: '#9ca3af' }}>{item.genres.slice(0, 3).join(' • ')}</span>
        </div>

        <p
          style={{
            margin: '0 0 24px',
            fontSize: '0.98rem',
            lineHeight: 1.55,
            color: '#e5e5ef',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.synopsis}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => onPlay(item)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              borderRadius: '8px',
              border: 'none',
              background: '#ffffff',
              color: '#0b0b0f',
              fontSize: '0.98rem',
              fontWeight: 700,
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            }}
          >
            <Play size={18} fill="#0b0b0f" />
            {item.streamType === 'youtube'
              ? 'Watch Trailer'
              : hasResume
                ? 'Resume Watching'
                : 'Watch Free Now'}
          </button>

          <button
            onClick={() => onOpenDetails(item)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(109, 109, 110, 0.45)',
              backdropFilter: 'blur(8px)',
              color: '#ffffff',
              fontSize: '0.95rem',
              fontWeight: 600,
            }}
          >
            <Info size={18} />
            More Info
          </button>

          <button
            onClick={() => onToggleWatchlist(item.id)}
            title={inList ? 'Remove from My List' : 'Add to My List'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.22)',
              background: inList ? 'rgba(229, 9, 20, 0.28)' : 'rgba(20, 20, 28, 0.65)',
              color: '#ffffff',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            {inList ? <Check size={17} /> : <Plus size={17} />}
            {inList ? 'In My List' : 'My List'}
          </button>
        </div>

        {items.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '24px' }}>
            {items.map((spotlight, idx) => (
              <button
                key={spotlight.id}
                onClick={() => onSelectIndex(idx)}
                aria-label={`Spotlight ${spotlight.title}`}
                style={{
                  width: idx === activeIndex ? '26px' : '9px',
                  height: '6px',
                  borderRadius: '999px',
                  border: 'none',
                  background: idx === activeIndex ? '#e50914' : 'rgba(255,255,255,0.35)',
                  transition: 'all 0.25s ease',
                  padding: 0,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
