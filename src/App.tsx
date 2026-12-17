import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles, Film, Tv, Bookmark } from 'lucide-react';
import { CURATED_CATALOG } from './data/curatedCatalog';
import { fetchAniListAnime } from './services/animeApi';
import {
  AttachedStream,
  createCustomMediaItem,
  deleteLocalFileBlob,
  loadActiveProfileId,
  loadAllProgress,
  loadAttachedStreams,
  loadCustomMedia,
  loadLocalFileBlob,
  loadProfiles,
  loadWatchlist,
  saveActiveProfileId,
  saveAttachedStream,
  saveCustomMedia,
  saveLocalFileBlob,
  saveProfiles,
  saveProgressItem,
  saveWatchlist,
} from './services/storage';
import {
  CustomStreamInput,
  Episode,
  MediaItem,
  Profile,
  WatchProgress,
} from './types/media';
import { ProfileGate } from './components/ProfileGate';
import { Navbar, NavTab } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { MediaRow } from './components/MediaRow';
import { MediaCard } from './components/MediaCard';
import { DetailModal } from './components/DetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { AddMediaModal } from './components/AddMediaModal';

const GENRE_FILTERS = [
  'All',
  'Action',
  'Fantasy',
  'Sci-Fi',
  'Adventure',
  'Comedy',
  'Horror',
  'Mystery',
  'Classic',
];

export const App: React.FC = () => {
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() =>
    loadActiveProfileId(),
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? null,
    [profiles, activeProfileId],
  );

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [customMedia, setCustomMedia] = useState<MediaItem[]>(() => loadCustomMedia());
  const [attachedStreams, setAttachedStreams] = useState<Record<string, AttachedStream>>(
    () => loadAttachedStreams(),
  );

  const [trendingAnime, setTrendingAnime] = useState<MediaItem[]>([]);
  const [topAnime, setTopAnime] = useState<MediaItem[]>([]);
  const [animeLoading, setAnimeLoading] = useState(true);
  const [animeError, setAnimeError] = useState<string | null>(null);

  const [searchAnimeResults, setSearchAnimeResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, WatchProgress>>({});

  const [heroIndex, setHeroIndex] = useState(0);
  const [detailItem, setDetailItem] = useState<MediaItem | null>(null);
  const [playerState, setPlayerState] = useState<{
    item: MediaItem;
    episode?: Episode;
  } | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Sync per-profile watchlist and progress
  useEffect(() => {
    if (!activeProfile) return;
    setWatchlist(loadWatchlist(activeProfile.id));
    setProgressMap(loadAllProgress(activeProfile.id));
  }, [activeProfile]);

  // Rehydrate persisted local video files from IndexedDB into fresh blob URLs
  useEffect(() => {
    let cancelled = false;
    const pendingLocals = customMedia.filter(
      (item) => item.streamType === 'local' && !item.streamUrl?.startsWith('blob:'),
    );
    if (pendingLocals.length === 0) return;

    (async () => {
      const hydrated = new Map<string, MediaItem>();
      const missingIds = new Set<string>();

      await Promise.all(
        pendingLocals.map(async (item) => {
          try {
            const blob = await loadLocalFileBlob(item.id);
            if (blob) {
              hydrated.set(item.id, {
                ...item,
                streamUrl: URL.createObjectURL(blob),
              });
            } else {
              missingIds.add(item.id);
            }
          } catch {
            missingIds.add(item.id);
          }
        }),
      );

      if (cancelled) return;

      if (hydrated.size > 0 || missingIds.size > 0) {
        setCustomMedia((prev) => {
          const next = prev
            .filter((item) => !missingIds.has(item.id))
            .map((item) => hydrated.get(item.id) ?? item);
          if (missingIds.size > 0) saveCustomMedia(next);
          return next;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // Only run once on mount; `customMedia` is the initial snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch Trending & Top Anime from AniList
  useEffect(() => {
    const controller = new AbortController();
    setAnimeLoading(true);
    setAnimeError(null);

    Promise.all([
      fetchAniListAnime({ sort: 'TRENDING_DESC', perPage: 16, signal: controller.signal }),
      fetchAniListAnime({ sort: 'SCORE_DESC', perPage: 16, signal: controller.signal }),
    ])
      .then(([trending, top]) => {
        setTrendingAnime(trending);
        setTopAnime(top);
        setAnimeLoading(false);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setAnimeError('Live anime discovery is currently offline; showing local open catalog.');
        setAnimeLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Debounced live search on AniList
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchAnimeResults([]);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      fetchAniListAnime({ search: q, perPage: 18, signal: controller.signal })
        .then((res) => {
          setSearchAnimeResults(res);
          setSearchLoading(false);
        })
        .catch((err) => {
          if ((err as Error).name === 'AbortError') return;
          setSearchLoading(false);
        });
    }, 360);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Apply attached custom streams onto any catalog item
  const applyAttachments = useCallback(
    (items: MediaItem[]): MediaItem[] => {
      const kidsOnly = Boolean(activeProfile?.isKids);
      return items
        .filter((item) => !kidsOnly || item.isKidFriendly)
        .map((item) => {
          const attached = attachedStreams[item.id];
          if (!attached) return item;
          return {
            ...item,
            streamUrl: attached.streamUrl,
            streamType: attached.streamType,
            episodes: undefined,
            license: 'Attached Custom Stream',
          };
        });
    },
    [activeProfile?.isKids, attachedStreams],
  );

  const localItems = useMemo(
    () => applyAttachments([...customMedia, ...CURATED_CATALOG]),
    [applyAttachments, customMedia],
  );

  const trendingAnimeProcessed = useMemo(
    () => applyAttachments(trendingAnime),
    [applyAttachments, trendingAnime],
  );

  const topAnimeProcessed = useMemo(
    () => applyAttachments(topAnime),
    [applyAttachments, topAnime],
  );

  // Deduplicated catalog map for Continue Watching & My List lookup
  const allKnownMap = useMemo(() => {
    const map = new Map<string, MediaItem>();
    [...localItems, ...trendingAnimeProcessed, ...topAnimeProcessed, ...applyAttachments(searchAnimeResults)].forEach(
      (item) => {
        if (!map.has(item.id)) {
          map.set(item.id, item);
        }
      },
    );
    return map;
  }, [localItems, trendingAnimeProcessed, topAnimeProcessed, searchAnimeResults, applyAttachments]);

  const filterByGenre = useCallback(
    (items: MediaItem[]) => {
      if (selectedGenre === 'All') return items;
      const gLower = selectedGenre.toLowerCase();
      return items.filter((item) =>
        item.genres.some((g) => g.toLowerCase().includes(gLower)),
      );
    },
    [selectedGenre],
  );

  const moviesList = useMemo(
    () => filterByGenre(localItems.filter((item) => item.kind === 'movie')),
    [localItems, filterByGenre],
  );

  const openAnimationList = useMemo(
    () => filterByGenre(localItems.filter((item) => item.kind === 'anime')),
    [localItems, filterByGenre],
  );

  const trendingFiltered = useMemo(
    () => filterByGenre(trendingAnimeProcessed),
    [trendingAnimeProcessed, filterByGenre],
  );

  const topAnimeFiltered = useMemo(
    () => filterByGenre(topAnimeProcessed),
    [topAnimeProcessed, filterByGenre],
  );

  const continueWatchingItems = useMemo(() => {
    return Object.values(progressMap)
      .filter((p) => p.currentTime > 8 && (p.duration === 0 || p.currentTime < p.duration * 0.96))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((p) => allKnownMap.get(p.mediaId))
      .filter((item): item is MediaItem => Boolean(item));
  }, [progressMap, allKnownMap]);

  const myListItems = useMemo(() => {
    return watchlist
      .map((id) => allKnownMap.get(id))
      .filter((item): item is MediaItem => Boolean(item));
  }, [watchlist, allKnownMap]);

  const spotlightItems = useMemo(() => {
    const pool =
      activeTab === 'anime'
        ? [...openAnimationList.slice(0, 2), ...trendingFiltered.slice(0, 3)]
        : activeTab === 'movies'
          ? moviesList.slice(0, 5)
          : [
              ...localItems.slice(0, 3),
              ...trendingFiltered.slice(0, 2),
            ];
    return pool.length > 0 ? pool : localItems.slice(0, 3);
  }, [activeTab, openAnimationList, trendingFiltered, moviesList, localItems]);

  // Auto-rotate hero spotlight
  useEffect(() => {
    if (spotlightItems.length <= 1 || detailItem || playerState || addModalOpen) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % spotlightItems.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [spotlightItems.length, detailItem, playerState, addModalOpen]);

  useEffect(() => {
    setHeroIndex(0);
  }, [activeTab, activeProfile?.id]);

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);

  const handleToggleWatchlist = useCallback(
    (mediaId: string) => {
      if (!activeProfile) return;
      setWatchlist((prev) => {
        const next = prev.includes(mediaId)
          ? prev.filter((id) => id !== mediaId)
          : [mediaId, ...prev];
        saveWatchlist(activeProfile.id, next);
        return next;
      });
    },
    [activeProfile],
  );

  const handleSaveProgress = useCallback(
    (mediaId: string, currentTime: number, duration: number, episodeId?: string) => {
      if (!activeProfile) return;
      const entry: WatchProgress = {
        mediaId,
        episodeId,
        currentTime,
        duration,
        updatedAt: Date.now(),
      };
      saveProgressItem(activeProfile.id, entry);
      setProgressMap((prev) => ({ ...prev, [mediaId]: entry }));
    },
    [activeProfile],
  );

  const handlePlay = useCallback(
    (item: MediaItem, episode?: Episode) => {
      const savedEpisodeId = progressMap[item.id]?.episodeId;
      const resumeEpisode = savedEpisodeId
        ? item.episodes?.find((ep) => ep.id === savedEpisodeId)
        : undefined;
      const targetEpisode = episode ?? resumeEpisode ?? item.episodes?.[0];
      if (!item.streamUrl && !targetEpisode) {
        setDetailItem(item);
        return;
      }
      setDetailItem(null);
      setPlayerState({ item, episode: targetEpisode });
    },
    [progressMap],
  );

  const handleAddCustomMedia = (input: CustomStreamInput) => {
    const created = createCustomMediaItem(input);
    if (created.streamType === 'local' && input.localFile) {
      saveLocalFileBlob(created.id, input.localFile).catch(() => {
        // If IndexedDB fails, the video still plays for this session via its blob URL.
      });
    }
    setCustomMedia((prev) => {
      const next = [created, ...prev];
      saveCustomMedia(next);
      return next;
    });
  };

  const handleDeleteCustom = (mediaId: string) => {
    deleteLocalFileBlob(mediaId);
    setCustomMedia((prev) => {
      const next = prev.filter((item) => item.id !== mediaId);
      saveCustomMedia(next);
      return next;
    });
  };

  const handleAttachStream = (mediaId: string, stream: AttachedStream) => {
    saveAttachedStream(mediaId, stream);
    setAttachedStreams((prev) => ({ ...prev, [mediaId]: stream }));
    setDetailItem((prev) =>
      prev && prev.id === mediaId
        ? {
            ...prev,
            streamUrl: stream.streamUrl,
            streamType: stream.streamType,
            episodes: undefined,
            license: 'Attached Custom Stream',
          }
        : prev,
    );
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const localMatches = Array.from(allKnownMap.values()).filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.synopsis.toLowerCase().includes(q),
    );
    const merged = new Map<string, MediaItem>();
    localMatches.forEach((m) => merged.set(m.id, m));
    applyAttachments(searchAnimeResults).forEach((m) => {
      if (!merged.has(m.id)) merged.set(m.id, m);
    });
    return Array.from(merged.values());
  }, [searchQuery, allKnownMap, searchAnimeResults, applyAttachments]);

  // Profile selection gate
  if (!activeProfile) {
    return (
      <ProfileGate
        profiles={profiles}
        onSelectProfile={(profile) => {
          setActiveProfileId(profile.id);
          saveActiveProfileId(profile.id);
        }}
        onAddProfile={(newProfile) => {
          setProfiles((prev) => {
            const next = [...prev, newProfile];
            saveProfiles(next);
            return next;
          });
        }}
        onDeleteProfile={(id) => {
          setProfiles((prev) => {
            const next = prev.filter((p) => p.id !== id);
            saveProfiles(next);
            return next;
          });
        }}
      />
    );
  }

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div style={{ minHeight: '100vh', background: '#0b0b0f', paddingBottom: '56px' }}>
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeProfile={activeProfile}
        onSwitchProfile={() => {
          setActiveProfileId(null);
          saveActiveProfileId(null);
        }}
        onOpenAddMedia={() => setAddModalOpen(true)}
        watchlistCount={myListItems.length}
      />

      {isSearching ? (
        <main style={{ padding: '96px clamp(16px, 4vw, 48px) 32px' }}>
          <div style={{ marginBottom: '22px' }}>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.6rem' }}>
              Search results for "{searchQuery}"
            </h1>
            <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.9rem' }}>
              {searchLoading
                ? 'Searching open movies & AniList anime...'
                : `${searchResults.length} title${searchResults.length === 1 ? '' : 's'} found`}
            </p>
          </div>

          {searchResults.length === 0 && !searchLoading ? (
            <div
              style={{
                padding: '48px 24px',
                borderRadius: '12px',
                background: '#14141c',
                border: '1px solid rgba(255,255,255,0.08)',
                textAlign: 'center',
                color: '#b3b3c2',
              }}
            >
              No matching movies or anime found. Try another keyword or add your own stream.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(176px, 1fr))',
                gap: '18px',
              }}
            >
              {searchResults.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  progress={progressMap[item.id]}
                  inWatchlist={watchlistSet.has(item.id)}
                  onPlay={handlePlay}
                  onOpenDetails={setDetailItem}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              ))}
            </div>
          )}
        </main>
      ) : activeTab === 'mylist' ? (
        <main style={{ padding: '96px clamp(16px, 4vw, 48px) 32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '22px' }}>
            <Bookmark size={22} color="#e50914" />
            <h1 style={{ margin: 0, fontSize: '1.7rem' }}>
              {activeProfile.name}'s List
            </h1>
          </div>

          {myListItems.length === 0 ? (
            <div
              style={{
                padding: '56px 24px',
                borderRadius: '14px',
                background: '#14141c',
                border: '1px solid rgba(255,255,255,0.08)',
                textAlign: 'center',
              }}
            >
              <h3 style={{ margin: '0 0 8px' }}>Your watchlist is empty</h3>
              <p style={{ margin: '0 0 18px', color: '#9ca3af', fontSize: '0.92rem' }}>
                Click "+ My List" on any movie or anime to save it for later.
              </p>
              <button
                onClick={() => setActiveTab('home')}
                style={{
                  padding: '10px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#e50914',
                  color: '#ffffff',
                  fontWeight: 600,
                }}
              >
                Explore Free Titles
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(176px, 1fr))',
                gap: '18px',
              }}
            >
              {myListItems.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  progress={progressMap[item.id]}
                  inWatchlist={watchlistSet.has(item.id)}
                  onPlay={handlePlay}
                  onOpenDetails={setDetailItem}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              ))}
            </div>
          )}
        </main>
      ) : (
        <>
          <HeroBanner
            items={spotlightItems}
            activeIndex={heroIndex}
            onSelectIndex={setHeroIndex}
            onPlay={(item) => handlePlay(item)}
            onOpenDetails={setDetailItem}
            onToggleWatchlist={handleToggleWatchlist}
            isInWatchlist={(id) => watchlistSet.has(id)}
            getProgress={(id) => progressMap[id]}
          />

          {/* Genre Filter Pills */}
          <div
            className="hide-scrollbar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              overflowX: 'auto',
              padding: '4px clamp(16px, 4vw, 48px) 26px',
            }}
          >
            {GENRE_FILTERS.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  style={{
                    flex: '0 0 auto',
                    padding: '7px 15px',
                    borderRadius: '999px',
                    border: active
                      ? '1px solid #e50914'
                      : '1px solid rgba(255,255,255,0.12)',
                    background: active ? '#e50914' : 'rgba(255,255,255,0.05)',
                    color: active ? '#ffffff' : '#d1d1dc',
                    fontSize: '0.83rem',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          {animeError && (
            <div
              style={{
                margin: '0 clamp(16px, 4vw, 48px) 20px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                color: '#fcd34d',
                fontSize: '0.84rem',
              }}
            >
              {animeError}
            </div>
          )}

          {continueWatchingItems.length > 0 && activeTab === 'home' && (
            <MediaRow
              title="Continue Watching"
              subtitle={`Pick up right where ${activeProfile.name} left off`}
              items={continueWatchingItems}
              variant="continue"
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {customMedia.length > 0 && (
            <MediaRow
              title="Your Personal Library"
              subtitle="Custom MP4, HLS & Local Videos"
              items={applyAttachments(customMedia)}
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {(activeTab === 'home' || activeTab === 'anime') && (
            <MediaRow
              title="Free Open-License Animation"
              subtitle="Instant full-length HD & classic animated features"
              items={openAnimationList}
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {(activeTab === 'home' || activeTab === 'movies') && (
            <MediaRow
              title="Free Public-Domain & Open Movies"
              subtitle="Blender Open Movies, Mux HLS & Internet Archive Cinema"
              items={moviesList}
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {(activeTab === 'home' || activeTab === 'anime') && (
            <MediaRow
              title="Trending Anime (AniList)"
              subtitle="Official trailers, scores & attachable custom streams"
              items={trendingFiltered}
              loading={animeLoading}
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {(activeTab === 'home' || activeTab === 'anime') && (
            <MediaRow
              title="Top Rated Anime Classics"
              subtitle="Highest community-rated anime series & films"
              items={topAnimeFiltered}
              loading={animeLoading}
              watchlistIds={watchlistSet}
              progressMap={progressMap}
              onPlay={(item) => handlePlay(item)}
              onOpenDetails={setDetailItem}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}
        </>
      )}

      {/* Footer */}
      <footer
        style={{
          marginTop: '48px',
          padding: '28px clamp(16px, 4vw, 48px) 0',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          color: '#76768a',
          fontSize: '0.82rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: '1.3rem', color: '#e50914' }}>
            COREFLIX
          </span>
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Film size={13} /> Public-Domain & CC Movies
          </span>
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Tv size={13} /> AniList Live Anime Discovery
          </span>
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={13} /> Zero-cost Local Storage
          </span>
        </div>
        <div>
          Saved locally in your browser • No account or subscription required
        </div>
      </footer>

      {detailItem && (
        <DetailModal
          key={detailItem.id}
          item={detailItem}
          inWatchlist={watchlistSet.has(detailItem.id)}
          onClose={() => setDetailItem(null)}
          onPlay={handlePlay}
          onToggleWatchlist={handleToggleWatchlist}
          onAttachStream={handleAttachStream}
          onDeleteCustom={handleDeleteCustom}
        />
      )}

      {playerState && (
        <VideoPlayerModal
          item={playerState.item}
          episode={playerState.episode}
          initialProgress={progressMap[playerState.item.id]}
          onSaveProgress={handleSaveProgress}
          onSelectEpisode={(ep) =>
            setPlayerState((prev) => (prev ? { ...prev, episode: ep } : null))
          }
          onClose={() => setPlayerState(null)}
        />
      )}

      {addModalOpen && (
        <AddMediaModal
          onClose={() => setAddModalOpen(false)}
          onAdd={handleAddCustomMedia}
        />
      )}
    </div>
  );
};

export default App;
