import React, { useEffect, useState } from 'react';
import { X, Play, Plus, Check, Star, Link2, Trash2 } from 'lucide-react';
import { Episode, MediaItem } from '../types/media';
import { SafeImage } from './SafeImage';
import { AttachedStream } from '../services/storage';

interface DetailModalProps {
  item: MediaItem;
  inWatchlist: boolean;
  onClose: () => void;
  onPlay: (item: MediaItem, episode?: Episode) => void;
  onToggleWatchlist: (id: string) => void;
  onAttachStream: (mediaId: string, stream: AttachedStream) => void;
  onDeleteCustom?: (mediaId: string) => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  item,
  inWatchlist,
  onClose,
  onPlay,
  onToggleWatchlist,
  onAttachStream,
  onDeleteCustom,
}) => {
  const [attachOpen, setAttachOpen] = useState(false);
  const [streamUrl, setStreamUrl] = useState(
    item.streamType === 'mp4' || item.streamType === 'hls' ? item.streamUrl || '' : '',
  );
  const [streamType, setStreamType] = useState<'mp4' | 'hls'>(
    item.streamType === 'hls' ? 'hls' : 'mp4',
  );

  // Keep the attach form in sync when the item's stream changes (e.g. after attaching)
  useEffect(() => {
    setStreamUrl(
      item.streamType === 'mp4' || item.streamType === 'hls' ? item.streamUrl || '' : '',
    );
    setStreamType(item.streamType === 'hls' ? 'hls' : 'mp4');
  }, [item.id, item.streamUrl, item.streamType]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleAttach = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = streamUrl.trim();
    if (!cleaned) return;
    const inferred: 'mp4' | 'hls' = cleaned.toLowerCase().includes('.m3u8')
      ? 'hls'
      : streamType;
    onAttachStream(item.id, { streamUrl: cleaned, streamType: inferred });
    setAttachOpen(false);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        overflowY: 'auto',
        padding: '32px 16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in"
        style={{
          width: '100%',
          maxWidth: '840px',
          background: '#14141c',
          borderRadius: '14px',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 28px 64px rgba(0,0,0,0.8)',
        }}
      >
        {/* Backdrop Banner */}
        <div style={{ position: 'relative', height: 'clamp(240px, 38vh, 360px)' }}>
          <SafeImage
            src={item.backdropUrl || item.posterUrl}
            alt={item.title}
            kind={item.kind}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'brightness(0.7)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(20,20,28,0.15) 0%, rgba(20,20,28,1) 100%)',
            }}
          />

          <button
            onClick={onClose}
            aria-label="Close details"
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(11,11,15,0.8)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={19} />
          </button>

          <div
            style={{
              position: 'absolute',
              bottom: '20px',
              left: '28px',
              right: '28px',
            }}
          >
            <h2
              style={{
                margin: '0 0 12px',
                fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)',
                fontWeight: 800,
              }}
            >
              {item.title}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={() => onPlay(item, item.episodes?.[0])}
                disabled={!item.streamUrl && (!item.episodes || item.episodes.length === 0)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 22px',
                  borderRadius: '8px',
                  border: 'none',
                  background:
                    item.streamUrl || (item.episodes && item.episodes.length > 0)
                      ? '#ffffff'
                      : 'rgba(255,255,255,0.2)',
                  color:
                    item.streamUrl || (item.episodes && item.episodes.length > 0)
                      ? '#0b0b0f'
                      : '#9ca3af',
                  fontWeight: 700,
                  fontSize: '0.94rem',
                }}
              >
                <Play size={17} fill="currentColor" />
                {item.streamType === 'youtube'
                  ? 'Watch Official Trailer'
                  : item.streamUrl || (item.episodes && item.episodes.length > 0)
                    ? 'Play Now'
                    : 'No Stream Attached'}
              </button>

              <button
                onClick={() => onToggleWatchlist(item.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.24)',
                  background: inWatchlist ? 'rgba(229, 9, 20, 0.28)' : 'rgba(20,20,28,0.8)',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                }}
              >
                {inWatchlist ? <Check size={16} /> : <Plus size={16} />}
                {inWatchlist ? 'In My List' : 'My List'}
              </button>

              <button
                onClick={() => setAttachOpen((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.18)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#e5e5ef',
                  fontSize: '0.84rem',
                  fontWeight: 500,
                }}
              >
                <Link2 size={15} />
                Attach Stream URL
              </button>

              {item.isCustom && onDeleteCustom && (
                <button
                  onClick={() => {
                    onDeleteCustom(item.id);
                    onClose();
                  }}
                  style={{
                    marginLeft: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid rgba(248, 113, 113, 0.35)',
                    background: 'rgba(248, 113, 113, 0.1)',
                    color: '#fca5a5',
                    fontSize: '0.84rem',
                  }}
                >
                  <Trash2 size={15} />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 28px 28px' }}>
          {attachOpen && (
            <form
              onSubmit={handleAttach}
              style={{
                marginBottom: '20px',
                padding: '16px',
                borderRadius: '10px',
                background: '#0b0b0f',
                border: '1px solid rgba(255,255,255,0.12)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <input
                type="url"
                required
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="Paste direct MP4 or HLS (.m3u8) stream URL..."
                style={{
                  flex: '1 1 260px',
                  padding: '9px 12px',
                  borderRadius: '7px',
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: '#14141c',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                }}
              />
              <select
                value={streamType}
                onChange={(e) => setStreamType(e.target.value as 'mp4' | 'hls')}
                style={{
                  padding: '9px 12px',
                  borderRadius: '7px',
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: '#14141c',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                }}
              >
                <option value="mp4">MP4 / WebM</option>
                <option value="hls">HLS (.m3u8)</option>
              </select>
              <button
                type="submit"
                style={{
                  padding: '9px 16px',
                  borderRadius: '7px',
                  border: 'none',
                  background: '#e50914',
                  color: '#ffffff',
                  fontWeight: 600,
                }}
              >
                Save Stream
              </button>
            </form>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              fontSize: '0.88rem',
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
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '4px',
                padding: '1px 6px',
                fontSize: '0.76rem',
              }}
            >
              {item.rating}
            </span>
            <span>{item.duration}</span>
            <span
              style={{
                background: 'rgba(255,255,255,0.08)',
                padding: '3px 9px',
                borderRadius: '999px',
                fontSize: '0.76rem',
              }}
            >
              {item.sourceLabel} • {item.license}
            </span>
          </div>

          <p style={{ margin: '0 0 18px', lineHeight: 1.65, color: '#e5e5ef', fontSize: '0.96rem' }}>
            {item.synopsis}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
            {item.genres.map((genre) => (
              <span
                key={genre}
                style={{
                  fontSize: '0.78rem',
                  color: '#b3b3c2',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  padding: '4px 10px',
                  borderRadius: '6px',
                }}
              >
                {genre}
              </span>
            ))}
          </div>

          {item.episodes && item.episodes.length > 0 && (
            <div>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>Episodes</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {item.episodes.map((ep) => (
                  <button
                    key={ep.id}
                    onClick={() => onPlay(item, ep)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: '#1a1a24',
                      color: '#ffffff',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '1.1rem',
                        fontWeight: 700,
                        color: '#9ca3af',
                        width: '28px',
                        textAlign: 'center',
                      }}
                    >
                      {ep.number}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.94rem', marginBottom: '3px' }}>
                        {ep.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                        {ep.synopsis}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#b3b3c2' }}>{ep.duration}</span>
                    <Play size={17} fill="#ffffff" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
