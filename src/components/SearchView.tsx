import React, { useMemo } from 'react';
import { Heart, Music2, Pause, Play, Search } from 'lucide-react';
import { Track } from '../types/music';
import { formatTime } from '../utils/format';
import { TrackArtwork } from './TrackArtwork';

interface SearchViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: string[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onPlayTrack: (track: Track, contextQueue?: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = React.memo(({
  tracks,
  currentTrack,
  isPlaying,
  favoriteIds,
  searchQuery,
  onSearchChange,
  onPlayTrack,
  onToggleFavorite,
}) => {
  const normalized = searchQuery.trim().toLowerCase();

  const results = useMemo(() => {
    if (!normalized) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(normalized) ||
        t.artist.toLowerCase().includes(normalized) ||
        t.album.toLowerCase().includes(normalized) ||
        t.folder.toLowerCase().includes(normalized)
    );
  }, [tracks, normalized]);

  const quickArtists = useMemo(() => {
    return Array.from(new Set(tracks.map((t) => t.artist))).slice(0, 6);
  }, [tracks]);

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-display font-bold text-white">
          Buscar música
        </h1>
        <p className="text-xs sm:text-sm text-white/70">
          Encuentra canciones, artistas, álbumes o carpetas locales al instante.
        </p>
      </div>

      {/* Liquid Glass Search Input */}
      <div className="liquid-glass-elevated rounded-full px-5 py-3 flex items-center gap-3">
        <Search size={19} className="text-cyan-200 shrink-0" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar canciones, artistas, álbumes..."
          autoFocus
          className="w-full bg-transparent text-sm text-white placeholder:text-slate-300/60 focus:outline-none"
        />
      </div>

      {/* Quick Artist Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {quickArtists.map((artist) => (
          <button
            key={artist}
            type="button"
            onClick={() => onSearchChange(searchQuery === artist ? '' : artist)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              searchQuery === artist
                ? 'liquid-glass-elevated text-white border-cyan-300/50'
                : 'liquid-glass text-white/80 hover:text-white'
            }`}
          >
            {artist}
          </button>
        ))}
      </div>

      {/* Results List */}
      {results.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center space-y-2">
          <Music2 size={28} className="mx-auto text-slate-300/75" />
          <p className="text-sm font-medium text-white">No hay resultados para “{searchQuery}”</p>
        </div>
      ) : (
        <div className="liquid-glass rounded-[28px] overflow-hidden divide-y divide-white/[0.08]">
          {results.map((item) => {
            const active = currentTrack?.id === item.id;
            const fav = favoriteIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => onPlayTrack(item, results)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayTrack(item, results);
                  }
                }}
                className={`flex items-center gap-3.5 px-4 sm:px-5 py-3.5 cursor-pointer transition-colors min-h-[66px] ${
                  active ? 'bg-white/[0.12]' : 'hover:bg-white/[0.05]'
                }`}
              >
                <div className="h-12 w-12 rounded-2xl overflow-hidden shrink-0 border border-white/15">
                  <TrackArtwork
                    src={item.coverUrl}
                    alt={item.title}
                    accentColor={item.accentColor}
                    className="h-full w-full"
                    iconSize={20}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-semibold truncate ${
                      active ? 'text-cyan-200' : 'text-white'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="text-xs text-white/70 truncate mt-0.5">
                    {item.artist} · {item.album}
                  </p>
                </div>
                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="hidden sm:inline text-xs font-mono-tabular text-white/65">
                    {formatTime(item.duration)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-white/10"
                  >
                    <Heart
                      size={17}
                      className={fav ? 'fill-cyan-300 text-cyan-300' : 'text-white/75'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayTrack(item, results)}
                    aria-label={active && isPlaying ? 'Pausar' : 'Reproducir'}
                    className="liquid-glass-button h-10 w-10 rounded-full flex items-center justify-center text-white"
                  >
                    {active && isPlaying ? (
                      <Pause size={15} className="fill-white" />
                    ) : (
                      <Play size={15} className="fill-white translate-x-[1px]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
SearchView.displayName = 'SearchView';
