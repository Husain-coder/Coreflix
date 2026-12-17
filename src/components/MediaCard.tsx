import React, { useState } from 'react';
import { Play, Plus, Check, Star, Info } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/media';
import { SafeImage } from './SafeImage';

interface MediaCardProps {
  item: MediaItem;
  variant?: 'poster' | 'continue';
  progress?: WatchProgress;
  inWatchlist: boolean;
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  variant = 'poster',
  progress,
  inWatchlist,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
}) => {
  const [hovered, setHovered] = useState(false);

  const percent =
    progress && progress.duration > 0
      ? Math.min(100, Math.max(4, Math.round((progress.currentTime / progress.duration) * 100)))
      : 0;

  const isPlayableFull =
    item.streamType === 'mp4' || item.streamType === 'hls' || item.streamType === 'local';

  const cardWidth = variant === 'continue' ? '260px' : '176px';
  const aspectRatio = variant === 'continue' ? '16 / 9' : '2 / 3';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flex: `0 0 ${cardWidth}`,
        width: cardWidth,
        position: 'relative',
        borderRadius: '10px',
        overflow: 'hidden',
        background: '#161620',
        border: hovered
          ? '1px solid rgba(255,255,255,0.3)'
          : '1px solid rgba(255,255,255,0.07)',
        transform: hovered ? 'translateY(-4px) scale(1.03)' : 'translateY(0) scale(1)',
        transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
        boxShadow: hovered ? '0 16px 32px rgba(0,0,0,0.65)' : '0 4px 12px rgba(0,0,0,0.3)',
        cursor: 'pointer',
      }}
      onClick={() => onOpenDetails(item)}
    >
      <div style={{ position: 'relative', width: '100%', aspectRatio }}>
        <SafeImage
          src={variant === 'continue' ? item.backdropUrl || item.posterUrl : item.posterUrl}
          alt={item.title}
          kind={item.kind}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />

        {/* Top Badges */}
        <div
          style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            right: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              fontSize: '0.64rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              padding: '3px 7px',
              borderRadius: '5px',
              background: isPlayableFull
                ? 'rgba(16, 185, 129, 0.88)'
                : item.streamType === 'youtube'
                  ? 'rgba(229, 9, 20, 0.88)'
                  : 'rgba(15, 23, 42, 0.82)',
              color: '#ffffff',
              backdropFilter: 'blur(6px)',
            }}
          >
            {item.streamType === 'hls'
              ? 'HLS HD'
              : item.streamType === 'local'
                ? 'LOCAL'
                : isPlayableFull
                  ? 'FULL FREE'
                  : item.streamType === 'youtube'
                    ? 'TRAILER'
                    : 'INFO'}
          </span>

          {item.score && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '3px 6px',
                borderRadius: '5px',
                background: 'rgba(11, 11, 15, 0.82)',
                color: '#fbbf24',
              }}
            >
              <Star size={10} fill="#fbbf24" />
              {item.score}
            </span>
          )}
        </div>

        {/* Hover Overlay Actions */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(11,11,15,0.1) 0%, rgba(11,11,15,0.88) 100%)',
            opacity: hovered ? 1 : 0,
            transition: 'opacity 0.18s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '12px',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPlay(item);
              }}
              title="Play"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: 'none',
                background: '#ffffff',
                color: '#0b0b0f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Play size={15} fill="#0b0b0f" style={{ marginLeft: '2px' }} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatchlist(item.id);
              }}
              title={inWatchlist ? 'Remove from My List' : 'Add to My List'}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.4)',
                background: inWatchlist ? '#e50914' : 'rgba(20,20,28,0.8)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {inWatchlist ? <Check size={15} /> : <Plus size={15} />}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(item);
              }}
              title="Details"
              style={{
                marginLeft: 'auto',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.35)',
                background: 'rgba(20,20,28,0.8)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Info size={15} />
            </button>
          </div>
        </div>

        {/* Continue Watching Progress Bar */}
        {variant === 'continue' && percent > 0 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '4px',
              background: 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              style={{
                width: `${percent}%`,
                height: '100%',
                background: '#e50914',
              }}
            />
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div style={{ padding: '10px 11px' }}>
        <div
          style={{
            fontSize: '0.86rem',
            fontWeight: 600,
            color: '#f5f5f7',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            marginBottom: '4px',
          }}
        >
          {item.title}
        </div>
        <div
          style={{
            fontSize: '0.74rem',
            color: '#9ca3af',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
          }}
        >
          <span>
            {item.year} • {item.kind === 'anime' ? 'Anime' : 'Movie'}
          </span>
          <span style={{ color: '#76768a' }}>
            {variant === 'continue' && percent > 0 ? `${percent}%` : item.duration}
          </span>
        </div>
      </div>
    </div>
  );
};
