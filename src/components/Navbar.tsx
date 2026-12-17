import React, { useEffect, useState } from 'react';
import { Search, Plus, X, ChevronDown } from 'lucide-react';
import { Profile } from '../types/media';

export type NavTab = 'home' | 'movies' | 'anime' | 'mylist';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeProfile: Profile;
  onSwitchProfile: () => void;
  onOpenAddMedia: () => void;
  watchlistCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  activeProfile,
  onSwitchProfile,
  onOpenAddMedia,
  watchlistCount,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tabs: Array<{ id: NavTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'movies', label: 'Movies' },
    { id: 'anime', label: 'Anime' },
    { id: 'mylist', label: `My List${watchlistCount > 0 ? ` (${watchlistCount})` : ''}` },
  ];

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 40,
        padding: '14px clamp(16px, 4vw, 48px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        background: scrolled
          ? 'rgba(11, 11, 15, 0.94)'
          : 'linear-gradient(180deg, rgba(11, 11, 15, 0.88) 0%, rgba(11, 11, 15, 0) 100%)',
        backdropFilter: scrolled ? 'blur(14px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
        transition: 'background 0.25s ease, border-color 0.25s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '28px', flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            onTabChange('home');
            onSearchChange('');
          }}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            className="font-display"
            style={{
              fontSize: '1.9rem',
              color: '#e50914',
              lineHeight: 1,
            }}
          >
            COREFLIX
          </span>
          <span
            style={{
              fontSize: '0.64rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              padding: '2px 6px',
              borderRadius: '4px',
              background: 'rgba(229, 9, 20, 0.18)',
              color: '#fca5a5',
              border: '1px solid rgba(229, 9, 20, 0.35)',
            }}
          >
            FREE
          </span>
        </button>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '4px 0',
                  fontSize: '0.92rem',
                  fontWeight: active ? 700 : 500,
                  color: active ? '#ffffff' : '#b3b3c2',
                  borderBottom: active ? '2px solid #e50914' : '2px solid transparent',
                  transition: 'color 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {searchOpen || searchQuery ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(20, 20, 28, 0.92)',
              border: '1px solid rgba(255,255,255,0.22)',
              borderRadius: '8px',
              padding: '6px 10px',
              width: 'min(260px, 44vw)',
            }}
          >
            <Search size={16} color="#9ca3af" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search movies, anime..."
              autoFocus
              style={{
                flex: 1,
                minWidth: 0,
                background: 'none',
                border: 'none',
                color: '#ffffff',
                fontSize: '0.86rem',
                outline: 'none',
              }}
            />
            <button
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              aria-label="Clear search"
              style={{
                background: 'none',
                border: 'none',
                color: '#9ca3af',
                display: 'flex',
                padding: 0,
              }}
            >
              <X size={15} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Search catalog"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#f5f5f7',
              borderRadius: '8px',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Search size={17} />
          </button>
        )}

        <button
          onClick={onOpenAddMedia}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.14)',
            background: 'rgba(255,255,255,0.08)',
            color: '#ffffff',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <Plus size={15} />
          <span style={{ whiteSpace: 'nowrap' }}>Add Stream</span>
        </button>

        <button
          onClick={onSwitchProfile}
          title="Switch Profile"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '8px',
            padding: '4px 10px 4px 5px',
            color: '#ffffff',
          }}
        >
          <span
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              background: activeProfile.avatarGradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.95rem',
            }}
          >
            {activeProfile.avatarEmoji}
          </span>
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            {activeProfile.name}
          </span>
          {activeProfile.isKids ? (
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                background: '#06b6d4',
                color: '#042f2e',
                padding: '1px 5px',
                borderRadius: '4px',
              }}
            >
              KIDS
            </span>
          ) : (
            <ChevronDown size={14} color="#9ca3af" />
          )}
        </button>
      </div>
    </header>
  );
};
