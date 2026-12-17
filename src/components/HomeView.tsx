import React, { useMemo, useState } from 'react';
import { Heart, Pause, Play } from 'lucide-react';
import { YuukiAudioEngine } from '../audio/AudioEngine';
import {
  AppSettings,
  Playlist,
  RepeatMode,
  Track,
} from '../types/music';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { AudioVisualizer, VISUALIZER_MODES, VisualizerMode } from './AudioVisualizer';
import { PlayerWidgetCard } from './PlayerWidgetCard';
import { TrackArtwork } from './TrackArtwork';

interface HomeViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  favoriteIds: string[];
  recentIds: string[];
  playlists: Playlist[];
  settings: AppSettings;
  engine: YuukiAudioEngine | null;
  heroVisualizerMode: VisualizerMode;
  onChangeHeroVisualizerMode: (mode: VisualizerMode) => void;
  onPlayTrack: (track: Track, contextQueue?: Track[]) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onOpenFullPlayer: () => void;
  onSeeAllLibrary: () => void;
  onSeeAllRecent: () => void;
}

export const HomeView: React.FC<HomeViewProps> = React.memo(({
  tracks,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  shuffle,
  repeat,
  favoriteIds,
  recentIds,
  playlists,
  settings,
  engine,
  heroVisualizerMode,
  onChangeHeroVisualizerMode,
  onPlayTrack,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onOpenFullPlayer,
  onSeeAllLibrary,
  onSeeAllRecent,
}) => {
  const [heroSlide, setHeroSlide] = useState(0);

  const heroSlides = useMemo(() => {
    const first = tracks[0];
    const second = tracks[1] ?? tracks[0];
    const third = tracks[3] ?? tracks[2] ?? tracks[0];
    return [
      {
        id: 'good-vibes',
        title: 'Good Vibes Only',
        subtitle: 'Selección Liquid Glass para tus mejores momentos.',
        track: first,
        queue: tracks,
        image: first?.coverUrl ?? '/src/assets/images/yuuki_bg_aurora_1797468768006.jpg',
      },
      {
        id: 'bass-rhythm',
        title: 'Ritmo & Graves',
        subtitle: 'Subgraves profundos sincronizados con tu ecualizador.',
        track: second,
        queue: tracks.slice().reverse(),
        image: second?.coverUrl ?? '/src/assets/images/album_turquoise_echo_1797468769164.jpg',
      },
      {
        id: 'nocturne-glass',
        title: 'Sesión Nocturna',
        subtitle: 'Atmósferas translúcidas con refracción cristalina.',
        track: third,
        queue: tracks,
        image: third?.coverUrl ?? '/src/assets/images/album_velvet_pulse_1797468769503.jpg',
      },
    ];
  }, [tracks]);

  const activeSlide = heroSlides[heroSlide % heroSlides.length];

  // Recently Played cards (3 square Liquid Glass cards matching reference layout)
  const recentCards = useMemo(() => {
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    const playlistCards = playlists.slice(0, 2).map((pl) => {
      const plTracks = pl.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is Track => Boolean(t));
      const lead = plTracks[0] ?? tracks[0];
      return {
        id: pl.id,
        title: pl.name,
        subtitle: `${Math.max(plTracks.length, 1)} pistas`,
        coverUrl: lead?.coverUrl,
        accentColor: lead?.accentColor ?? '#8B5CF6',
        leadTrack: lead,
        contextQueue: plTracks.length > 0 ? plTracks : tracks,
      };
    });

    const recentLeadId = recentIds[0];
    const recentLead = (recentLeadId && trackMap.get(recentLeadId)) || tracks[2] || tracks[0];
    const recentMixCard = {
      id: 'recent-mix',
      title: 'Recientes',
      subtitle: `${Math.max(recentIds.length, 1)} pistas`,
      coverUrl: recentLead?.coverUrl,
      accentColor: recentLead?.accentColor ?? '#22D3EE',
      leadTrack: recentLead,
      contextQueue: tracks,
    };

    return [...playlistCards, recentMixCard].slice(0, 3);
  }, [playlists, recentIds, tracks]);

  // Recommended track rows
  const recommendedTracks = useMemo(() => {
    const others = tracks.filter((t) => t.id !== currentTrack?.id);
    return (others.length >= 3 ? others : tracks).slice(0, 4);
  }, [tracks, currentTrack?.id]);

  const isCurrentFavorite = currentTrack ? favoriteIds.includes(currentTrack.id) : false;

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left/Main Feed matching reference screenshot structure */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Featured Hero Banner Card with Play Now CTA & Carousel Dots */}
          {activeSlide && (
            <section
              onPointerMove={handleGlassPointerMove}
              onPointerLeave={handleGlassPointerLeave}
              className="liquid-glass-elevated glass-sheen rounded-[32px] relative overflow-hidden min-h-[215px] sm:min-h-[240px] flex flex-col justify-between p-6 sm:p-7"
            >
              {/* Blended Cover Art on Right */}
              <div className="absolute inset-y-0 right-0 w-[58%] sm:w-[54%] pointer-events-none">
                <img
                  src={activeSlide.image}
                  alt={activeSlide.title}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0e1938] via-[#0e1938]/70 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081026]/80 via-transparent to-transparent" />
              </div>

              <div className="relative z-10 max-w-[65%] sm:max-w-[58%] space-y-2.5">
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight leading-tight">
                  {activeSlide.title}
                </h1>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {activeSlide.subtitle}
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between pt-5">
                <button
                  type="button"
                  onClick={() => {
                    if (activeSlide.track) {
                      onPlayTrack(activeSlide.track, activeSlide.queue);
                    }
                  }}
                  className="liquid-glass-button px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0 bg-white/20 hover:bg-white/30"
                >
                  <Play size={14} className="fill-white" />
                  <span>Play Now</span>
                </button>

                {/* Carousel Dots */}
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Destacados">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`Ver ${slide.title}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === heroSlide ? 'w-5 bg-white' : 'w-2 bg-white/40 hover:bg-white/65'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 2. Recently Played (3 Liquid Glass Cards with Play button overlay) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-base sm:text-lg font-display font-semibold text-white">
                Recently Played
              </h2>
              <button
                type="button"
                onClick={onSeeAllRecent}
                className="text-xs font-medium text-white/75 hover:text-white transition-colors whitespace-nowrap"
              >
                Ver todo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {recentCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    if (card.leadTrack) {
                      onPlayTrack(card.leadTrack, card.contextQueue);
                    }
                  }}
                  className="liquid-glass glass-sheen rounded-[22px] p-2.5 text-left group transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative aspect-square w-full rounded-[16px] overflow-hidden border border-white/15">
                    <TrackArtwork
                      src={card.coverUrl}
                      alt={card.title}
                      accentColor={card.accentColor}
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      iconSize={26}
                    />
                    <span className="absolute bottom-2 right-2 h-8 w-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center transition-transform group-hover:scale-105">
                      <Play size={14} className="fill-slate-900 translate-x-[1px]" />
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white truncate mt-2.5 px-0.5">
                    {card.title}
                  </p>
                  <p className="text-[11px] text-white/65 truncate font-mono-tabular px-0.5">
                    {card.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* 3. Recommended for you (Stacked Liquid Glass Track List) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-base sm:text-lg font-display font-semibold text-white">
                Recommended for you
              </h2>
              <button
                type="button"
                onClick={onSeeAllLibrary}
                className="text-xs font-medium text-white/75 hover:text-white transition-colors whitespace-nowrap"
              >
                Ver todo
              </button>
            </div>

            <div className="liquid-glass rounded-[28px] overflow-hidden divide-y divide-white/[0.08]">
              {recommendedTracks.map((item) => {
                const active = currentTrack?.id === item.id;
                const fav = favoriteIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => onPlayTrack(item, tracks)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlayTrack(item, tracks);
                      }
                    }}
                    className={`flex items-center gap-3.5 px-4 py-3 cursor-pointer transition-colors min-h-[66px] ${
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
                      <p className="text-xs text-white/70 truncate mt-0.5">{item.artist}</p>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                      >
                        <Heart
                          size={17}
                          className={fav ? 'fill-cyan-300 text-cyan-300' : 'text-white/75'}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onPlayTrack(item, tracks)}
                        aria-label={active && isPlaying ? `Pausar ${item.title}` : `Reproducir ${item.title}`}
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
          </section>

          {/* 4. Multi-Mode Rhythm & Bass Equalizer Strip */}
          <section className="liquid-glass rounded-[28px] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/80 whitespace-nowrap">
                {VISUALIZER_MODES.find((m) => m.id === heroVisualizerMode)?.title ?? 'Línea rítmica'}
              </span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.08] border border-white/10 overflow-x-auto max-w-full">
                {VISUALIZER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeHeroVisualizerMode(m.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      heroVisualizerMode === m.id
                        ? 'bg-white/20 text-white'
                        : 'text-slate-200/80 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <AudioVisualizer
              engine={engine}
              isPlaying={isPlaying}
              mode={heroVisualizerMode}
              animationsEnabled={settings.animationsEnabled}
              height={76}
            />
          </section>
        </div>

        {/* Right Column: Live Refractive Liquid Glass Player Widget */}
        {currentTrack && (
          <div className="lg:col-span-5 flex justify-center lg:sticky lg:top-24">
            <PlayerWidgetCard
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              shuffle={shuffle}
              repeat={repeat}
              isFavorite={isCurrentFavorite}
              playlists={playlists}
              settings={settings}
              engine={engine}
              headerTitle="Playing Now"
              compact
              onBackClick={onOpenFullPlayer}
              onTogglePlay={onTogglePlay}
              onPrev={onPrev}
              onNext={onNext}
              onSeek={onSeek}
              onVolumeChange={onVolumeChange}
              onToggleShuffle={onToggleShuffle}
              onCycleRepeat={onCycleRepeat}
              onToggleFavorite={() => onToggleFavorite(currentTrack.id)}
              onAddTrackToPlaylist={onAddTrackToPlaylist}
              onOpenQueue={onOpenFullPlayer}
            />
          </div>
        )}
      </div>
    </div>
  );
});
HomeView.displayName = 'HomeView';
