import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  SkipForward,
  AlertCircle,
  PictureInPicture2,
} from 'lucide-react';
import { Episode, MediaItem, WatchProgress } from '../types/media';

interface VideoPlayerModalProps {
  item: MediaItem;
  episode?: Episode;
  initialProgress?: WatchProgress;
  onSaveProgress: (mediaId: string, currentTime: number, duration: number, episodeId?: string) => void;
  onSelectEpisode?: (episode: Episode) => void;
  onClose: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  item,
  episode,
  initialProgress,
  onSaveProgress,
  onSelectEpisode,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideControlsTimer = useRef<number | null>(null);
  const resumedOnce = useRef(false);

  const activeUrl = episode?.streamUrl || item.streamUrl || '';
  const activeType = episode?.streamType || item.streamType || 'mp4';

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resumeToast, setResumeToast] = useState<string | null>(null);

  const currentEpisodeIdx =
    episode && item.episodes
      ? item.episodes.findIndex((ep) => ep.id === episode.id)
      : -1;
  const nextEpisode =
    currentEpisodeIdx >= 0 && item.episodes && currentEpisodeIdx + 1 < item.episodes.length
      ? item.episodes[currentEpisodeIdx + 1]
      : undefined;

  const scheduleHideControls = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      window.clearTimeout(hideControlsTimer.current);
    }
    hideControlsTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, 2800);
  }, []);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideControlsTimer.current) {
        window.clearTimeout(hideControlsTimer.current);
      }
    };
  }, [scheduleHideControls]);

  // Setup HLS or direct MP4/local playback
  useEffect(() => {
    setErrorMsg(null);
    setResumeToast(null);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    resumedOnce.current = false;

    if (activeType === 'youtube' || !activeUrl) return;
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;
    let retried = false;

    if (activeType === 'hls' || activeUrl.toLowerCase().includes('.m3u8')) {
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true });
        hls.loadSource(activeUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (!retried && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            retried = true;
            hls?.startLoad();
            return;
          }
          if (!retried && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            retried = true;
            hls?.recoverMediaError();
            return;
          }
          setErrorMsg('Unable to load HLS stream. Check the stream URL or try another title.');
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = activeUrl;
        video.play().catch(() => {});
      } else {
        setErrorMsg('HLS streaming is not supported by this browser.');
      }
    } else {
      video.src = activeUrl;
      video.load();
      video.play().catch(() => {});
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [activeUrl, activeType]);

  // Periodic progress persistence
  useEffect(() => {
    if (activeType === 'youtube') return;
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (video && video.duration > 0 && !video.paused) {
        onSaveProgress(item.id, video.currentTime, video.duration, episode?.id);
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [activeType, item.id, episode?.id, onSaveProgress]);

  const handleClose = useCallback(() => {
    const video = videoRef.current;
    if (video && video.duration > 0) {
      onSaveProgress(item.id, video.currentTime, video.duration, episode?.id);
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [item.id, episode?.id, onClose, onSaveProgress]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || !video.duration) return;
      video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + delta));
      scheduleHideControls();
    },
    [scheduleHideControls],
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (activeType !== 'youtube') {
        if (e.key === ' ' || e.key.toLowerCase() === 'k') {
          e.preventDefault();
          togglePlay();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          seekBy(-10);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          seekBy(10);
        } else if (e.key.toLowerCase() === 'm') {
          toggleMute();
        } else if (e.key.toLowerCase() === 'f') {
          toggleFullscreen();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeType, handleClose, togglePlay, seekBy, toggleMute, toggleFullscreen]);

  const cyclePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP denial
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: '#000000',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* Top Overlay Header */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          padding: '18px 24px',
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          opacity: showControls || activeType === 'youtube' ? 1 : 0,
          transition: 'opacity 0.25s ease',
          pointerEvents: showControls || activeType === 'youtube' ? 'auto' : 'none',
        }}
      >
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>
            {item.title}
            {episode ? ` — Ep ${episode.number}: ${episode.title}` : ''}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#b3b3c2', marginTop: '2px' }}>
            {item.sourceLabel} • {item.license}
          </div>
        </div>

        <button
          onClick={handleClose}
          aria-label="Close player"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'rgba(20, 20, 28, 0.75)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={20} />
        </button>
      </div>

      {/* Main Media Surface */}
      {!activeUrl ? (
        <div style={{ textAlign: 'center', padding: '32px', maxWidth: '460px' }}>
          <AlertCircle size={40} color="#f87171" style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 8px' }}>No Direct Stream Attached</h3>
          <p style={{ color: '#b3b3c2', fontSize: '0.92rem', lineHeight: 1.5 }}>
            This discovery title does not include a free public stream or trailer yet. Open
            its details page to attach a legal MP4 or HLS stream URL.
          </p>
        </div>
      ) : activeType === 'youtube' ? (
        <iframe
          src={activeUrl}
          title={`${item.title} Trailer`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
          }}
        />
      ) : (
        <>
          <video
            ref={videoRef}
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            onLoadedMetadata={() => {
              const video = videoRef.current;
              if (!video) return;
              setDuration(video.duration || 0);
              if (
                !resumedOnce.current &&
                initialProgress &&
                initialProgress.currentTime > 8 &&
                initialProgress.currentTime < (video.duration || Infinity) - 10 &&
                (!episode || initialProgress.episodeId === episode.id)
              ) {
                video.currentTime = initialProgress.currentTime;
                resumedOnce.current = true;
                setResumeToast(`Resumed from ${formatTime(initialProgress.currentTime)}`);
                window.setTimeout(() => setResumeToast(null), 3200);
              }
            }}
            onTimeUpdate={() => {
              if (videoRef.current) {
                setCurrentTime(videoRef.current.currentTime);
              }
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => {
              setIsPlaying(false);
              setShowControls(true);
              if (videoRef.current && videoRef.current.duration > 0) {
                onSaveProgress(
                  item.id,
                  videoRef.current.currentTime,
                  videoRef.current.duration,
                  episode?.id,
                );
              }
            }}
            onError={() => {
              setErrorMsg(
                'Video failed to load. The remote server may be slow or blocking cross-origin playback.',
              );
            }}
            playsInline
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              background: '#000',
            }}
          />

          {resumeToast && (
            <div
              style={{
                position: 'absolute',
                top: '76px',
                left: '24px',
                background: 'rgba(20, 20, 28, 0.9)',
                border: '1px solid rgba(255,255,255,0.18)',
                color: '#ffffff',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 500,
              }}
            >
              {resumeToast}
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                position: 'absolute',
                background: 'rgba(20, 20, 28, 0.94)',
                border: '1px solid rgba(248, 113, 113, 0.45)',
                borderRadius: '12px',
                padding: '22px',
                maxWidth: '420px',
                textAlign: 'center',
                zIndex: 15,
              }}
            >
              <AlertCircle size={32} color="#f87171" style={{ marginBottom: '10px' }} />
              <div style={{ fontWeight: 600, marginBottom: '6px' }}>Stream Interrupted</div>
              <div style={{ fontSize: '0.86rem', color: '#b3b3c2', marginBottom: '16px' }}>
                {errorMsg}
              </div>
              <button
                onClick={handleClose}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#e50914',
                  color: '#ffffff',
                  fontWeight: 600,
                }}
              >
                Back to Browse
              </button>
            </div>
          )}

          {/* Bottom Controls */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 10,
              padding: '24px 24px 20px',
              background:
                'linear-gradient(0deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 100%)',
              opacity: showControls ? 1 : 0,
              transition: 'opacity 0.25s ease',
              pointerEvents: showControls ? 'auto' : 'none',
            }}
          >
            {/* Progress Scrubber */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={(e) => {
                const nextTime = Number(e.target.value);
                setCurrentTime(nextTime);
                if (videoRef.current) {
                  videoRef.current.currentTime = nextTime;
                }
              }}
              style={{
                width: '100%',
                accentColor: '#e50914',
                cursor: 'pointer',
                marginBottom: '12px',
              }}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    padding: '4px',
                  }}
                >
                  {isPlaying ? <Pause size={24} /> : <Play size={24} fill="#ffffff" />}
                </button>

                <button
                  onClick={() => seekBy(-10)}
                  title="Rewind 10s"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.75rem',
                  }}
                >
                  <RotateCcw size={20} />
                  10
                </button>

                <button
                  onClick={() => seekBy(10)}
                  title="Forward 10s"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.75rem',
                  }}
                >
                  <RotateCw size={20} />
                  10
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ffffff',
                      display: 'flex',
                      padding: '4px',
                    }}
                  >
                    {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      if (videoRef.current) {
                        videoRef.current.volume = val;
                        videoRef.current.muted = val === 0;
                        setIsMuted(val === 0);
                      }
                    }}
                    style={{ width: '74px', accentColor: '#ffffff' }}
                  />
                </div>

                <span style={{ fontSize: '0.84rem', color: '#d1d1dc', fontVariantNumeric: 'tabular-nums' }}>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {nextEpisode && onSelectEpisode && (
                  <button
                    onClick={() => onSelectEpisode(nextEpisode)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}
                  >
                    <SkipForward size={15} />
                    Next Ep
                  </button>
                )}

                <button
                  onClick={cyclePlaybackRate}
                  title="Playback speed"
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  {playbackRate}x
                </button>

                <button
                  onClick={togglePiP}
                  title="Picture in Picture"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    padding: '4px',
                  }}
                >
                  <PictureInPicture2 size={19} />
                </button>

                <button
                  onClick={toggleFullscreen}
                  title="Fullscreen"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    padding: '4px',
                  }}
                >
                  {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
