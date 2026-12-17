import React from 'react';
import { Heart, Maximize2, Pause, Play, SkipForward } from 'lucide-react';
import { Track } from '../types/music';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { TrackArtwork } from './TrackArtwork';

interface MiniPlayerProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isFavorite: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onExpand: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = React.memo(({
  track,
  isPlaying,
  currentTime,
  duration,
  isFavorite,
  onTogglePlay,
  onNext,
  onToggleFavorite,
  onExpand,
}) => {
  if (!track) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed bottom-16 lg:bottom-6 left-3 right-3 lg:left-auto lg:right-8 lg:w-[530px] z-40">
      <div
        role="button"
        tabIndex={0}
        onClick={onExpand}
        onPointerMove={handleGlassPointerMove}
        onPointerLeave={handleGlassPointerLeave}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onExpand();
          }
        }}
        className="liquid-glass-elevated glass-sheen rounded-[30px] sm:rounded-full px-3.5 py-2.5 flex items-center gap-3.5 cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.012] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        {/* Bottom inner refractive progress glow */}
        <div className="absolute bottom-0 left-7 right-7 h-[2px] rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-300 via-sky-300 to-cyan-200 shadow-[0_0_10px_rgba(165,243,252,0.85)] transition-[width] duration-200 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Shared-element style Artwork */}
        <div className="relative h-12 w-12 rounded-full overflow-hidden shrink-0 border border-white/35 shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
          <TrackArtwork
            src={track.coverUrl}
            alt={`Portada de ${track.title}`}
            accentColor={track.accentColor}
            className="h-full w-full"
            iconSize={20}
          />
        </div>

        {/* Title & Artist */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate drop-shadow-sm">
            {track.title}
          </p>
          <p className="text-xs text-slate-200/80 truncate flex items-center gap-1.5">
            <span className="truncate">{track.artist}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular shrink-0">{formatTime(currentTime)}</span>
          </p>
        </div>

        {/* Controls */}
        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-100 hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Heart
              size={18}
              className={isFavorite ? 'fill-cyan-300 text-cyan-300' : 'text-white/85'}
            />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="liquid-glass-button min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Siguiente canción"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-100 hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <SkipForward size={18} />
          </button>

          <button
            type="button"
            onClick={onExpand}
            aria-label="Expandir reproductor completo"
            className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
});
MiniPlayer.displayName = 'MiniPlayer';
