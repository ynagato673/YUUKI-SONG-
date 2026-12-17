import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Disc3,
  FolderOpen,
  Heart,
  Menu,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { LibraryCategory, Playlist, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { TrackArtwork } from './TrackArtwork';

interface LibraryViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  favoriteIds: string[];
  recentIds: string[];
  playlists: Playlist[];
  activeCategory: LibraryCategory;
  searchQuery: string;
  onCategoryChange: (cat: LibraryCategory) => void;
  onSearchChange: (q: string) => void;
  onPlayTrack: (track: Track, contextQueue?: Track[]) => void;
  onTogglePlay: () => void;
  onOpenFullPlayer: () => void;
  onOpenSettings: () => void;
  onToggleFavorite: (trackId: string) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onImportAudioFiles: (files: FileList) => void;
}

const HERO_BACKDROP = '/src/assets/images/yuuki_sakura_hero_1797496832153.jpg';
const SAKURA_COVER_FALLBACK = '/src/assets/images/sakura_dream_cover_1797496832654.jpg';
const PLAYLIST_COVERS = [
  '/src/assets/images/playlist_anime_vibes_1797496831708.jpg',
  '/src/assets/images/playlist_good_vibes_1797496832846.jpg',
  '/src/assets/images/playlist_mis_favoritas_1797496831312.jpg',
];

const CATEGORY_TABS: { id: LibraryCategory; label: string }[] = [
  { id: 'all', label: 'Canciones' },
  { id: 'albums', label: 'Álbumes' },
  { id: 'artists', label: 'Artistas' },
  { id: 'folders', label: 'Carpetas' },
  { id: 'favorites', label: 'Favoritos' },
  { id: 'playlists', label: 'Listas' },
  { id: 'recent', label: 'Recientes' },
];

export const LibraryView: React.FC<LibraryViewProps> = React.memo(({
  tracks,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  favoriteIds,
  recentIds,
  playlists,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onPlayTrack,
  onTogglePlay,
  onOpenFullPlayer,
  onOpenSettings,
  onToggleFavorite,
  onCreatePlaylist,
  onDeletePlaylist,
  onImportAudioFiles,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listSectionRef = useRef<HTMLDivElement | null>(null);

  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [heroMenuOpen, setHeroMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredAllTracks = useMemo(() => {
    if (!normalizedQuery) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.artist.toLowerCase().includes(normalizedQuery) ||
        t.album.toLowerCase().includes(normalizedQuery) ||
        t.folder.toLowerCase().includes(normalizedQuery)
    );
  }, [tracks, normalizedQuery]);

  const artistGroups = useMemo(() => {
    const map = new Map<string, Track[]>();
    filteredAllTracks.forEach((t) => {
      const list = map.get(t.artist) ?? [];
      list.push(t);
      map.set(t.artist, list);
    });
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  }, [filteredAllTracks]);

  const albumGroups = useMemo(() => {
    const map = new Map<string, Track[]>();
    filteredAllTracks.forEach((t) => {
      const list = map.get(t.album) ?? [];
      list.push(t);
      map.set(t.album, list);
    });
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  }, [filteredAllTracks]);

  const folderGroups = useMemo(() => {
    const map = new Map<string, Track[]>();
    filteredAllTracks.forEach((t) => {
      const list = map.get(t.folder) ?? [];
      list.push(t);
      map.set(t.folder, list);
    });
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  }, [filteredAllTracks]);

  const favoriteTracks = useMemo(() => {
    const favSet = new Set(favoriteIds);
    return filteredAllTracks.filter((t) => favSet.has(t.id));
  }, [filteredAllTracks, favoriteIds]);

  const recentTracks = useMemo(() => {
    const byId = new Map(filteredAllTracks.map((t) => [t.id, t]));
    return recentIds.map((id) => byId.get(id)).filter((t): t is Track => Boolean(t));
  }, [filteredAllTracks, recentIds]);

  const totalAlbumsCount = useMemo(() => new Set(tracks.map((t) => t.album)).size, [tracks]);
  const totalArtistsCount = useMemo(() => new Set(tracks.map((t) => t.artist)).size, [tracks]);
  const totalFoldersCount = useMemo(() => new Set(tracks.map((t) => t.folder)).size, [tracks]);

  const handleTabClick = (cat: LibraryCategory, scrollToList = false) => {
    onCategoryChange(cat);
    setSelectedGroup(null);
    setSelectedPlaylistId(null);
    if (scrollToList) {
      window.setTimeout(() => {
        listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  // Showcase 3 cards under "Favoritos" matching reference screenshot:
  // 1) Mis Favoritas, 2) First Playlist, 3) Second Playlist
  const showcaseCards = useMemo(() => {
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    const cards: {
      id: string;
      title: string;
      countLabel: string;
      image: string;
      action: () => void;
      playFirst: () => void;
      deletablePlaylistId?: string;
    }[] = [
      {
        id: 'favorites-card',
        title: 'Mis Favoritas',
        countLabel: `Playlist · ${favoriteIds.length} ${favoriteIds.length === 1 ? 'canción' : 'canciones'}`,
        image: '/src/assets/images/playlist_mis_favoritas_1797496831312.jpg',
        action: () => handleTabClick('favorites', true),
        playFirst: () => {
          const favList = tracks.filter((t) => favoriteIds.includes(t.id));
          if (favList.length > 0) onPlayTrack(favList[0], favList);
          else handleTabClick('favorites', true);
        },
      },
    ];

    playlists.slice(0, 2).forEach((pl, index) => {
      const plTracks = pl.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is Track => Boolean(t));
      cards.push({
        id: pl.id,
        title: pl.name,
        countLabel: `Playlist · ${pl.trackIds.length} ${pl.trackIds.length === 1 ? 'canción' : 'canciones'}`,
        image: PLAYLIST_COVERS[index % PLAYLIST_COVERS.length],
        action: () => {
          onCategoryChange('playlists');
          setSelectedGroup(null);
          setSelectedPlaylistId(pl.id);
          window.setTimeout(() => {
            listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        },
        playFirst: () => {
          if (plTracks.length > 0) onPlayTrack(plTracks[0], plTracks);
          else {
            onCategoryChange('playlists');
            setSelectedPlaylistId(pl.id);
          }
        },
        deletablePlaylistId: pl.id,
      });
    });

    return cards;
  }, [tracks, favoriteIds, playlists, onCategoryChange, onPlayTrack]);

  const renderTrackList = (list: Track[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <div className="liquid-glass rounded-3xl p-10 text-center space-y-2">
          <Music2 size={28} className="mx-auto text-violet-300" />
          <p className="text-sm font-medium text-slate-200">{emptyMessage}</p>
          <p className="text-xs text-slate-400">
            Puedes añadir archivos MP3, WAV, FLAC u OGG directamente desde tu dispositivo.
          </p>
        </div>
      );
    }

    return (
      <div className="liquid-glass rounded-[28px] overflow-hidden divide-y divide-white/[0.07]">
        {list.map((track, idx) => {
          const isActive = currentTrack?.id === track.id;
          const isFav = favoriteIds.includes(track.id);

          return (
            <div
              key={track.id}
              onClick={() => onPlayTrack(track, list)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPlayTrack(track, list);
                }
              }}
              className={`group flex items-center gap-3.5 px-4 sm:px-6 py-3.5 cursor-pointer transition-colors min-h-[64px] ${
                isActive ? 'bg-white/[0.11]' : 'hover:bg-white/[0.05]'
              }`}
            >
              <span className="hidden sm:inline-block w-6 text-xs font-mono-tabular text-slate-400 shrink-0">
                {(idx + 1).toString().padStart(2, '0')}
              </span>

              <div className="relative h-12 w-12 rounded-2xl overflow-hidden shrink-0 border border-white/15">
                <TrackArtwork
                  src={track.coverUrl}
                  alt={track.title}
                  accentColor={track.accentColor}
                  className="h-full w-full"
                  iconSize={20}
                />
                <div
                  className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {isActive && isPlaying ? (
                    <Pause size={18} className="text-violet-300" />
                  ) : (
                    <Play size={18} className="text-white translate-x-0.5" />
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold truncate ${
                    isActive ? 'text-violet-200' : 'text-white'
                  }`}
                >
                  {track.title}
                </p>
                <p className="text-xs text-slate-300/75 truncate mt-0.5">
                  {track.artist} · {track.album}
                </p>
              </div>

              <div
                className="flex items-center gap-2 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-xs font-mono-tabular text-slate-300/75 mr-1">
                  {formatTime(track.duration)}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.id)}
                  aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                >
                  <Heart
                    size={17}
                    className={isFav ? 'fill-violet-300 text-violet-300' : 'text-slate-400'}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderGroupCards = (
    groups: { name: string; items: Track[] }[],
    kindLabel: string,
    icon: React.ReactNode
  ) => {
    if (selectedGroup) {
      const found = groups.find((g) => g.name === selectedGroup);
      const items = found?.items ?? [];
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSelectedGroup(null)}
              className="liquid-glass-button px-4 py-2 rounded-xl text-xs font-medium text-white whitespace-nowrap shrink-0"
            >
              Volver a {kindLabel}
            </button>
            <p className="text-sm font-medium text-slate-200 truncate pl-4">
              {selectedGroup} · {items.length} pistas
            </p>
          </div>
          {renderTrackList(items, `No hay canciones en ${selectedGroup}`)}
        </div>
      );
    }

    if (groups.length === 0) {
      return (
        <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-slate-300">
          No se encontraron {kindLabel.toLowerCase()} para tu búsqueda.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map((group) => {
          const leadTrack = group.items[0];
          return (
            <button
              key={group.name}
              type="button"
              onClick={() => setSelectedGroup(group.name)}
              className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-4 text-left hover:border-white/30 transition-all min-h-[84px]"
            >
              <div className="h-14 w-14 rounded-2xl overflow-hidden shrink-0 border border-white/15 relative">
                {leadTrack?.coverUrl ? (
                  <TrackArtwork
                    src={leadTrack.coverUrl}
                    alt={group.name}
                    accentColor={leadTrack.accentColor}
                    className="h-full w-full"
                    iconSize={22}
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-white/5 text-violet-300">
                    {icon}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{group.name}</p>
                <p className="text-xs text-slate-300/75 mt-1 font-mono-tabular">
                  {group.items.length} {group.items.length === 1 ? 'canción' : 'canciones'}
                </p>
              </div>
              <ChevronRight size={18} className="text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>
    );
  };

  const renderPlaylists = () => {
    if (selectedPlaylistId) {
      const playlist = playlists.find((p) => p.id === selectedPlaylistId);
      const trackMap = new Map(tracks.map((t) => [t.id, t]));
      const items = (playlist?.trackIds ?? [])
        .map((id) => trackMap.get(id))
        .filter((t): t is Track => Boolean(t));

      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedPlaylistId(null)}
              className="liquid-glass-button px-4 py-2 rounded-xl text-xs font-medium text-white whitespace-nowrap shrink-0"
            >
              Volver a listas
            </button>
            <p className="text-sm font-semibold text-white truncate">
              {playlist?.name} · {items.length} pistas
            </p>
          </div>
          {renderTrackList(
            items,
            'Esta lista está vacía. Abre cualquier canción en el reproductor y pulsa + para añadirla.'
          )}
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newPlaylistName.trim()) {
              onCreatePlaylist(newPlaylistName.trim());
              setNewPlaylistName('');
            }
          }}
          className="liquid-glass rounded-2xl p-3 flex items-center gap-3"
        >
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder="Nombre de la nueva lista de reproducción..."
            className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            className="liquid-glass-button px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus size={15} />
            Crear lista
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((pl, idx) => (
            <div
              key={pl.id}
              className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => setSelectedPlaylistId(pl.id)}
                className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
              >
                <div className="h-12 w-12 rounded-2xl overflow-hidden border border-white/20 shrink-0 relative">
                  <img
                    src={PLAYLIST_COVERS[idx % PLAYLIST_COVERS.length]}
                    alt={pl.name}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-slate-300/75 font-mono-tabular mt-0.5">
                    {pl.trackIds.length} pistas
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onDeletePlaylist(pl.id)}
                aria-label={`Eliminar lista ${pl.name}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-300 hover:bg-white/10 transition-colors shrink-0"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="space-y-7">
      {/* Hidden local file & directory inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportAudioFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        accept="audio/*"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportAudioFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* 1. Atmospheric Sakura Liquid Glass Hero + Capsule Now Playing Bar */}
      <div
        onPointerMove={handleGlassPointerMove}
        onPointerLeave={handleGlassPointerLeave}
        className="relative rounded-[34px] overflow-hidden border border-white/15 shadow-[0_28px_70px_-14px_rgba(12,6,34,0.85)] min-h-[295px] sm:min-h-[330px] flex flex-col justify-between p-5 sm:p-7"
      >
        {/* Background Sakura Artwork with Contrast Scrim */}
        <img
          src={HERO_BACKDROP}
          alt="Ilustración Yuuki Song Sakura"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-center pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e0824]/92 via-[#180d3a]/58 to-[#12092e]/30 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080518]/92 via-transparent to-[#0b071e]/45 pointer-events-none" />

        {/* Hero Top Utility Icons (Menu / Search / Settings) matching screenshot */}
        <div className="relative z-20 flex items-center justify-between">
          <div className="relative">
            <button
              type="button"
              onClick={() => setHeroMenuOpen((v) => !v)}
              aria-label="Opciones de importación de música"
              className="liquid-glass-button h-11 w-11 rounded-full flex items-center justify-center text-white"
            >
              <Menu size={19} />
            </button>

            {heroMenuOpen && (
              <div className="absolute left-0 top-13 w-56 liquid-glass-elevated rounded-3xl p-2 z-30 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setHeroMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                >
                  <Upload size={15} className="text-violet-300" />
                  <span>Añadir música local</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroMenuOpen(false);
                    folderInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-white hover:bg-white/15"
                >
                  <FolderOpen size={15} className="text-cyan-300" />
                  <span>Escanear carpeta</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                window.setTimeout(() => searchInputRef.current?.focus(), 60);
              }}
              aria-label="Buscar en tu biblioteca"
              className="liquid-glass-button h-11 w-11 rounded-full flex items-center justify-center text-white"
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Ajustes de cristal y fondo"
              className="liquid-glass-button h-11 w-11 rounded-full flex items-center justify-center text-white"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>

        {/* Hero Brand Lockup (Waveform Bars + YUUKI SONG + Tagline) */}
        <div className="relative z-10 my-5 sm:my-6 max-w-md space-y-2">
          <div className="flex items-end gap-1.5 h-6" aria-hidden="true">
            <span className="w-1.5 h-2.5 rounded-full bg-violet-400" />
            <span className="w-1.5 h-4.5 rounded-full bg-violet-300" />
            <span className="w-1.5 h-6 rounded-full bg-fuchsia-300" />
            <span className="w-1.5 h-4 rounded-full bg-violet-300" />
            <span className="w-1.5 h-2.5 rounded-full bg-violet-400" />
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-[0.06em] text-white leading-none drop-shadow-md">
            YUUKI SONG
          </h1>
          <p className="text-xs sm:text-sm text-white/85">
            Escucha · Disfruta · Vive la música
          </p>
        </div>

        {/* Embedded Liquid Glass Capsule Now Playing Bar */}
        {currentTrack && (
          <div
            onClick={onOpenFullPlayer}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenFullPlayer();
              }
            }}
            className="relative z-10 liquid-glass-elevated rounded-full px-3.5 sm:px-5 py-2.5 flex items-center gap-3.5 cursor-pointer hover:border-white/30 transition-all"
          >
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl overflow-hidden shrink-0 border border-white/25 shadow-lg">
              <TrackArtwork
                src={currentTrack.coverUrl || SAKURA_COVER_FALLBACK}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="h-full w-full"
                iconSize={22}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm sm:text-base font-semibold text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-xs text-violet-200/85 truncate">{currentTrack.artist}</p>
              <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-300 to-cyan-300 transition-[width] duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePlay();
              }}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              className="liquid-glass-button h-12 w-12 rounded-full flex items-center justify-center text-white shrink-0"
            >
              {isPlaying ? (
                <Pause size={20} className="fill-white" />
              ) : (
                <Play size={20} className="fill-white translate-x-0.5" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Expandable Search + Local Music Import Toolbar */}
      {(searchOpen || searchQuery.trim().length > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="liquid-glass rounded-2xl px-4 py-2.5 flex items-center gap-3 flex-1">
            <Search size={18} className="text-violet-200 shrink-0" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar canciones, artistas, álbumes o carpetas..."
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* 2. "Tu biblioteca" 2x2 Liquid Glass Category Grid */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <Music2 size={18} className="text-violet-300 shrink-0" />
            <h2 className="text-lg sm:text-xl font-display font-semibold text-white">
              Tu biblioteca
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleTabClick('all', true)}
            className="text-xs sm:text-sm font-medium text-white/80 hover:text-white flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ver todo</span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[
            {
              id: 'all' as LibraryCategory,
              label: 'Canciones',
              count: tracks.length,
              icon: <Music2 size={26} className="text-violet-200" />,
            },
            {
              id: 'albums' as LibraryCategory,
              label: 'Álbumes',
              count: totalAlbumsCount,
              icon: <Disc3 size={26} className="text-violet-200" />,
            },
            {
              id: 'artists' as LibraryCategory,
              label: 'Artistas',
              count: totalArtistsCount,
              icon: <UserRound size={26} className="text-violet-200" />,
            },
            {
              id: 'folders' as LibraryCategory,
              label: 'Carpetas',
              count: totalFoldersCount,
              icon: <FolderOpen size={26} className="text-violet-200" />,
            },
          ].map((item) => {
            const active = activeCategory === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id, true)}
                onPointerMove={handleGlassPointerMove}
                onPointerLeave={handleGlassPointerLeave}
                className={`liquid-glass-lens glass-sheen rounded-[28px] px-4 sm:px-5 py-4 flex items-center gap-3.5 sm:gap-4 text-left min-h-[82px] transition-transform hover:-translate-y-0.5 ${
                  active ? 'ring-1 ring-violet-300/60' : ''
                }`}
              >
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-400/25 to-indigo-500/20 border border-white/15 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-white truncate">
                    {item.label}
                  </p>
                  <p className="text-xs sm:text-sm text-violet-200/85 font-mono-tabular mt-0.5">
                    {item.count.toLocaleString()}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. "Favoritos" & Playlists 3-Card Photo Showcase */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <Heart size={18} className="fill-violet-400 text-violet-300 shrink-0" />
            <h2 className="text-lg sm:text-xl font-display font-semibold text-white">
              Favoritos
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleTabClick('playlists', true)}
            className="text-xs sm:text-sm font-medium text-white/80 hover:text-white flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ver todo</span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {showcaseCards.map((card) => (
            <div
              key={card.id}
              onClick={card.action}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  card.action();
                }
              }}
              className="group relative liquid-glass rounded-[26px] overflow-hidden cursor-pointer aspect-[4/3] sm:aspect-[16/11] border border-white/15 hover:border-white/30 transition-all"
            >
              <img
                src={card.image}
                alt={card.title}
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

              <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 z-10">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-white truncate">
                    {card.title}
                  </p>
                  <p className="text-xs text-white/75 truncate font-mono-tabular mt-0.5">
                    {card.countLabel}
                  </p>
                </div>

                <div
                  className="relative shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenCardMenuId((prev) => (prev === card.id ? null : card.id))
                    }
                    aria-label={`Opciones de ${card.title}`}
                    className="h-9 w-9 rounded-full bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white/30"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {openCardMenuId === card.id && (
                    <div className="absolute right-0 bottom-11 w-44 liquid-glass-elevated rounded-2xl p-1.5 z-30 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCardMenuId(null);
                          card.playFirst();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/15"
                      >
                        Reproducir ahora
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCardMenuId(null);
                          card.action();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/15"
                      >
                        Ver canciones
                      </button>
                      {card.deletablePlaylistId && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenCardMenuId(null);
                            onDeletePlaylist(card.deletablePlaylistId!);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                        >
                          Eliminar lista
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Interactive Library Browser (All / Albums / Artists / Folders / Favorites / Playlists / Recent) */}
      <div ref={listSectionRef} className="space-y-4 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabClick(tab.id)}
                  className={`px-4 py-2 rounded-2xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 min-h-[40px] ${
                    active
                      ? 'liquid-glass-elevated text-white border-violet-300/45'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="liquid-glass-button px-3.5 py-2 rounded-2xl text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Upload size={14} className="text-violet-300" />
              Añadir música
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="liquid-glass-button px-3.5 py-2 rounded-2xl text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FolderOpen size={14} className="text-cyan-300" />
              Escanear carpeta
            </button>
          </div>
        </div>

        {activeCategory === 'all' &&
          renderTrackList(filteredAllTracks, 'No hay canciones que coincidan con tu búsqueda.')}
        {activeCategory === 'artists' &&
          renderGroupCards(artistGroups, 'Artistas', <UserRound size={20} />)}
        {activeCategory === 'albums' &&
          renderGroupCards(albumGroups, 'Álbumes', <Disc3 size={20} />)}
        {activeCategory === 'folders' &&
          renderGroupCards(folderGroups, 'Carpetas', <FolderOpen size={20} />)}
        {activeCategory === 'favorites' &&
          renderTrackList(favoriteTracks, 'Aún no tienes canciones en Favoritos.')}
        {activeCategory === 'playlists' && renderPlaylists()}
        {activeCategory === 'recent' &&
          renderTrackList(recentTracks, 'Aún no has reproducido canciones recientemente.')}
      </div>
    </section>
  );
});
LibraryView.displayName = 'LibraryView';
