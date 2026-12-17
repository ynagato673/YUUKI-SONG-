import React from 'react';
import { PRESET_BACKGROUNDS } from '../data/defaultTracks';
import { AppSettings } from '../types/music';

interface BackgroundStageProps {
  settings: AppSettings;
  customMediaUrl: string | null;
}

const LIGHTING_PALETTES = {
  aurora: {
    orbA: 'rgba(139, 92, 246, 0.34)',
    orbB: 'rgba(37, 99, 235, 0.30)',
    orbC: 'rgba(34, 211, 238, 0.28)',
  },
  violet: {
    orbA: 'rgba(168, 85, 247, 0.42)',
    orbB: 'rgba(124, 58, 237, 0.32)',
    orbC: 'rgba(232, 121, 249, 0.22)',
  },
  cobalt: {
    orbA: 'rgba(37, 99, 235, 0.44)',
    orbB: 'rgba(59, 130, 246, 0.32)',
    orbC: 'rgba(99, 102, 241, 0.28)',
  },
  turquoise: {
    orbA: 'rgba(34, 211, 238, 0.40)',
    orbB: 'rgba(6, 182, 212, 0.32)',
    orbC: 'rgba(56, 189, 248, 0.26)',
  },
};

export const BackgroundStage: React.FC<BackgroundStageProps> = React.memo(
  ({ settings, customMediaUrl }) => {
    const { background, lighting, animationsEnabled, audioReactiveGlow } = settings;
    const palette = LIGHTING_PALETTES[lighting];

    const mediaFilter = `brightness(${background.brightness}%) saturate(${background.saturation}%)`;
    const presetUrl = PRESET_BACKGROUNDS[background.presetId]?.url ?? PRESET_BACKGROUNDS.aurora.url;

    const reactiveScale =
      audioReactiveGlow && animationsEnabled
        ? 'scale(calc(1 + var(--bass-energy, 0) * 0.045))'
        : 'scale(1)';

    return (
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#04060f] pointer-events-none select-none transform-gpu">
        {/* Base Wallpaper: Custom Video (MP4 muted loop), Custom Photo, or Curated Preset */}
        {background.type === 'video' && customMediaUrl ? (
          <video
            key={customMediaUrl}
            src={customMediaUrl}
            autoPlay
            loop
            muted
            playsInline
            style={{ filter: mediaFilter }}
            className="h-full w-full object-cover scale-[1.03] transition-[filter] duration-300 will-change-transform"
          />
        ) : background.type === 'image' && customMediaUrl ? (
          <img
            src={customMediaUrl}
            alt="Fondo personalizado de usuario"
            referrerPolicy="no-referrer"
            style={{ filter: mediaFilter }}
            className="h-full w-full object-cover scale-[1.03] transition-[filter] duration-300 will-change-transform"
          />
        ) : (
          <img
            src={presetUrl}
            alt="Escena atmosférica Liquid Glass"
            referrerPolicy="no-referrer"
            style={{ filter: mediaFilter }}
            className="h-full w-full object-cover scale-[1.03] transition-[filter] duration-500 will-change-transform"
          />
        )}

        {/* Ambient Dynamic Light Orbs reacting via GPU CSS variables (zero React re-renders) */}
        <div
          className={`absolute -top-32 -left-24 h-[58vw] w-[58vw] max-h-[680px] max-w-[680px] rounded-full blur-[110px] will-change-transform ${
            animationsEnabled ? 'animate-orb-drift' : ''
          }`}
          style={{
            background: `radial-gradient(circle, ${palette.orbA} 0%, transparent 72%)`,
            opacity: audioReactiveGlow ? 'calc(0.72 + var(--bass-energy, 0) * 0.28)' : 0.72,
            transform: reactiveScale,
          }}
        />
        <div
          className={`absolute top-1/3 -right-24 h-[52vw] w-[52vw] max-h-[640px] max-w-[640px] rounded-full blur-[120px] will-change-transform ${
            animationsEnabled ? 'animate-orb-drift' : ''
          }`}
          style={{
            animationDelay: '-6s',
            background: `radial-gradient(circle, ${palette.orbC} 0%, transparent 74%)`,
            opacity: audioReactiveGlow ? 'calc(0.68 + var(--bass-energy, 0) * 0.28)' : 0.68,
            transform: reactiveScale,
          }}
        />
        <div
          className="absolute -bottom-36 left-1/4 h-[46vw] w-[46vw] max-h-[560px] max-w-[560px] rounded-full blur-[120px]"
          style={{
            background: `radial-gradient(circle, ${palette.orbB} 0%, transparent 72%)`,
            opacity: audioReactiveGlow ? 'calc(0.60 + var(--bass-energy, 0) * 0.28)' : 0.6,
          }}
        />

        {/* Adjustable Darkness Scrim */}
        <div
          className="absolute inset-0 transition-colors duration-300"
          style={{
            backgroundColor: `rgba(4, 6, 15, ${background.darkness / 100})`,
          }}
        />

        {/* Subtle atmospheric vignettes */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/55" />
      </div>
    );
  }
);
BackgroundStage.displayName = 'BackgroundStage';
