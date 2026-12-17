import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  FastForward,
  Heart,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Rewind,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { YuukiAudioEngine } from '../audio/AudioEngine';
import { AppSettings, Playlist, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { AudioVisualizer, VISUALIZER_MODES, VisualizerMode } from './AudioVisualizer';
import { GlassProgressSlider } from './GlassProgressSlider';
import { TrackArtwork } from './TrackArtwork';

interface PlayerWidgetCardProps {
  track: Track;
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
  headerTitle?: string;
  compact?: boolean;
  onBackClick: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onOpenQueue?: () => void;
}

export const PlayerWidgetCard: React.FC<PlayerWidgetCardProps> = React.memo(({
  track,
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
  headerTitle = 'Playing Now',
  compact = false,
  onBackClick,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onOpenQueue,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [widgetVisualMode, setWidgetVisualMode] = useState<VisualizerMode>('waves');
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const swipeStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);

  return (
    <div
      onPointerMove={handleGlassPointerMove}
      onPointerLeave={handleGlassPointerLeave}
      className={`liquid-glass-lens rounded-[44px] sm:rounded-[48px] flex flex-col justify-between overflow-hidden ${
        compact ? 'p-6 sm:p-7 w-full max-w-[390px]' : 'p-7 sm:p-9 w-full max-w-[430px]'
      }`}
    >
      {/* Top Row: <  Playing Now  ••• (matches reference screenshot exactly) */}
      <div className="flex items-center justify-between relative">
        <button
          type="button"
          onClick={onBackClick}
          aria-label="Volver"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-white/95 hover:bg-white/15 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ChevronLeft size={24} strokeWidth={2.4} />
        </button>

        <span className="text-base font-semibold tracking-tight text-white drop-shadow-sm">
          {headerTitle}
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Opciones del reproductor"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-white/95 hover:bg-white/15 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <MoreHorizontal size={22} strokeWidth={2.4} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-60 liquid-glass-elevated rounded-3xl p-3 z-30 space-y-2.5 text-left">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-medium text-white/85">Favorito</span>
                <button
                  type="button"
                  onClick={onToggleFavorite}
                  className="p-1.5 rounded-full hover:bg-white/15"
                  aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                >
                  <Heart
                    size={17}
                    className={isFavorite ? 'fill-cyan-300 text-cyan-300' : 'text-white'}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowVisualizer((v) => !v);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/15 transition-colors"
              >
                {showVisualizer ? 'Mostrar portada completa' : 'Mostrar ondas y ecualizador'}
              </button>

              {onOpenQueue && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenQueue();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/15 transition-colors"
                >
                  Ver cola de reproducción
                </button>
              )}

              <div className="px-2 pt-1 space-y-1.5 border-t border-white/15">
                <div className="flex items-center justify-between text-xs text-white/80">
                  <span className="flex items-center gap-1.5">
                    <Volume2 size={14} /> Volumen
                  </span>
                  <span className="font-mono-tabular">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Volumen"
                  className="glass-range w-full"
                />
              </div>

              {playlists.length > 0 && (
                <div className="pt-1 border-t border-white/15 space-y-1">
                  <p className="px-2 text-[11px] text-white/70">Añadir a lista</p>
                  {playlists.slice(0, 3).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddTrackToPlaylist(pl.id, track.id);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-white hover:bg-white/15"
                    >
                      <span className="truncate">{pl.name}</span>
                      <Plus size={13} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center Squircle Artwork or Live Audio Visualizer */}
      <div className="my-6 sm:my-7 flex items-center justify-center">
        {showVisualizer ? (
          <div className="w-full max-w-[260px] aspect-square rounded-[28px] liquid-glass p-4 flex flex-col items-center justify-between gap-2.5">
            <TrackArtwork
              src={track.coverUrl}
              alt={track.title}
              accentColor={track.accentColor}
              className="h-16 w-16 rounded-2xl border border-white/30 shadow-lg shrink-0"
              iconSize={24}
            />
            <AudioVisualizer
              engine={engine}
              isPlaying={isPlaying}
              mode={widgetVisualMode}
              animationsEnabled={settings.animationsEnabled}
              height={74}
            />
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.08] border border-white/10 max-w-full overflow-x-auto">
              {VISUALIZER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setWidgetVisualMode(m.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    widgetVisualMode === m.id
                      ? 'bg-white/20 text-white'
                      : 'text-slate-200/80 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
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
                setSwipeOffsetX(Math.max(-90, Math.min(90, dx)));
              }
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              if (swipeOffsetX <= -52) onNext();
              else if (swipeOffsetX >= 52) onPrev();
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
            className={`relative w-48 h-48 sm:w-56 sm:h-56 rounded-[28px] overflow-hidden shadow-[0_20px_48px_-10px_rgba(0,0,0,0.58)] border border-white/20 touch-pan-y cursor-grab active:cursor-grabbing ${
              swipeOffsetX === 0 ? 'transition-transform duration-300 ease-out' : ''
            } ${isPlaying && settings.animationsEnabled && swipeOffsetX === 0 ? 'animate-float-slow' : ''}`}
            style={{
              transform:
                swipeOffsetX !== 0
                  ? `translate3d(${swipeOffsetX}px, 0, 0) scale(0.98)`
                  : isPlaying && settings.animationsEnabled
                    ? 'scale(calc(1 + var(--bass-energy, 0) * 0.04))'
                    : 'scale(1)',
            }}
          >
            <TrackArtwork
              src={track.coverUrl}
              alt={`Portada de ${track.title}`}
              accentColor={track.accentColor}
              className="h-full w-full"
              iconSize={52}
            />
            <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-white/25" />
          </div>
        )}
      </div>

      {/* Centered Song Title & Artist */}
      <div className="text-center space-y-1 px-2 mb-6">
        <h2 className="text-2xl font-display font-semibold text-white tracking-tight truncate drop-shadow-sm">
          {track.title}
        </h2>
        <p className="text-base text-white/80 truncate">{track.artist}</p>
      </div>

      {/* Crisp White Progress Slider + Elapsed / Total Time */}
      <div className="space-y-1.5 mb-6">
        <GlassProgressSlider
          currentTime={currentTime}
          duration={duration}
          onSeek={onSeek}
          thumbSize="md"
        />
        <div className="flex items-center justify-between text-sm font-mono-tabular text-white/90 select-none">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Bottom 5-Icon Transport Controls (matches reference photo layout) */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-label="Modo aleatorio"
          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            shuffle ? 'text-white bg-white/20' : 'text-white/85 hover:text-white'
          }`}
        >
          <Shuffle size={22} strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Canción anterior"
          className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Rewind size={28} className="fill-white" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
          className="min-h-[56px] min-w-[56px] flex items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {isPlaying ? (
            <Pause size={34} className="fill-white" />
          ) : (
            <Play size={34} className="fill-white translate-x-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Siguiente canción"
          className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <FastForward size={28} className="fill-white" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label={`Modo de repetición: ${repeat}`}
          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            repeat !== 'off' ? 'text-white bg-white/20' : 'text-white/85 hover:text-white'
          }`}
        >
          {repeat === 'one' ? (
            <Repeat1 size={22} strokeWidth={2.2} />
          ) : (
            <Repeat size={22} strokeWidth={2.2} />
          )}
        </button>
      </div>
    </div>
  );
});
PlayerWidgetCard.displayName = 'PlayerWidgetCard';
