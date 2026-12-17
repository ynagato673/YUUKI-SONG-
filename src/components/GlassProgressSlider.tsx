import React, { useRef, useState } from 'react';

interface GlassProgressSliderProps {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  ariaLabel?: string;
  thumbSize?: 'sm' | 'md';
}

export const GlassProgressSlider: React.FC<GlassProgressSliderProps> = ({
  currentTime,
  duration,
  onSeek,
  ariaLabel = 'Progreso de la canción',
  thumbSize = 'md',
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragRatio, setDragRatio] = useState<number | null>(null);

  const safeDuration = Math.max(1, duration || 1);
  const playbackRatio = Math.max(0, Math.min(1, currentTime / safeDuration));
  const activeRatio = dragRatio !== null ? dragRatio : playbackRatio;
  const percent = activeRatio * 100;

  const computeRatioFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return playbackRatio;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return playbackRatio;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = computeRatioFromClientX(e.clientX);
    setDragRatio(ratio);
    onSeek(ratio * safeDuration);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRatio === null) return;
    e.stopPropagation();
    const ratio = computeRatioFromClientX(e.clientX);
    setDragRatio(ratio);
    onSeek(ratio * safeDuration);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRatio === null) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const ratio = computeRatioFromClientX(e.clientX);
    onSeek(ratio * safeDuration);
    setDragRatio(null);
  };

  const isDragging = dragRatio !== null;
  const thumbDimensions = thumbSize === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={Math.round(safeDuration)}
      aria-valuenow={Math.round(activeRatio * safeDuration)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onSeek(Math.min(safeDuration, currentTime + 5));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onSeek(Math.max(0, currentTime - 5));
        }
      }}
      className="relative flex items-center h-9 -my-2 cursor-pointer touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-full"
    >
      <div className="w-full h-1.5 rounded-full bg-white/30 overflow-hidden pointer-events-none">
        <div
          className={`h-full bg-white rounded-full ${
            isDragging ? 'transition-none' : 'transition-[width] duration-200 ease-linear'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div
        className={`absolute ${thumbDimensions} rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.45)] pointer-events-none -translate-x-1/2 ${
          isDragging
            ? 'scale-125 transition-none'
            : 'transition-[left,transform] duration-200 ease-linear'
        }`}
        style={{ left: `${percent}%` }}
      />
    </div>
  );
};
