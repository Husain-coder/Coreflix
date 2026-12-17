import React, { useEffect, useState } from 'react';
import { X, Upload, Link2 } from 'lucide-react';
import { CustomStreamInput, MediaKind } from '../types/media';

interface AddMediaModalProps {
  onClose: () => void;
  onAdd: (input: CustomStreamInput) => void;
}

export const AddMediaModal: React.FC<AddMediaModalProps> = ({ onClose, onAdd }) => {
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<MediaKind>('movie');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [genresText, setGenresText] = useState('Action, Sci-Fi');
  const [synopsis, setSynopsis] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [streamType, setStreamType] = useState<'mp4' | 'hls'>('mp4');
  const [posterUrl, setPosterUrl] = useState('');
  const [isKidFriendly, setIsKidFriendly] = useState(false);
  const [fileName, setFileName] = useState('');
  const [localFile, setLocalFile] = useState<File | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const switchMode = (next: 'url' | 'file') => {
    if (next === mode) return;
    if (streamUrl.startsWith('blob:')) {
      URL.revokeObjectURL(streamUrl);
    }
    setMode(next);
    setStreamUrl('');
    setFileName('');
    setLocalFile(null);
  };

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    if (streamUrl.startsWith('blob:')) {
      URL.revokeObjectURL(streamUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setStreamUrl(objectUrl);
    setFileName(file.name);
    setLocalFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_.-]+/g, ' '));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !streamUrl.trim()) return;
    const parsedGenres = genresText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const detectedType =
      mode === 'file'
        ? 'local'
        : streamUrl.toLowerCase().includes('.m3u8')
          ? 'hls'
          : streamType;

    onAdd({
      title,
      kind,
      year: Number(year) || new Date().getFullYear(),
      genres: parsedGenres,
      synopsis,
      streamUrl,
      streamType: detectedType,
      posterUrl,
      isKidFriendly,
      localFile: mode === 'file' ? localFile ?? undefined : undefined,
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
      }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="animate-modal-in"
        style={{
          width: '100%',
          maxWidth: '520px',
          background: '#14141c',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '14px',
          padding: '24px',
          maxHeight: '92vh',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>Add Movie or Anime</h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#9ca3af',
              display: 'flex',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
          <button
            type="button"
            onClick={() => switchMode('url')}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.14)',
              background: mode === 'url' ? '#e50914' : '#1a1a24',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Link2 size={15} />
            Stream URL (MP4 / HLS)
          </button>
          <button
            type="button"
            onClick={() => switchMode('file')}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.14)',
              background: mode === 'file' ? '#e50914' : '#1a1a24',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Upload size={15} />
            Local Video File
          </button>
        </div>

        {mode === 'file' ? (
          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '22px',
              borderRadius: '10px',
              border: '2px dashed rgba(255,255,255,0.22)',
              background: '#0b0b0f',
              cursor: 'pointer',
              marginBottom: '16px',
              textAlign: 'center',
            }}
          >
            <Upload size={24} color="#e50914" />
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
              {fileName || 'Choose a video file (.mp4, .webm, .mkv)'}
            </span>
            <span style={{ fontSize: '0.76rem', color: '#9ca3af' }}>
              Plays locally in your browser without uploading anywhere
            </span>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0]);
                e.target.value = '';
              }}
              style={{ display: 'none' }}
            />
          </label>
        ) : (
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Video Stream URL *</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="url"
                required
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://example.com/video.mp4 or .m3u8"
                style={{ ...inputStyle, flex: 1 }}
              />
              <select
                value={streamType}
                onChange={(e) => setStreamType(e.target.value as 'mp4' | 'hls')}
                style={{ ...inputStyle, width: '112px' }}
              >
                <option value="mp4">MP4</option>
                <option value="hls">HLS</option>
              </select>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '10px', marginBottom: '14px' }}>
          <div>
            <label style={labelStyle}>Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., My Open Short Film"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Category</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as MediaKind)}
              style={inputStyle}
            >
              <option value="movie">Movie</option>
              <option value="anime">Anime</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '10px', marginBottom: '14px' }}>
          <div>
            <label style={labelStyle}>Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Genres (comma-separated)</label>
            <input
              type="text"
              value={genresText}
              onChange={(e) => setGenresText(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={labelStyle}>Poster Image URL (optional)</label>
          <input
            type="url"
            value={posterUrl}
            onChange={(e) => setPosterUrl(e.target.value)}
            placeholder="https://..."
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={labelStyle}>Synopsis</label>
          <textarea
            rows={2}
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            placeholder="Short description..."
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.86rem',
            color: '#d1d1dc',
            marginBottom: '20px',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={isKidFriendly}
            onChange={(e) => setIsKidFriendly(e.target.checked)}
            style={{ accentColor: '#06b6d4' }}
          />
          Suitable for Kids profile
        </label>

        <button
          type="submit"
          style={{
            width: '100%',
            padding: '12px',
            borderRadius: '8px',
            border: 'none',
            background: '#e50914',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.95rem',
          }}
        >
          Add to CoreFlix
        </button>
      </form>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.78rem',
  color: '#b3b3c2',
  marginBottom: '5px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '8px',
  border: '1px solid rgba(255,255,255,0.16)',
  background: '#0b0b0f',
  color: '#ffffff',
  fontSize: '0.88rem',
  outline: 'none',
};
