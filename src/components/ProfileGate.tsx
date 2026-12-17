import React, { useState } from 'react';
import { Plus, Trash2, Check, Sparkles } from 'lucide-react';
import { Profile } from '../types/media';

interface ProfileGateProps {
  profiles: Profile[];
  onSelectProfile: (profile: Profile) => void;
  onAddProfile: (profile: Profile) => void;
  onDeleteProfile: (id: string) => void;
}

const AVATAR_EMOJIS = ['🎬', '⚡', '🦊', '🐉', '🌟', '🍿', '🎧', '🚀'];
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #e50914 0%, #831010 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #312e81 100%)',
  'linear-gradient(135deg, #06b6d4 0%, #0f766e 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  'linear-gradient(135deg, #ec4899 0%, #831843 100%)',
];

export const ProfileGate: React.FC<ProfileGateProps> = ({
  profiles,
  onSelectProfile,
  onAddProfile,
  onDeleteProfile,
}) => {
  const [isManaging, setIsManaging] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(AVATAR_EMOJIS[0]);
  const [gradient, setGradient] = useState(AVATAR_GRADIENTS[0]);
  const [isKids, setIsKids] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddProfile({
      id: `profile-${Date.now()}`,
      name: trimmed,
      avatarEmoji: emoji,
      avatarGradient: gradient,
      isKids,
    });
    setName('');
    setIsKids(false);
    setIsCreating(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        background:
          'radial-gradient(circle at top, rgba(229, 9, 20, 0.16), transparent 45%), #0b0b0f',
      }}
    >
      <div
        className="font-display"
        style={{
          fontSize: '2.6rem',
          color: '#e50914',
          marginBottom: '8px',
          letterSpacing: '0.08em',
        }}
      >
        COREFLIX
      </div>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '0.78rem',
          color: '#b3b3c2',
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '999px',
          padding: '4px 12px',
          marginBottom: '36px',
        }}
      >
        <Sparkles size={13} color="#e50914" />
        100% Free Open Movies, Anime Discovery & Personal Theater
      </div>

      {!isCreating ? (
        <>
          <h1
            style={{
              fontSize: 'clamp(1.6rem, 3.5vw, 2.5rem)',
              fontWeight: 600,
              margin: '0 0 32px',
              textAlign: 'center',
            }}
          >
            {isManaging ? 'Manage Profiles' : "Who's watching?"}
          </h1>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '24px',
              maxWidth: '760px',
            }}
          >
            {profiles.map((profile) => (
              <div
                key={profile.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <button
                  onClick={() => !isManaging && onSelectProfile(profile)}
                  style={{
                    width: '124px',
                    height: '124px',
                    borderRadius: '14px',
                    background: profile.avatarGradient,
                    border: '3px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3.1rem',
                    boxShadow: '0 14px 32px rgba(0, 0, 0, 0.5)',
                    transition: 'transform 0.18s ease, border-color 0.18s ease',
                    opacity: isManaging ? 0.72 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!isManaging) {
                      e.currentTarget.style.transform = 'scale(1.06)';
                      e.currentTarget.style.borderColor = '#ffffff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <span>{profile.avatarEmoji}</span>
                </button>

                {profile.isKids && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: '#06b6d4',
                      color: '#042f2e',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: '6px',
                      letterSpacing: '0.04em',
                    }}
                  >
                    KIDS
                  </span>
                )}

                {isManaging && profiles.length > 1 && (
                  <button
                    onClick={() => onDeleteProfile(profile.id)}
                    title={`Delete ${profile.name}`}
                    style={{
                      position: 'absolute',
                      top: '44px',
                      background: 'rgba(11, 11, 15, 0.88)',
                      color: '#f87171',
                      border: '1px solid rgba(248, 113, 113, 0.5)',
                      borderRadius: '50%',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}

                <span
                  style={{
                    color: '#d1d1dc',
                    fontSize: '0.98rem',
                    fontWeight: 500,
                  }}
                >
                  {profile.name}
                </span>
              </div>
            ))}

            {profiles.length < 5 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <button
                  onClick={() => setIsCreating(true)}
                  style={{
                    width: '124px',
                    height: '124px',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '2px dashed rgba(255, 255, 255, 0.2)',
                    color: '#b3b3c2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.18s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.09)';
                    e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                    e.currentTarget.style.color = '#b3b3c2';
                  }}
                >
                  <Plus size={36} />
                </button>
                <span style={{ color: '#9ca3af', fontSize: '0.95rem' }}>
                  Add Profile
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsManaging((prev) => !prev)}
            style={{
              marginTop: '44px',
              padding: '10px 26px',
              background: isManaging ? '#ffffff' : 'transparent',
              color: isManaging ? '#0b0b0f' : '#b3b3c2',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              borderRadius: '6px',
              fontSize: '0.9rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
            }}
          >
            {isManaging ? 'Done' : 'Manage Profiles'}
          </button>
        </>
      ) : (
        <form
          onSubmit={handleCreate}
          className="animate-modal-in"
          style={{
            width: '100%',
            maxWidth: '440px',
            background: '#14141c',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '14px',
            padding: '28px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Add Profile</h2>
          <p style={{ margin: '0 0 22px', color: '#9ca3af', fontSize: '0.88rem' }}>
            Create a profile with its own watchlist and playback history.
          </p>

          <label style={{ display: 'block', fontSize: '0.82rem', color: '#b3b3c2', marginBottom: '6px' }}>
            Profile Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Alex"
            maxLength={20}
            autoFocus
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.16)',
              background: '#0b0b0f',
              color: '#ffffff',
              fontSize: '0.95rem',
              marginBottom: '18px',
              outline: 'none',
            }}
          />

          <label style={{ display: 'block', fontSize: '0.82rem', color: '#b3b3c2', marginBottom: '8px' }}>
            Avatar Icon
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '18px' }}>
            {AVATAR_EMOJIS.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setEmoji(item)}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  border: emoji === item ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.1)',
                  background: emoji === item ? gradient : '#1a1a24',
                  fontSize: '1.2rem',
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <label style={{ display: 'block', fontSize: '0.82rem', color: '#b3b3c2', marginBottom: '8px' }}>
            Theme Color
          </label>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '18px' }}>
            {AVATAR_GRADIENTS.map((grad) => (
              <button
                type="button"
                key={grad}
                onClick={() => setGradient(grad)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: grad,
                  border: gradient === grad ? '2px solid #ffffff' : '2px solid transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                }}
              >
                {gradient === grad && <Check size={14} />}
              </button>
            ))}
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '24px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              color: '#d1d1dc',
            }}
          >
            <input
              type="checkbox"
              checked={isKids}
              onChange={(e) => setIsKids(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#06b6d4' }}
            />
            Kids Profile (kid-friendly movies & anime only)
          </label>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '8px',
                border: 'none',
                background: '#e50914',
                color: '#ffffff',
                fontWeight: 600,
              }}
            >
              Create Profile
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              style={{
                padding: '11px 18px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'transparent',
                color: '#d1d1dc',
                fontWeight: 500,
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
