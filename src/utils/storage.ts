import {
  AppSettings,
  DEFAULT_SETTINGS,
  DEFAULT_USER_PROFILE,
  Playlist,
  RepeatMode,
  UserProfile,
} from '../types/music';

const SETTINGS_KEY = 'yuuki_song_settings_v1';
const FAVORITES_KEY = 'yuuki_song_favorites_v1';
const RECENT_KEY = 'yuuki_song_recent_v1';
const PLAYLISTS_KEY = 'yuuki_song_playlists_v1';
const PLAYBACK_PREFS_KEY = 'yuuki_song_playback_prefs_v1';
const PROFILE_KEY = 'yuuki_song_profile_v1';

const DB_NAME = 'yuuki_song_media_db';
const STORE_NAME = 'custom_backgrounds';
const PROFILE_STORE_NAME = 'user_profile_media';
const BG_RECORD_KEY = 'active_background';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      background: {
        ...DEFAULT_SETTINGS.background,
        ...(parsed.background ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : ['track-nocturne', 'track-turquoise'];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : ['track-nocturne', 'track-horizon'];
  } catch {
    return [];
  }
}

export function saveRecent(ids: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(PLAYLISTS_KEY);
    if (raw) return JSON.parse(raw) as Playlist[];
    return [
      {
        id: 'pl-midnight-glass',
        name: 'Cristal Nocturno',
        trackIds: ['track-nocturne', 'track-turquoise', 'track-velvet'],
        createdAt: Date.now() - 86400000,
      },
      {
        id: 'pl-aurora-focus',
        name: 'Sesión Aurora',
        trackIds: ['track-horizon', 'track-luminous', 'track-prism'],
        createdAt: Date.now() - 43200000,
      },
    ];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
  } catch {
    // Ignore storage errors
  }
}

export interface PlaybackPrefs {
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
}

export function loadPlaybackPrefs(): PlaybackPrefs {
  try {
    const raw = localStorage.getItem(PLAYBACK_PREFS_KEY);
    if (!raw) return { volume: 0.78, shuffle: false, repeat: 'all' };
    return {
      volume: 0.78,
      shuffle: false,
      repeat: 'all',
      ...(JSON.parse(raw) as Partial<PlaybackPrefs>),
    };
  } catch {
    return { volume: 0.78, shuffle: false, repeat: 'all' };
  }
}

export function savePlaybackPrefs(prefs: PlaybackPrefs): void {
  try {
    localStorage.setItem(PLAYBACK_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(PROFILE_STORE_NAME)) {
        db.createObjectStore(PROFILE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    return {
      ...DEFAULT_USER_PROFILE,
      ...(JSON.parse(raw) as Partial<UserProfile>),
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export async function saveProfileMediaBlob(
  kind: 'avatar' | 'banner',
  blob: Blob
): Promise<void> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PROFILE_STORE_NAME, 'readwrite');
    tx.objectStore(PROFILE_STORE_NAME).put(blob, kind);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadProfileMediaBlob(kind: 'avatar' | 'banner'): Promise<Blob | null> {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PROFILE_STORE_NAME, 'readonly');
      const req = tx.objectStore(PROFILE_STORE_NAME).get(kind);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearProfileMediaBlob(kind: 'avatar' | 'banner'): Promise<void> {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PROFILE_STORE_NAME, 'readwrite');
      tx.objectStore(PROFILE_STORE_NAME).delete(kind);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export interface StoredMediaBlob {
  blob: Blob;
  mimeType: string;
  fileName: string;
  mediaKind: 'image' | 'video';
}

export async function saveCustomBackgroundBlob(record: StoredMediaBlob): Promise<void> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record, BG_RECORD_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCustomBackgroundBlob(): Promise<StoredMediaBlob | null> {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(BG_RECORD_KEY);
      req.onsuccess = () => resolve((req.result as StoredMediaBlob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearCustomBackgroundBlob(): Promise<void> {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(BG_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
