import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { YuukiAudioEngine } from '../audio/AudioEngine';
import { AppSettings, Playlist, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { AudioVisualizer, VISUALIZER_MODES, VisualizerMode } from './AudioVisualizer';
import { GlassProgressSlider } from './GlassProgressSlider';
import { TrackArtwork } from './TrackArtwork';

interface FullPlayerModalProps {
  isOpen: boolean;
  track: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  isFavorite: boolean;
  playlists: Playlist[];
  settings: AppSettings;
  engine: YuukiAudioEngine | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onSelectTrack: (track: Track) => void;
  onMoveQueueTrack: (fromIndex: number, toIndex: number) => void;
}

export const FullPlayerModal: React.FC<FullPlayerModalProps> = React.memo(({
  isOpen,
  track,
  queue,
  isPlaying,
  currentTime,
  duration,
  volume,
  shuffle,
  repeat,
  isFavorite,
  playlists,
  settings,
  engine,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onSelectTrack,
  onMoveQueueTrack,
}) => {
  const [visualMode, setVisualMode] = useState<VisualizerMode>('waves');
  const [showQueue, setShowQueue] = useState(false);
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const swipeStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);

  if (!track) return null;

  const appearanceSurface =
    settings.appearance === 'crystal'
      ? 'bg-white/[0.02]'
      : settings.appearance === 'frosted'
        ? 'bg-slate-900/35'
        : '';

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 lg:p-10 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isOpen
          ? 'opacity-100 pointer-events-auto visible'
          : 'opacity-0 pointer-events-none invisible'
      }`}
    >
      {/* Subtle dimming scrim so refracted photo/video shines behind the glass */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/30 backdrop-blur-[2px] transition-opacity duration-500"
      />

      {/* Refractive Liquid Glass Full Player Container */}
      <div
        onPointerMove={handleGlassPointerMove}
        onPointerLeave={handleGlassPointerLeave}
        className={`relative w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-5xl liquid-glass-lens ${appearanceSurface} sm:rounded-[42px] flex flex-col overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-y-0 scale-100' : 'translate-y-12 scale-95'
        }`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 sm:px-8 pt-5 pb-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reproductor completo"
            className="liquid-glass-button min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <ChevronDown size={20} />
          </button>

          <div className="text-center min-w-0 px-3">
            <p className="text-xs font-medium tracking-wider text-cyan-200/85 truncate">
              YUUKI SONG
            </p>
            <p className="text-xs text-slate-200/75 truncate">
              {track.album} · {track.folder}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQueue((q) => !q)}
              aria-label="Ver cola de reproducción"
              className={`liquid-glass-button min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                showQueue ? 'text-cyan-300 border-cyan-300/50' : 'text-white'
              }`}
            >
              <ListMusic size={18} />
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="flex-1 overflow-y-auto touch-pan-y overscroll-contain px-5 sm:px-10 pb-8 pt-2">
          {showQueue ? (
            <div className="max-w-2xl mx-auto py-2 space-y-2">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h3 className="text-lg font-display font-semibold text-white">
                  Cola de reproducción
                </h3>
                <span className="text-xs text-slate-200/80 font-mono-tabular">
                  {queue.length} pistas
                </span>
              </div>
              {queue.map((item, idx) => {
                const active = item.id === track.id;
                return (
                  <div
                    key={item.id}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-2xl transition-colors min-h-[56px] ${
                      active
                        ? 'liquid-glass border-cyan-300/30'
                        : 'hover:bg-white/[0.08]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrack(item);
                        setShowQueue(false);
                      }}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                    >
                      <TrackArtwork
                        src={item.coverUrl}
                        alt={item.title}
                        accentColor={item.accentColor}
                        className="h-11 w-11 rounded-xl shrink-0"
                        iconSize={18}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium truncate ${
                            active ? 'text-cyan-200' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-200/75 truncate">
                          {item.artist} · {item.album}
                        </p>
                      </div>
                      <span className="text-xs font-mono-tabular text-slate-200/75 shrink-0">
                        {formatTime(item.duration)}
                      </span>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveQueueTrack(idx, idx - 1)}
                        aria-label={`Subir ${item.title} en la cola`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-200/80 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === queue.length - 1}
                        onClick={() => onMoveQueueTrack(idx, idx + 1)}
                        aria-label={`Bajar ${item.title} en la cola`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-200/80 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center max-w-4xl mx-auto">
              {/* Left: Floating Animated Album Artwork with Swipe to Switch Track */}
              <div className="lg:col-span-6 flex flex-col items-center justify-center">
                <div className="relative w-full max-w-[330px] aspect-square">
                  {/* Ambient halo behind cover */}
                  <div
                    className="absolute -inset-6 rounded-[40px] blur-3xl opacity-50 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${track.accentColor}88 0%, rgba(37,99,235,0.35) 55%, transparent 78%)`,
                      transform:
                        isPlaying && settings.animationsEnabled
                          ? 'scale(calc(1 + var(--bass-energy, 0) * 0.14))'
                          : 'scale(1)',
                    }}
                  />
                  <div
                    onPointerDown={(e) => {
                      if (e.button !== 0 && e.pointerType === 'mouse') return;
                      swipeStartRef.current = { x: e.clientX, y: e.clientY, active: true };
                    }}
                    onPointerMove={(e) => {
                      const start = swipeStartRef.current;
                      if (!start || !start.active) return;
                      const dx = e.clientX - start.x;
                      const dy = e.clientY - start.y;
                      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
                        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        }
                        setSwipeOffsetX(Math.max(-105, Math.min(105, dx)));
                      }
                    }}
                    onPointerUp={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      if (swipeOffsetX <= -54) onNext();
                      else if (swipeOffsetX >= 54) onPrev();
                      swipeStartRef.current = null;
                      setSwipeOffsetX(0);
                    }}
                    onPointerCancel={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      swipeStartRef.current = null;
                      setSwipeOffsetX(0);
                    }}
                    className={`relative h-full w-full rounded-[30px] overflow-hidden border border-white/20 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.78)] touch-pan-y cursor-grab active:cursor-grabbing ${
                      swipeOffsetX === 0 ? 'transition-transform duration-300 ease-out' : ''
                    } ${isPlaying && settings.animationsEnabled && swipeOffsetX === 0 ? 'animate-float-slow' : ''}`}
                    style={{
                      transform:
                        swipeOffsetX !== 0
                          ? `translate3d(${swipeOffsetX}px, 0, 0) scale(0.98)`
                          : isPlaying && settings.animationsEnabled
                            ? 'scale(calc(1 + var(--bass-energy, 0) * 0.045))'
                            : 'scale(1)',
                    }}
                  >
                    <TrackArtwork
                      src={track.coverUrl}
                      alt={`Portada de ${track.title}`}
                      accentColor={track.accentColor}
                      className="h-full w-full"
                      iconSize={64}
                    />
                  </div>
                </div>
              </div>

              {/* Right: Song Info, Live Line/Waves & Equalizer + Controls */}
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                {/* Song metadata & Quick actions */}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight truncate">
                      {track.title}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-200/85 mt-1 truncate">
                      {track.artist} · {track.album}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 relative">
                    <button
                      type="button"
                      onClick={onToggleFavorite}
                      aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                      className="liquid-glass-button min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <Heart
                        size={19}
                        className={isFavorite ? 'fill-cyan-300 text-cyan-300' : 'text-white'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPlaylistMenu((s) => !s)}
                      aria-label="Añadir a lista de reproducción"
                      className="liquid-glass-button min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <Plus size={19} />
                    </button>

                    {showPlaylistMenu && (
                      <div className="absolute right-0 top-12 w-56 liquid-glass-elevated rounded-2xl p-2 z-20 space-y-1">
                        <p className="px-2.5 py-1.5 text-xs font-medium text-slate-200">
                          Añadir a lista
                        </p>
                        {playlists.length === 0 ? (
                          <p className="px-2.5 py-2 text-xs text-slate-300">
                            Crea una lista desde la biblioteca.
                          </p>
                        ) : (
                          playlists.map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => {
                                onAddTrackToPlaylist(pl.id, track.id);
                                setShowPlaylistMenu(false);
                              }}
                              className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/15 transition-colors flex items-center justify-between"
                            >
                              <span className="truncate">{pl.name}</span>
                              <span className="text-slate-300 font-mono-tabular">
                                {pl.trackIds.length}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Line Waves / Multi-Mode Rhythm Equalizers Panel */}
                <div className="liquid-glass rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200/90 whitespace-nowrap shrink-0">
                      {VISUALIZER_MODES.find((m) => m.id === visualMode)?.title ?? 'Línea rítmica'}
                    </span>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.08] border border-white/10 overflow-x-auto">
                      {VISUALIZER_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setVisualMode(m.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            visualMode === m.id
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
                    mode={visualMode}
                    animationsEnabled={settings.animationsEnabled}
                    height={84}
                  />
                </div>

                {/* Animated Seek Progress Bar */}
                <div className="space-y-1.5">
                  <GlassProgressSlider
                    currentTime={currentTime}
                    duration={duration}
                    onSeek={onSeek}
                    thumbSize="sm"
                  />
                  <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-200/85 select-none">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Transport Controls */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onToggleShuffle}
                    aria-label="Modo aleatorio"
                    className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      shuffle
                        ? 'text-cyan-200 bg-white/20'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Shuffle size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Canción anterior"
                    className="liquid-glass-button min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <SkipBack size={21} />
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                    className="liquid-glass-button min-h-[64px] min-w-[64px] rounded-full flex items-center justify-center text-white hover:scale-[1.04] active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {isPlaying ? (
                      <Pause size={26} />
                    ) : (
                      <Play size={26} className="translate-x-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Siguiente canción"
                    className="liquid-glass-button min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <SkipForward size={21} />
                  </button>

                  <button
                    type="button"
                    onClick={onCycleRepeat}
                    aria-label={`Modo de repetición: ${repeat}`}
                    className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      repeat !== 'off'
                        ? 'text-cyan-200 bg-white/20'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                  </button>
                </div>

                {/* Volume Control */}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onVolumeChange(volume > 0 ? 0 : 0.78)}
                    aria-label={volume === 0 ? 'Activar sonido' : 'Silenciar'}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-200 hover:text-white rounded-full"
                  >
                    {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    aria-label="Control de volumen"
                    className="glass-range w-full"
                  />
                  <span className="text-xs font-mono-tabular text-slate-200/85 w-9 text-right">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
FullPlayerModal.displayName = 'FullPlayerModal';
