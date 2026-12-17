import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Code2,
  Compass,
  Disc3,
  Headphones,
  Home,
  LayoutGrid,
  Library,
  Search,
  SlidersHorizontal,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { YuukiAudioEngine } from './audio/AudioEngine';
import { AndroidProjectDrawer } from './components/AndroidProjectDrawer';
import { VisualizerMode } from './components/AudioVisualizer';
import { BackgroundStage } from './components/BackgroundStage';
import { ExploreView } from './components/ExploreView';
import { FriendsView } from './components/FriendsView';
import { FullPlayerModal } from './components/FullPlayerModal';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { MiniPlayer } from './components/MiniPlayer';
import { NotificationGlassModal } from './components/NotificationGlassModal';
import { ProfileView } from './components/ProfileView';
import { SearchView } from './components/SearchView';
import { SettingsPanel } from './components/SettingsPanel';
import { YuukiLogo } from './components/YuukiLogo';
import { DEFAULT_TRACKS } from './data/defaultTracks';
import { useSocialSync } from './hooks/useSocialSync';
import {
  AppSettings,
  BackgroundPresetId,
  DEFAULT_SETTINGS,
  LibraryCategory,
  Playlist,
  RepeatMode,
  Track,
  UserProfile,
} from './types/music';
import { ChatTrackSnapshot, NowPlayingSnapshot } from './types/social';
import { resizeImageFileToAvatarDataUrl } from './utils/avatarResize';
import { parseAudioFileName } from './utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from './utils/glassPointer';
import {
  clearCustomBackgroundBlob,
  clearProfileMediaBlob,
  loadCustomBackgroundBlob,
  loadFavorites,
  loadPlaybackPrefs,
  loadPlaylists,
  loadProfileMediaBlob,
  loadRecent,
  loadSettings,
  loadUserProfile,
  saveCustomBackgroundBlob,
  saveFavorites,
  savePlaybackPrefs,
  savePlaylists,
  saveProfileMediaBlob,
  saveRecent,
  saveSettings,
  saveUserProfile,
} from './utils/storage';

type AppTab = 'home' | 'explore' | 'friends' | 'library' | 'search' | 'profile' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [customMediaUrl, setCustomMediaUrl] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarDataUrlForServer, setAvatarDataUrlForServer] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);

  const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [queue, setQueue] = useState<Track[]>(DEFAULT_TRACKS);
  const [currentTrackId, setCurrentTrackId] = useState<string>(DEFAULT_TRACKS[0].id);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEFAULT_TRACKS[0].duration);
  const [sharedAudioUrlForCurrent, setSharedAudioUrlForCurrent] = useState<string | undefined>(
    undefined
  );

  const initialPrefs = useMemo(() => loadPlaybackPrefs(), []);
  const [volume, setVolume] = useState<number>(initialPrefs.volume);
  const [shuffle, setShuffle] = useState<boolean>(initialPrefs.shuffle);
  const [repeat, setRepeat] = useState<RepeatMode>(initialPrefs.repeat);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecent());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());

  const [activeCategory, setActiveCategory] = useState<LibraryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isAndroidDrawerOpen, setIsAndroidDrawerOpen] = useState(false);
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [heroVisualizerMode, setHeroVisualizerMode] = useState<VisualizerMode>('waves');

  const appRootRef = useRef<HTMLDivElement | null>(null);
  const bassSmoothedRef = useRef(0);
  const engineRef = useRef<YuukiAudioEngine | null>(null);
  const queueRef = useRef<Track[]>(queue);
  const tracksRef = useRef<Track[]>(tracks);
  const currentTrackIdRef = useRef<string>(currentTrackId);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const currentTimeRef = useRef<number>(currentTime);
  const shuffleRef = useRef<boolean>(shuffle);
  const repeatRef = useRef<RepeatMode>(repeat);
  const isRemoteSyncRef = useRef<boolean>(false);

  queueRef.current = queue;
  tracksRef.current = tracks;
  currentTrackIdRef.current = currentTrackId;
  isPlayingRef.current = isPlaying;
  currentTimeRef.current = currentTime;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null,
    [tracks, currentTrackId]
  );

  const handleRemoteHostPlayback = useCallback(
    (_hostUid: string, snapshot: NowPlayingSnapshot | null) => {
      if (!snapshot || !engineRef.current) return;

      isRemoteSyncRef.current = true;
      window.setTimeout(() => {
        isRemoteSyncRef.current = false;
      }, 350);

      let targetTrack = tracksRef.current.find((t) => t.id === snapshot.trackId);
      if (!targetTrack) {
        const playableLocal = snapshot.sourceType === 'local' && Boolean(snapshot.sharedAudioUrl);
        targetTrack = {
          id: snapshot.trackId,
          title: snapshot.title,
          artist: snapshot.artist,
          album: snapshot.album || 'Sesión compartida',
          folder: '/Música/Amigos en vivo',
          duration: snapshot.duration,
          coverUrl: snapshot.coverUrl,
          sourceType: playableLocal ? 'local' : 'synth',
          synthPreset: playableLocal ? undefined : snapshot.synthPreset ?? 'nocturne',
          objectUrl: playableLocal ? snapshot.sharedAudioUrl : undefined,
          addedAt: Date.now(),
          accentColor: snapshot.accentColor || '#22D3EE',
        };
        setTracks((prev) =>
          prev.some((t) => t.id === targetTrack!.id) ? prev : [targetTrack!, ...prev]
        );
      }

      const elapsed = snapshot.isPlaying
        ? Math.max(0, (Date.now() - snapshot.updatedAtMs) / 1000)
        : 0;
      const targetPos = Math.min(snapshot.duration, snapshot.positionSec + elapsed);

      if (currentTrackIdRef.current !== targetTrack.id) {
        setCurrentTrackId(targetTrack.id);
        setDuration(targetTrack.duration);
        setCurrentTime(targetPos);
        engineRef.current.loadTrack(targetTrack, snapshot.isPlaying);
        if (targetPos > 0.35) {
          engineRef.current.seek(targetPos);
        }
        return;
      }

      if (snapshot.isPlaying && !isPlayingRef.current) {
        void engineRef.current.play();
      } else if (!snapshot.isPlaying && isPlayingRef.current) {
        engineRef.current.pause();
      }

      if (Math.abs(currentTimeRef.current - targetPos) > 1.4) {
        engineRef.current.seek(targetPos);
      }
    },
    []
  );

  const social = useSocialSync({ onRemoteHostPlayback: handleRemoteHostPlayback });

  // Open Friends tab automatically if arriving via an invite link (?addFriend=...)
  useEffect(() => {
    if (social.pendingInviteCode) {
      setActiveTab('friends');
    }
  }, [social.pendingInviteCode]);

  const publishNowPlayingToFriends = useCallback(
    async (track: Track, playing: boolean, positionSec: number) => {
      if (!social.me || social.listeningToFriendUid || isRemoteSyncRef.current) return;

      let sharedUrl: string | undefined;
      if (track.sourceType === 'local' && track.objectUrl) {
        if (track.objectUrl.startsWith('/api/social/shared-audio/')) {
          sharedUrl = track.objectUrl;
        } else {
          sharedUrl = await social.ensureSharedAudioForTrack(track.id, track.objectUrl);
        }
      }
      setSharedAudioUrlForCurrent(sharedUrl);

      social.publishPlayback({
        trackId: track.id,
        title: track.title,
        artist: track.artist,
        album: track.album,
        coverUrl: track.coverUrl,
        duration: track.duration,
        sourceType: track.sourceType,
        synthPreset: track.synthPreset,
        sharedAudioUrl: sharedUrl,
        accentColor: track.accentColor,
        isPlaying: playing,
        positionSec,
        updatedAtMs: Date.now(),
      });
    },
    [social]
  );

  // Restore persisted custom photo or MP4 video background + user avatar/banner from IndexedDB
  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    loadCustomBackgroundBlob().then((record) => {
      if (!active || !record) return;
      const url = URL.createObjectURL(record.blob);
      createdUrls.push(url);
      setCustomMediaUrl(url);
    });

    loadProfileMediaBlob('avatar').then((blob) => {
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      createdUrls.push(url);
      setAvatarUrl(url);
      if (blob instanceof File) {
        void resizeImageFileToAvatarDataUrl(blob).then((dataUrl) => {
          if (active && dataUrl) setAvatarDataUrlForServer(dataUrl);
        });
      }
    });

    loadProfileMediaBlob('banner').then((blob) => {
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      createdUrls.push(url);
      setBannerUrl(url);
    });

    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  useEffect(() => {
    saveUserProfile(profile);
  }, [profile]);

  // Persist settings & playback preferences
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    saveRecent(recentIds);
  }, [recentIds]);

  useEffect(() => {
    savePlaylists(playlists);
  }, [playlists]);

  useEffect(() => {
    savePlaybackPrefs({ volume, shuffle, repeat });
  }, [volume, shuffle, repeat]);

  const recordRecent = useCallback((trackId: string) => {
    setRecentIds((prev) => [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 30));
  }, []);

  const playTrackInternal = useCallback(
    (track: Track, autoPlay = true) => {
      setCurrentTrackId(track.id);
      setDuration(track.duration);
      setCurrentTime(0);
      recordRecent(track.id);
      engineRef.current?.loadTrack(track, autoPlay);
      void publishNowPlayingToFriends(track, autoPlay, 0);
    },
    [recordRecent, publishNowPlayingToFriends]
  );

  const handleNext = useCallback(() => {
    if (social.listeningToFriendUid) {
      social.leaveListenWithFriend();
    }
    const list = queueRef.current;
    if (list.length === 0) return;
    const currentIndex = list.findIndex((t) => t.id === currentTrackIdRef.current);

    if (repeatRef.current === 'one') {
      const current = list[currentIndex] ?? list[0];
      playTrackInternal(current, true);
      return;
    }

    let nextIndex = 0;
    if (shuffleRef.current && list.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * list.length);
      } while (nextIndex === currentIndex);
    } else {
      nextIndex = currentIndex + 1;
      if (nextIndex >= list.length) {
        if (repeatRef.current === 'off') {
          engineRef.current?.pause();
          return;
        }
        nextIndex = 0;
      }
    }

    playTrackInternal(list[nextIndex], true);
  }, [playTrackInternal, social]);

  const handlePrev = useCallback(() => {
    if (social.listeningToFriendUid) {
      social.leaveListenWithFriend();
    }
    const list = queueRef.current;
    if (list.length === 0) return;
    if (currentTime > 3) {
      engineRef.current?.seek(0);
      const curr = list.find((t) => t.id === currentTrackIdRef.current);
      if (curr) {
        void publishNowPlayingToFriends(curr, isPlayingRef.current, 0);
      }
      return;
    }
    const currentIndex = list.findIndex((t) => t.id === currentTrackIdRef.current);
    const prevIndex = currentIndex <= 0 ? list.length - 1 : currentIndex - 1;
    playTrackInternal(list[prevIndex], true);
  }, [currentTime, playTrackInternal, publishNowPlayingToFriends, social]);

  // Initialize Web Audio Engine once
  useEffect(() => {
    const engine = new YuukiAudioEngine({
      onTimeUpdate: (time, dur) => {
        setCurrentTime(time);
        if (dur > 0) setDuration(dur);
      },
      onTrackEnded: () => {
        if (!social.listeningToFriendUid) {
          handleNext();
        }
      },
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
      },
    });
    engineRef.current = engine;
    engine.setVolume(volume);
    engine.loadTrack(DEFAULT_TRACKS[0], false);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Broadcast initial playback snapshot when WebSocket connects
  useEffect(() => {
    if (social.wsConnected && currentTrack && !social.listeningToFriendUid) {
      void publishNowPlayingToFriends(currentTrack, isPlayingRef.current, currentTimeRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [social.wsConnected]);

  // Audio-reactive lighting pulse loop (writes CSS variable directly on root to avoid 60fps React re-renders)
  useEffect(() => {
    const rootEl = appRootRef.current;
    if (!isPlaying || !settings.audioReactiveGlow || !settings.animationsEnabled) {
      bassSmoothedRef.current = 0;
      rootEl?.style.setProperty('--bass-energy', '0');
      return;
    }

    let rafId = 0;
    const sample = () => {
      const energy = engineRef.current?.getBassEnergy() ?? 0;
      const next = bassSmoothedRef.current * 0.72 + energy * 0.28;
      bassSmoothedRef.current = next;
      appRootRef.current?.style.setProperty('--bass-energy', next.toFixed(3));
      rafId = requestAnimationFrame(sample);
    };
    rafId = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, settings.audioReactiveGlow, settings.animationsEnabled]);

  // Real Browser / OS MediaSession metadata sync (only when track changes)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: currentTrack.coverUrl
        ? [
            {
              src: currentTrack.coverUrl,
              sizes: '512x512',
              type: 'image/jpeg',
            },
          ]
        : [],
    });
  }, [currentTrack]);

  // MediaSession playback state sync
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [isPlaying]);

  // MediaSession position state sync
  useEffect(() => {
    if (!('mediaSession' in navigator) || duration <= 0) return;
    if (typeof navigator.mediaSession.setPositionState === 'function') {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.min(currentTime, duration),
        });
      } catch {
        // Ignore position state clamping issues
      }
    }
  }, [currentTime, duration]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.setActionHandler('play', () => {
      void engineRef.current?.play();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      engineRef.current?.pause();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      handlePrev();
    });
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      handleNext();
    });
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        engineRef.current?.seek(details.seekTime);
      }
    });
  }, [handleNext, handlePrev]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrackIdRef.current) return;
    if (social.listeningToFriendUid) {
      social.leaveListenWithFriend();
    }
    const nextPlaying = !isPlaying;
    if (isPlaying) {
      engineRef.current?.pause();
    } else {
      void engineRef.current?.play();
    }
    if (currentTrack) {
      void publishNowPlayingToFriends(currentTrack, nextPlaying, currentTimeRef.current);
    }
  }, [isPlaying, currentTrack, publishNowPlayingToFriends, social]);

  const handlePlayTrack = useCallback(
    (track: Track, contextQueue?: Track[]) => {
      if (social.listeningToFriendUid) {
        social.leaveListenWithFriend();
      }
      if (contextQueue && contextQueue.length > 0) {
        setQueue(contextQueue);
      }
      if (currentTrackIdRef.current === track.id) {
        handleTogglePlay();
      } else {
        playTrackInternal(track, true);
      }
    },
    [handleTogglePlay, playTrackInternal, social]
  );

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    engineRef.current?.setVolume(val);
  }, []);

  const handleSeek = useCallback(
    (seconds: number) => {
      if (social.listeningToFriendUid) {
        social.leaveListenWithFriend();
      }
      engineRef.current?.seek(seconds);
      if (currentTrack) {
        void publishNowPlayingToFriends(currentTrack, isPlayingRef.current, seconds);
      }
    },
    [currentTrack, publishNowPlayingToFriends, social]
  );

  const handlePlaySharedTrackFromChat = useCallback(
    (snap: ChatTrackSnapshot) => {
      if (social.listeningToFriendUid) {
        social.leaveListenWithFriend();
      }
      let target = tracksRef.current.find((t) => t.id === snap.trackId);
      if (!target) {
        const playableLocal = snap.sourceType === 'local' && Boolean(snap.sharedAudioUrl);
        target = {
          id: snap.trackId,
          title: snap.title,
          artist: snap.artist,
          album: 'Compartida en chat',
          folder: '/Música/Compartidas',
          duration: snap.duration,
          coverUrl: snap.coverUrl,
          sourceType: playableLocal ? 'local' : 'synth',
          synthPreset: playableLocal ? undefined : snap.synthPreset ?? 'nocturne',
          objectUrl: playableLocal ? snap.sharedAudioUrl : undefined,
          addedAt: Date.now(),
          accentColor: snap.accentColor,
        };
        setTracks((prev) => (prev.some((t) => t.id === target!.id) ? prev : [target!, ...prev]));
      }
      playTrackInternal(target, true);
    },
    [playTrackInternal, social]
  );

  const handleToggleFavorite = useCallback((trackId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  }, []);

  const handleToggleCurrentFavorite = useCallback(() => {
    if (currentTrackIdRef.current) {
      handleToggleFavorite(currentTrackIdRef.current);
    }
  }, [handleToggleFavorite]);

  const handleToggleShuffle = useCallback(() => {
    setShuffle((s) => !s);
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
  }, []);

  const handleOpenFullPlayer = useCallback(() => {
    setIsFullPlayerOpen(true);
  }, []);

  const handleCloseFullPlayer = useCallback(() => {
    setIsFullPlayerOpen(false);
  }, []);

  const handleSelectTrackFromQueue = useCallback(
    (track: Track) => {
      playTrackInternal(track, true);
    },
    [playTrackInternal]
  );

  const handleMoveQueueTrack = useCallback((fromIndex: number, toIndex: number) => {
    setQueue((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleCloseNotification = useCallback(() => {
    setIsNotificationOpen(false);
  }, []);

  const handleCreatePlaylist = useCallback((name: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
    };
    setPlaylists((prev) => [newPl, ...prev]);
  }, []);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
  }, []);

  const handleAddTrackToPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (pl.trackIds.includes(trackId)) return pl;
        return { ...pl, trackIds: [...pl.trackIds, trackId] };
      })
    );
  }, []);

  const handleImportAudioFiles = useCallback(
    async (fileList: FileList) => {
      const audioFiles = Array.from(fileList).filter((file) => {
        if (file.type.startsWith('audio/')) return true;
        return /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i.test(file.name);
      });

      if (audioFiles.length === 0) return;

      const importedTracks: Track[] = await Promise.all(
        audioFiles.map(
          (file, idx) =>
            new Promise<Track>((resolve) => {
              const url = URL.createObjectURL(file);
              const { title, artist } = parseAudioFileName(file.name);
              const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
              const folder =
                relPath && relPath.includes('/')
                  ? `/${relPath.split('/').slice(0, -1).join('/')}`
                  : '/Música/Dispositivo';

              const probe = new Audio();
              probe.preload = 'metadata';
              probe.src = url;

              const finish = (dur: number) => {
                resolve({
                  id: `local-${Date.now()}-${idx}-${file.name}`,
                  title,
                  artist,
                  album: folder.split('/').pop() || 'Archivos locales',
                  folder,
                  duration: Number.isFinite(dur) && dur > 0 ? dur : 180,
                  sourceType: 'local',
                  objectUrl: url,
                  fileName: file.name,
                  addedAt: Date.now(),
                  accentColor: idx % 2 === 0 ? '#22D3EE' : '#8B5CF6',
                });
              };

              probe.addEventListener('loadedmetadata', () => finish(probe.duration), { once: true });
              probe.addEventListener('error', () => finish(180), { once: true });
            })
        )
      );

      setTracks((prev) => [...importedTracks, ...prev]);
      setQueue((prev) => [...importedTracks, ...prev]);
      playTrackInternal(importedTracks[0], true);
    },
    [playTrackInternal]
  );

  const handleSelectCustomBackground = useCallback(
    async (file: File, kind: 'image' | 'video') => {
      const newUrl = URL.createObjectURL(file);
      setCustomMediaUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return newUrl;
      });

      setSettings((prev) => ({
        ...prev,
        background: {
          ...prev.background,
          type: kind,
          customMediaName: file.name,
        },
      }));

      await saveCustomBackgroundBlob({
        blob: file,
        mimeType: file.type,
        fileName: file.name,
        mediaKind: kind,
      });
    },
    []
  );

  const handleSelectVideoBackground = useCallback(
    (file: File) => {
      void handleSelectCustomBackground(file, 'video');
    },
    [handleSelectCustomBackground]
  );

  const handleSelectPresetBackground = useCallback((presetId: BackgroundPresetId) => {
    setSettings((prev) => ({
      ...prev,
      background: {
        ...prev.background,
        type: 'preset',
        presetId,
      },
    }));
  }, []);

  const handleResetDefaults = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    setCustomMediaUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    await clearCustomBackgroundBlob();
  }, []);

  const handleUpdateProfileWithSync = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      if (social.me) {
        void social.updateServerProfile({
          firstName: next.firstName,
          lastName: next.lastName,
          username: next.username,
          bio: next.bio,
        });
      }
    },
    [social]
  );

  const handleUploadProfileMedia = useCallback(
    async (file: File, kind: 'avatar' | 'banner') => {
      const nextUrl = URL.createObjectURL(file);
      if (kind === 'avatar') {
        setAvatarUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        const compactAvatar = await resizeImageFileToAvatarDataUrl(file);
        setAvatarDataUrlForServer(compactAvatar);
        if (social.me && compactAvatar) {
          void social.updateServerProfile({ avatarUrl: compactAvatar });
        }
      } else {
        setBannerUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      }
      await saveProfileMediaBlob(kind, file);
    },
    [social]
  );

  const handleClearProfileMedia = useCallback(
    async (kind: 'avatar' | 'banner') => {
      if (kind === 'avatar') {
        setAvatarUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setAvatarDataUrlForServer(null);
        if (social.me) {
          void social.updateServerProfile({ avatarUrl: null });
        }
      } else {
        setBannerUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }
      await clearProfileMediaBlob(kind);
    },
    [social]
  );

  const handleSeeAllLibrary = useCallback(() => {
    setActiveCategory('all');
    setActiveTab('library');
  }, []);

  const handleSeeAllRecent = useCallback(() => {
    setActiveCategory('recent');
    setActiveTab('library');
  }, []);

  const userInitials = `${(profile.firstName.trim()[0] ?? 'Y').toUpperCase()}${(profile.lastName.trim()[0] ?? 'S').toUpperCase()}`;

  const isCurrentFavorite = useMemo(
    () => (currentTrack ? favoriteIds.includes(currentTrack.id) : false),
    [currentTrack, favoriteIds]
  );

  const glassStyleVars = useMemo(() => {
    const appearanceVars =
      settings.appearance === 'crystal'
        ? {
            '--glass-bg': 'rgba(255, 255, 255, 0.08)',
            '--glass-bg-elevated': 'rgba(255, 255, 255, 0.12)',
          }
        : settings.appearance === 'frosted'
          ? {
              '--glass-bg': 'rgba(24, 32, 56, 0.56)',
              '--glass-bg-elevated': 'rgba(28, 38, 66, 0.68)',
            }
          : {
              '--glass-bg': 'rgba(18, 24, 44, 0.34)',
              '--glass-bg-elevated': 'rgba(24, 32, 58, 0.44)',
            };

    return {
      '--glass-blur': `${settings.background.blur}px`,
      '--glass-saturation': `${Math.max(135, settings.background.saturation + 60)}%`,
      ...appearanceVars,
    } as React.CSSProperties;
  }, [settings.appearance, settings.background.blur, settings.background.saturation]);

  return (
    <div
      ref={appRootRef}
      style={glassStyleVars}
      className={`min-h-screen relative text-slate-100 ${
        !settings.animationsEnabled ? 'animations-disabled' : ''
      }`}
    >
      {/* Active SVG Optical Refraction Filters for Liquid Glass background distortion */}
      <svg
        className="fixed w-0 h-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="yuuki-glass-refraction"
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.006 0.009"
              numOctaves="2"
              seed="11"
              result="glassWave"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="glassWave"
              scale={settings.background.refraction}
              xChannelSelector="R"
              yChannelSelector="G"
              result="refracted"
            />
            <feGaussianBlur
              in="refracted"
              stdDeviation={Math.max(0, settings.background.blur * 0.38)}
            />
          </filter>

          <filter
            id="yuuki-edge-refraction"
            x="-18%"
            y="-18%"
            width="136%"
            height="136%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.011 0.014"
              numOctaves="2"
              seed="19"
              result="edgeWave"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="edgeWave"
              scale={Math.round(settings.background.refraction * 1.6)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="edgeRefracted"
            />
            <feGaussianBlur in="edgeRefracted" stdDeviation="1.4" />
          </filter>
        </defs>
      </svg>
      {/* Persistent Photo / Silent Looping MP4 Video Background */}
      <BackgroundStage
        settings={settings}
        customMediaUrl={customMediaUrl}
      />

      {/* Foreground Glass Shell */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Bar matching reference layout: [Grid + Brand/Tagline] — [Desktop Nav] — [Bell + Profile Avatar] */}
        <header className="sticky top-0 z-30 px-4 sm:px-8 pt-3 sm:pt-4">
          <div
            onPointerMove={handleGlassPointerMove}
            onPointerLeave={handleGlassPointerLeave}
            className="max-w-7xl mx-auto liquid-glass-elevated rounded-full px-3.5 sm:px-6 h-16 flex items-center justify-between gap-4 relative"
          >
            {/* Zone 1: Quick Grid Button + Brand & Tagline */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 relative">
              <button
                type="button"
                onClick={() => setIsQuickMenuOpen((v) => !v)}
                aria-label="Menú de personalización y herramientas"
                className="liquid-glass-button h-10 w-10 rounded-2xl flex items-center justify-center text-white shrink-0"
              >
                <LayoutGrid size={18} />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
              >
                <YuukiLogo size={30} />
                <div className="min-w-0">
                  <span className="font-display font-bold tracking-tight text-sm sm:text-base text-white block leading-tight truncate">
                    YUUKI SONG
                  </span>
                  <span className="hidden sm:block text-[11px] text-white/70 truncate leading-tight">
                    {profile.bio || 'Feel the music, live the moment.'}
                  </span>
                </div>
              </button>

              {isQuickMenuOpen && (
                <div className="absolute left-0 top-14 w-60 liquid-glass-elevated rounded-3xl p-2 z-50 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('friends');
                      setIsQuickMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                  >
                    <Users size={15} className="text-emerald-300" />
                    <span>Amigos y música en vivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setIsQuickMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                  >
                    <SlidersHorizontal size={15} className="text-cyan-300" />
                    <span>Fondo, vídeo y cristal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFullPlayerOpen(true);
                      setIsQuickMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                  >
                    <Disc3 size={15} className="text-violet-300" />
                    <span>Reproductor completo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationOpen(true);
                      setIsQuickMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                  >
                    <Bell size={15} className="text-sky-300" />
                    <span>Notificación con vídeo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAndroidDrawerOpen(true);
                      setIsQuickMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                  >
                    <Code2 size={15} className="text-cyan-200" />
                    <span>Código Android 14 (.zip)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Zone 2: Clean single-line navigation links (Desktop) */}
            <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-300">
              {(
                [
                  { id: 'home', label: 'Inicio' },
                  { id: 'explore', label: 'Explorar' },
                  { id: 'friends', label: 'Amigos', badge: social.totalUnreadCount },
                  { id: 'library', label: 'Biblioteca' },
                  { id: 'search', label: 'Buscar' },
                  { id: 'profile', label: 'Perfil' },
                ] as { id: AppTab; label: string; badge?: number }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1.5 ${
                    activeTab === item.id
                      ? 'border-cyan-300 text-white'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold font-mono-tabular leading-none">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </nav>

            {/* Zone 3: Notification Bell + Profile Avatar */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsNotificationOpen(true)}
                aria-label="Abrir notificación Liquid Glass"
                className="liquid-glass-button h-10 w-10 rounded-full flex items-center justify-center text-white"
              >
                <Bell size={18} />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                aria-label={`Perfil de ${profile.firstName} ${profile.lastName}`}
                className="h-10 w-10 rounded-full overflow-hidden border border-white/40 shadow-md bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${profile.firstName} ${profile.lastName}`}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-display font-bold text-white">
                    {userInitials}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-36 lg:pb-28 space-y-6">
          {/* Global Incoming Live Listen Invite Banner */}
          {social.liveInviteBanner && (
            <div className="liquid-glass-elevated rounded-3xl p-4 border border-cyan-300/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-cyan-500/25 border border-cyan-300/35 flex items-center justify-center shrink-0">
                  <Headphones size={18} className="text-cyan-200" />
                </div>
                <p className="text-xs sm:text-sm text-white truncate">
                  <strong>{social.liveInviteBanner.fromUser.firstName}</strong> te invita a escuchar{' '}
                  <strong>{social.liveInviteBanner.message.trackSnapshot?.title ?? 'música'}</strong> juntos en tiempo real.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => social.joinListenWithFriend(social.liveInviteBanner!.fromUser.uid)}
                  className="liquid-glass-button min-h-[38px] px-4 rounded-full text-xs font-semibold text-cyan-100"
                >
                  Unirse ahora
                </button>
                <button
                  type="button"
                  onClick={() => social.setLiveInviteBanner(null)}
                  aria-label="Cerrar invitación"
                  className="min-h-[38px] min-w-[38px] rounded-full hover:bg-white/10 text-white/70 flex items-center justify-center"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {/* Global Active Listen-Together Status Strip (outside Friends tab) */}
          {social.listeningFriend && activeTab !== 'friends' && (
            <div className="liquid-glass rounded-3xl px-4 py-3 border border-cyan-300/35 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Headphones size={16} className="text-cyan-300 shrink-0" />
                <p className="text-xs sm:text-sm text-white truncate">
                  Escuchando en vivo con <strong>{social.listeningFriend.firstName}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('friends')}
                  className="text-xs text-cyan-200 hover:underline whitespace-nowrap"
                >
                  Abrir chat
                </button>
                <button
                  type="button"
                  onClick={social.leaveListenWithFriend}
                  className="liquid-glass-button min-h-[34px] px-3 rounded-full text-xs font-semibold text-white whitespace-nowrap"
                >
                  Salir
                </button>
              </div>
            </div>
          )}

          {activeTab === 'home' && (
            <HomeView
              tracks={tracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              shuffle={shuffle}
              repeat={repeat}
              favoriteIds={favoriteIds}
              recentIds={recentIds}
              playlists={playlists}
              settings={settings}
              engine={engineRef.current}
              heroVisualizerMode={heroVisualizerMode}
              onChangeHeroVisualizerMode={setHeroVisualizerMode}
              onPlayTrack={handlePlayTrack}
              onTogglePlay={handleTogglePlay}
              onPrev={handlePrev}
              onNext={handleNext}
              onSeek={handleSeek}
              onVolumeChange={handleVolumeChange}
              onToggleShuffle={handleToggleShuffle}
              onCycleRepeat={handleCycleRepeat}
              onToggleFavorite={handleToggleFavorite}
              onAddTrackToPlaylist={handleAddTrackToPlaylist}
              onOpenFullPlayer={handleOpenFullPlayer}
              onSeeAllLibrary={handleSeeAllLibrary}
              onSeeAllRecent={handleSeeAllRecent}
            />
          )}

          {activeTab === 'explore' && (
            <ExploreView
              tracks={tracks}
              playlists={playlists}
              isPlaying={isPlaying}
              settings={settings}
              engine={engineRef.current}
              visualizerMode={heroVisualizerMode}
              onChangeVisualizerMode={setHeroVisualizerMode}
              onPlayTrack={handlePlayTrack}
              onOpenFullPlayer={handleOpenFullPlayer}
            />
          )}

          {activeTab === 'friends' && (
            <FriendsView
              profile={profile}
              avatarDataUrlForServer={avatarDataUrlForServer}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              me={social.me}
              authLoading={social.authLoading}
              friends={social.friends}
              incomingRequests={social.incomingRequests}
              outgoingRequests={social.outgoingRequests}
              listeners={social.listeners}
              activeChatFriendUid={social.activeChatFriendUid}
              messagesByFriend={social.messagesByFriend}
              typingByFriend={social.typingByFriend}
              listeningToFriendUid={social.listeningToFriendUid}
              pendingInviteCode={social.pendingInviteCode}
              onClearPendingInvite={() => social.setPendingInviteCode(null)}
              onRegister={social.register}
              onLogin={social.login}
              onLogout={social.logout}
              onSearchUsers={social.searchUsers}
              onSendFriendRequest={social.sendFriendRequest}
              onRespondFriendRequest={social.respondToFriendRequest}
              onRemoveFriend={social.removeFriend}
              onOpenChat={social.openChatWithFriend}
              onSendMessage={social.sendChatMessage}
              onSendTyping={social.sendTypingStatus}
              onToggleBroadcast={social.toggleBroadcastPlayback}
              onJoinListen={social.joinListenWithFriend}
              onLeaveListen={social.leaveListenWithFriend}
              onInviteToListen={social.inviteFriendToListen}
              onPlaySharedTrack={handlePlaySharedTrackFromChat}
              sharedAudioUrlForCurrentTrack={sharedAudioUrlForCurrent}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              tracks={tracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              favoriteIds={favoriteIds}
              recentIds={recentIds}
              playlists={playlists}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              onCategoryChange={setActiveCategory}
              onSearchChange={setSearchQuery}
              onPlayTrack={handlePlayTrack}
              onTogglePlay={handleTogglePlay}
              onOpenFullPlayer={handleOpenFullPlayer}
              onOpenSettings={() => setActiveTab('settings')}
              onToggleFavorite={handleToggleFavorite}
              onCreatePlaylist={handleCreatePlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onImportAudioFiles={handleImportAudioFiles}
            />
          )}

          {activeTab === 'search' && (
            <SearchView
              tracks={tracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favoriteIds={favoriteIds}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onPlayTrack={handlePlayTrack}
              onToggleFavorite={handleToggleFavorite}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              avatarUrl={avatarUrl}
              bannerUrl={bannerUrl}
              trackCount={tracks.length}
              favoriteCount={favoriteIds.length}
              playlistCount={playlists.length}
              onUpdateProfile={handleUpdateProfileWithSync}
              onUploadProfileMedia={(file, kind) => void handleUploadProfileMedia(file, kind)}
              onClearProfileMedia={(kind) => void handleClearProfileMedia(kind)}
              onOpenSettings={() => setActiveTab('settings')}
              onOpenNotifications={() => setIsNotificationOpen(true)}
              onOpenAndroidDrawer={() => setIsAndroidDrawerOpen(true)}
              onOpenFriends={() => setActiveTab('friends')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              settings={settings}
              onUpdateSettings={setSettings}
              onSelectCustomBackground={handleSelectCustomBackground}
              onSelectPresetBackground={handleSelectPresetBackground}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>

        {/* Floating Mini-Player */}
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          isFavorite={isCurrentFavorite}
          onTogglePlay={handleTogglePlay}
          onNext={handleNext}
          onToggleFavorite={handleToggleCurrentFavorite}
          onExpand={handleOpenFullPlayer}
        />

        {/* Mobile Bottom Thumb Navigation (6 tabs including Amigos) */}
        <nav
          aria-label="Navegación móvil"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 liquid-glass border-t border-white/20 grid grid-cols-6 items-center px-1"
        >
          {(
            [
              { id: 'home', label: 'Inicio', icon: <Home size={17} /> },
              { id: 'explore', label: 'Explorar', icon: <Compass size={17} /> },
              {
                id: 'friends',
                label: 'Amigos',
                icon: <Users size={17} />,
                badge: social.totalUnreadCount,
              },
              { id: 'library', label: 'Biblioteca', icon: <Library size={17} /> },
              { id: 'search', label: 'Buscar', icon: <Search size={17} /> },
              { id: 'profile', label: 'Perfil', icon: <UserRound size={17} /> },
            ] as { id: AppTab; label: string; icon: React.ReactNode; badge?: number }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[46px] rounded-2xl mx-0.5 transition-all ${
                  active
                    ? 'bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'text-slate-200/85 hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="truncate max-w-full px-0.5">{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-cyan-400" />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Full-Screen Morphing Liquid Glass Player */}
      <FullPlayerModal
        isOpen={isFullPlayerOpen}
        track={currentTrack}
        queue={queue}
        isPlaying={isPlaying}
        currentTime={isFullPlayerOpen ? currentTime : 0}
        duration={duration}
        volume={volume}
        shuffle={shuffle}
        repeat={repeat}
        isFavorite={isCurrentFavorite}
        playlists={playlists}
        settings={settings}
        engine={engineRef.current}
        onClose={handleCloseFullPlayer}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleShuffle={handleToggleShuffle}
        onCycleRepeat={handleCycleRepeat}
        onToggleFavorite={handleToggleCurrentFavorite}
        onAddTrackToPlaylist={handleAddTrackToPlaylist}
        onSelectTrack={handleSelectTrackFromQueue}
        onMoveQueueTrack={handleMoveQueueTrack}
      />

      {/* Liquid Glass Lockscreen & Notification Shade with Live Video */}
      <NotificationGlassModal
        isOpen={isNotificationOpen}
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={isNotificationOpen ? currentTime : 0}
        duration={duration}
        shuffle={shuffle}
        repeat={repeat}
        settings={settings}
        onClose={handleCloseNotification}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onToggleShuffle={handleToggleShuffle}
        onCycleRepeat={handleCycleRepeat}
        onSelectVideoBackground={handleSelectVideoBackground}
      />

      {/* Android 14 Kotlin / Jetpack Compose Source & ZIP Export */}
      <AndroidProjectDrawer
        isOpen={isAndroidDrawerOpen}
        onClose={() => setIsAndroidDrawerOpen(false)}
      />
    </div>
  );
}
