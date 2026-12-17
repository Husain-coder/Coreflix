import { CustomStreamInput, MediaItem, Profile, WatchProgress } from '../types/media';

const STORAGE_KEYS = {
  profiles: 'coreflix.profiles.v1',
  activeProfileId: 'coreflix.activeProfileId.v1',
  watchlist: 'coreflix.watchlist.v1',
  progress: 'coreflix.progress.v1',
  customMedia: 'coreflix.customMedia.v1',
  attachedStreams: 'coreflix.attachedStreams.v1',
} as const;

export const DEFAULT_PROFILES: Profile[] = [
  {
    id: 'profile-main',
    name: 'Viewer',
    avatarEmoji: '🎬',
    avatarGradient: 'linear-gradient(135deg, #e50914 0%, #831010 100%)',
    isKids: false,
  },
  {
    id: 'profile-anime',
    name: 'Otaku',
    avatarEmoji: '⚡',
    avatarGradient: 'linear-gradient(135deg, #7c3aed 0%, #312e81 100%)',
    isKids: false,
  },
  {
    id: 'profile-kids',
    name: 'Kids',
    avatarEmoji: '🌟',
    avatarGradient: 'linear-gradient(135deg, #06b6d4 0%, #0f766e 100%)',
    isKids: true,
  },
];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadProfiles(): Profile[] {
  const saved = safeParse<Profile[]>(localStorage.getItem(STORAGE_KEYS.profiles), []);
  return saved.length > 0 ? saved : DEFAULT_PROFILES;
}

export function saveProfiles(profiles: Profile[]): void {
  localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
}

export function loadActiveProfileId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.activeProfileId);
}

export function saveActiveProfileId(profileId: string | null): void {
  if (profileId) {
    localStorage.setItem(STORAGE_KEYS.activeProfileId, profileId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.activeProfileId);
  }
}

export function loadWatchlist(profileId: string): string[] {
  const all = safeParse<Record<string, string[]>>(
    localStorage.getItem(STORAGE_KEYS.watchlist),
    {},
  );
  return all[profileId] ?? [];
}

export function saveWatchlist(profileId: string, ids: string[]): void {
  const all = safeParse<Record<string, string[]>>(
    localStorage.getItem(STORAGE_KEYS.watchlist),
    {},
  );
  all[profileId] = ids;
  localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(all));
}

export function loadAllProgress(profileId: string): Record<string, WatchProgress> {
  const all = safeParse<Record<string, Record<string, WatchProgress>>>(
    localStorage.getItem(STORAGE_KEYS.progress),
    {},
  );
  return all[profileId] ?? {};
}

export function saveProgressItem(profileId: string, entry: WatchProgress): void {
  const all = safeParse<Record<string, Record<string, WatchProgress>>>(
    localStorage.getItem(STORAGE_KEYS.progress),
    {},
  );
  if (!all[profileId]) {
    all[profileId] = {};
  }
  all[profileId][entry.mediaId] = entry;
  localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(all));
}

export function removeProgressItem(profileId: string, mediaId: string): void {
  const all = safeParse<Record<string, Record<string, WatchProgress>>>(
    localStorage.getItem(STORAGE_KEYS.progress),
    {},
  );
  if (all[profileId]) {
    delete all[profileId][mediaId];
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(all));
  }
}

const LOCAL_FILES_DB = 'coreflix-local-files';
const LOCAL_FILES_STORE = 'files';

function openLocalFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(LOCAL_FILES_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOCAL_FILES_STORE)) {
        db.createObjectStore(LOCAL_FILES_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalFileBlob(mediaId: string, file: Blob): Promise<void> {
  const db = await openLocalFilesDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(LOCAL_FILES_STORE, 'readwrite');
      tx.objectStore(LOCAL_FILES_STORE).put(file, mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadLocalFileBlob(mediaId: string): Promise<Blob | undefined> {
  const db = await openLocalFilesDb();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(LOCAL_FILES_STORE, 'readonly');
      const request = tx.objectStore(LOCAL_FILES_STORE).get(mediaId);
      request.onsuccess = () => resolve(request.result as Blob | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteLocalFileBlob(mediaId: string): Promise<void> {
  try {
    const db = await openLocalFilesDb();
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(LOCAL_FILES_STORE, 'readwrite');
        tx.objectStore(LOCAL_FILES_STORE).delete(mediaId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } finally {
      db.close();
    }
  } catch {
    // IndexedDB unavailable — nothing to clean up.
  }
}

export function loadCustomMedia(): MediaItem[] {
  const items = safeParse<MediaItem[]>(
    localStorage.getItem(STORAGE_KEYS.customMedia),
    [],
  );
  return items
    .filter((item) => Boolean(item && item.id))
    .map((item) =>
      // Revoked blob URLs from a previous session are useless until rehydrated.
      item.streamType === 'local' ? { ...item, streamUrl: '' } : item,
    );
}

export function saveCustomMedia(items: MediaItem[]): void {
  const persistable = items.map((item) =>
    item.streamType === 'local' ? { ...item, streamUrl: '' } : item,
  );
  localStorage.setItem(STORAGE_KEYS.customMedia, JSON.stringify(persistable));
}

export function createCustomMediaItem(input: CustomStreamInput): MediaItem {
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    title: input.title.trim(),
    kind: input.kind,
    year: input.year || new Date().getFullYear(),
    rating: input.isKidFriendly ? 'PG' : 'NR',
    duration: input.streamType === 'local' ? 'Local File' : 'Stream',
    genres: input.genres.length > 0 ? input.genres : ['Custom'],
    synopsis:
      input.synopsis.trim() ||
      'Added to your personal CoreFlix library for instant playback.',
    posterUrl: input.posterUrl?.trim() || '',
    backdropUrl: input.backdropUrl?.trim() || input.posterUrl?.trim() || '',
    streamUrl: input.streamUrl.trim(),
    streamType: input.streamType,
    license: input.streamType === 'local' ? 'Local Device File' : 'User Stream URL',
    sourceLabel: input.streamType === 'local' ? 'Local Video' : 'Custom Stream',
    isKidFriendly: Boolean(input.isKidFriendly),
    isCustom: true,
  };
}

export interface AttachedStream {
  streamUrl: string;
  streamType: 'mp4' | 'hls';
}

export function loadAttachedStreams(): Record<string, AttachedStream> {
  return safeParse<Record<string, AttachedStream>>(
    localStorage.getItem(STORAGE_KEYS.attachedStreams),
    {},
  );
}

export function saveAttachedStream(mediaId: string, stream: AttachedStream): void {
  const all = loadAttachedStreams();
  all[mediaId] = stream;
  localStorage.setItem(STORAGE_KEYS.attachedStreams, JSON.stringify(all));
}
