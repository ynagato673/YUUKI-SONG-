import React, { useMemo } from 'react';
import { Disc3, ListMusic, Play, Sparkles } from 'lucide-react';
import { YuukiAudioEngine } from '../audio/AudioEngine';
import { AppSettings, Playlist, Track } from '../types/music';
import { AudioVisualizer, VISUALIZER_MODES, VisualizerMode } from './AudioVisualizer';
import { TrackArtwork } from './TrackArtwork';

interface ExploreViewProps {
  tracks: Track[];
  playlists: Playlist[];
  isPlaying: boolean;
  settings: AppSettings;
  engine: YuukiAudioEngine | null;
  visualizerMode: VisualizerMode;
  onChangeVisualizerMode: (mode: VisualizerMode) => void;
  onPlayTrack: (track: Track, contextQueue?: Track[]) => void;
  onOpenFullPlayer: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = React.memo(({
  tracks,
  playlists,
  isPlaying,
  settings,
  engine,
  visualizerMode,
  onChangeVisualizerMode,
  onPlayTrack,
  onOpenFullPlayer,
}) => {
  const albumGroups = useMemo(() => {
    const map = new Map<string, Track[]>();
    tracks.forEach((t) => {
      const list = map.get(t.album) ?? [];
      list.push(t);
      map.set(t.album, list);
    });
    return Array.from(map.entries()).map(([album, items]) => ({ album, items }));
  }, [tracks]);

  const trackMap = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  return (
    <section className="space-y-7 max-w-6xl mx-auto">
      {/* Live Rhythm Equalizers Showcase */}
      <div className="liquid-glass-elevated rounded-[32px] p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles size={18} className="text-cyan-300" />
            <div>
              <h1 className="text-lg sm:text-xl font-display font-bold text-white">
                Explorar ritmos y ecualizadores
              </h1>
              <p className="text-xs text-white/70">
                Sincronización en tiempo real con subgraves, graves y pulso musical.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenFullPlayer}
            className="liquid-glass-button px-4 py-2 rounded-full text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Abrir reproductor
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.08] border border-white/10 overflow-x-auto">
          {VISUALIZER_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeVisualizerMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                visualizerMode === m.id
                  ? 'bg-white/25 text-white'
                  : 'text-slate-200/80 hover:text-white'
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>

        <AudioVisualizer
          engine={engine}
          isPlaying={isPlaying}
          mode={visualizerMode}
          animationsEnabled={settings.animationsEnabled}
          height={108}
        />
      </div>

      {/* Curated Playlists */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-display font-semibold text-white">
          Listas destacadas
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const items = pl.trackIds
              .map((id) => trackMap.get(id))
              .filter((t): t is Track => Boolean(t));
            const lead = items[0] ?? tracks[0];
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => lead && onPlayTrack(lead, items.length > 0 ? items : tracks)}
                className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-4 text-left group"
              >
                <div className="relative h-16 w-16 rounded-2xl overflow-hidden shrink-0 border border-white/20">
                  {lead?.coverUrl ? (
                    <TrackArtwork
                      src={lead.coverUrl}
                      alt={pl.name}
                      accentColor={lead.accentColor}
                      className="h-full w-full"
                      iconSize={24}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-white/10">
                      <ListMusic size={22} className="text-cyan-200" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-white/65 font-mono-tabular mt-0.5">
                    {pl.trackIds.length} pistas
                  </p>
                </div>
                <span className="h-9 w-9 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <Play size={14} className="fill-slate-900 translate-x-[1px]" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Albums */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-display font-semibold text-white">
          Álbumes y colecciones
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {albumGroups.map(({ album, items }) => {
            const lead = items[0];
            return (
              <button
                key={album}
                type="button"
                onClick={() => lead && onPlayTrack(lead, items)}
                className="liquid-glass glass-sheen rounded-3xl p-3 text-left group"
              >
                <div className="relative aspect-square rounded-2xl overflow-hidden border border-white/15">
                  {lead?.coverUrl ? (
                    <TrackArtwork
                      src={lead.coverUrl}
                      alt={album}
                      accentColor={lead.accentColor}
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      iconSize={28}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-white/10">
                      <Disc3 size={28} className="text-cyan-200" />
                    </div>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 h-9 w-9 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center transition-transform group-hover:scale-105">
                    <Play size={15} className="fill-slate-900 translate-x-[1px]" />
                  </span>
                </div>
                <p className="text-sm font-semibold text-white truncate mt-2.5">{album}</p>
                <p className="text-xs text-white/65 truncate">{lead?.artist}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
});
ExploreView.displayName = 'ExploreView';
