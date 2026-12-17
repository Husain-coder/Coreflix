import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  variant?: 'poster' | 'continue';
  loading?: boolean;
  watchlistIds: Set<string>;
  progressMap: Record<string, WatchProgress>;
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  subtitle,
  items,
  variant = 'poster',
  loading = false,
  watchlistIds,
  progressMap,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section style={{ marginBottom: '34px', position: 'relative' }}>
      <div
        style={{
          padding: '0 clamp(16px, 4vw, 48px)',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 700 }}>{title}</h2>
          {subtitle && (
            <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{subtitle}</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => scrollBy('left')}
            aria-label={`Scroll ${title} left`}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.06)',
              color: '#f5f5f7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => scrollBy('right')}
            aria-label={`Scroll ${title} right`}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.06)',
              color: '#f5f5f7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="hide-scrollbar"
        style={{
          display: 'flex',
          gap: '14px',
          overflowX: 'auto',
          padding: '6px clamp(16px, 4vw, 48px) 12px',
          scrollBehavior: 'smooth',
        }}
      >
        {loading
          ? Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="skeleton-shimmer"
                style={{
                  flex: '0 0 176px',
                  height: '295px',
                  borderRadius: '10px',
                }}
              />
            ))
          : items.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                variant={variant}
                progress={progressMap[item.id]}
                inWatchlist={watchlistIds.has(item.id)}
                onPlay={onPlay}
                onOpenDetails={onOpenDetails}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
      </div>
    </section>
  );
};
