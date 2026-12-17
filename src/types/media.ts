export type MediaKind = 'movie' | 'anime';

export type StreamSourceType = 'mp4' | 'hls' | 'youtube' | 'local';

export interface Episode {
  id: string;
  number: number;
  title: string;
  duration: string;
  synopsis: string;
  streamUrl: string;
  streamType: StreamSourceType;
  thumbnail?: string;
}

export interface MediaItem {
  id: string;
  title: string;
  originalTitle?: string;
  kind: MediaKind;
  year: number;
  rating: string;
  score?: number;
  duration: string;
  genres: string[];
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  streamUrl?: string;
  streamType?: StreamSourceType;
  trailerYoutubeId?: string;
  episodes?: Episode[];
  license: string;
  sourceLabel: string;
  isKidFriendly?: boolean;
  isCustom?: boolean;
  totalEpisodes?: number;
}

export interface Profile {
  id: string;
  name: string;
  avatarEmoji: string;
  avatarGradient: string;
  isKids: boolean;
}

export interface WatchProgress {
  mediaId: string;
  episodeId?: string;
  currentTime: number;
  duration: number;
  updatedAt: number;
}

export interface CustomStreamInput {
  title: string;
  kind: MediaKind;
  year: number;
  genres: string[];
  synopsis: string;
  streamUrl: string;
  streamType: StreamSourceType;
  posterUrl?: string;
  backdropUrl?: string;
  isKidFriendly?: boolean;
  /** Raw file handle for local video imports (persisted to IndexedDB, never serialized). */
  localFile?: File;
}
