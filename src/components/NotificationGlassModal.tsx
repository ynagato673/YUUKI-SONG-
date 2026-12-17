import React, { useRef, useState } from 'react';
import {
  Bell,
  FastForward,
  Film,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Rewind,
  Shuffle,
  X,
} from 'lucide-react';
import { AppSettings, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { GlassProgressSlider } from './GlassProgressSlider';
import { TrackArtwork } from './TrackArtwork';

interface NotificationGlassModalProps {
  isOpen: boolean;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  settings: AppSettings;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSelectVideoBackground: (file: File) => void;
}

export const NotificationGlassModal: React.FC<NotificationGlassModalProps> = React.memo(({
  isOpen,
  track,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
  settings,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onSelectVideoBackground,
}) => {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [expanded, setExpanded] = useState(true);

  if (!isOpen || !track) return null;

  const now = new Date();
  const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between p-4 sm:p-8 overflow-y-auto touch-pan-y overscroll-contain">
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelectVideoBackground(file);
            e.target.value = '';
          }
        }}
      />

      {/* Transparent backdrop so the active looping MP4 video / wallpaper remains clearly visible */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/15 backdrop-blur-[1px]"
      />

      {/* Top Lockscreen / Notification Shade Clock & Controls */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center pt-4 sm:pt-8 space-y-6">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-white/90">
            <Bell size={14} />
            <span>Centro de notificaciones · Liquid Glass</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista de notificación"
            className="liquid-glass-button min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Clock like Lockscreen / Notification shade */}
        <div className="text-center space-y-0.5 select-none">
          <p className="text-xs capitalize text-white/85 font-medium">{dateStr}</p>
          <p className="text-6xl font-display font-bold text-white tracking-tight drop-shadow-md font-mono-tabular">
            {timeStr}
          </p>
        </div>

        {/* Mode Switcher + Video Picker */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="liquid-glass-button px-4 py-2 rounded-full text-xs font-semibold text-white whitespace-nowrap"
          >
            {expanded ? 'Ver notificación compacta' : 'Ver notificación expandida'}
          </button>
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="liquid-glass-button px-4 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
          >
            <Film size={14} className="text-cyan-200" />
            {settings.background.type === 'video' ? 'Cambiar vídeo MP4' : 'Probar con vídeo MP4'}
          </button>
        </div>

        {/* Liquid Glass Media Notification Card (refracts the live MP4 video behind it) */}
        {expanded ? (
          <div
            onPointerMove={handleGlassPointerMove}
            onPointerLeave={handleGlassPointerLeave}
            className="liquid-glass-lens rounded-[42px] w-full p-6 space-y-5"
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-[20px] overflow-hidden border border-white/30 shadow-lg shrink-0">
                <TrackArtwork
                  src={track.coverUrl}
                  alt={track.title}
                  accentColor={track.accentColor}
                  className="h-full w-full"
                  iconSize={24}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-white/75">YUUKI SONG</p>
                <p className="text-lg font-display font-semibold text-white truncate">
                  {track.title}
                </p>
                <p className="text-sm text-white/80 truncate">{track.artist}</p>
              </div>
            </div>

            {/* White Progress Slider matching reference photo */}
            <div className="space-y-1">
              <GlassProgressSlider
                currentTime={currentTime}
                duration={duration}
                onSeek={onSeek}
                ariaLabel="Progreso en notificación"
                thumbSize="sm"
              />
              <div className="flex items-center justify-between text-xs font-mono-tabular text-white/90 select-none">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* 5-Button Transport Controls */}
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Aleatorio"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full ${
                  shuffle ? 'bg-white/20 text-white' : 'text-white/85'
                }`}
              >
                <Shuffle size={19} />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Anterior"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-white"
              >
                <Rewind size={24} className="fill-white" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white"
              >
                {isPlaying ? (
                  <Pause size={28} className="fill-white" />
                ) : (
                  <Play size={28} className="fill-white translate-x-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Siguiente"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-white"
              >
                <FastForward size={24} className="fill-white" />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label="Repetir"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full ${
                  repeat !== 'off' ? 'bg-white/20 text-white' : 'text-white/85'
                }`}
              >
                {repeat === 'one' ? <Repeat1 size={19} /> : <Repeat size={19} />}
              </button>
            </div>
          </div>
        ) : (
          <div
            onPointerMove={handleGlassPointerMove}
            onPointerLeave={handleGlassPointerLeave}
            className="liquid-glass-lens rounded-[34px] w-full px-4 py-3.5 flex items-center gap-3.5"
          >
            <div className="h-12 w-12 rounded-2xl overflow-hidden border border-white/30 shrink-0">
              <TrackArtwork
                src={track.coverUrl}
                alt={track.title}
                accentColor={track.accentColor}
                className="h-full w-full"
                iconSize={20}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{track.title}</p>
              <p className="text-xs text-white/80 truncate">{track.artist}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Anterior"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-white"
              >
                <Rewind size={19} className="fill-white" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-white"
              >
                {isPlaying ? (
                  <Pause size={21} className="fill-white" />
                ) : (
                  <Play size={21} className="fill-white" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Siguiente"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-white"
              >
                <FastForward size={19} className="fill-white" />
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="relative z-10 text-xs text-white/75 text-center max-w-sm pb-2">
        El vídeo o fotografía del fondo continúa reproduciéndose detrás de la notificación Liquid Glass y el sistema también sincroniza controles nativos mediante MediaSession.
      </p>
    </div>
  );
});
NotificationGlassModal.displayName = 'NotificationGlassModal';
