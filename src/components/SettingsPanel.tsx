import React, { useRef } from 'react';
import {
  Film,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { PRESET_BACKGROUNDS } from '../data/defaultTracks';
import {
  AppSettings,
  BackgroundPresetId,
  LightingTheme,
  PlayerAppearance,
} from '../types/music';

interface SettingsPanelProps {
  settings: AppSettings;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onSelectCustomBackground: (file: File, kind: 'image' | 'video') => void;
  onSelectPresetBackground: (presetId: BackgroundPresetId) => void;
  onResetDefaults: () => void;
}

const LIGHTING_OPTIONS: { id: LightingTheme; label: string; swatch: string }[] = [
  { id: 'aurora', label: 'Aurora Prism', swatch: 'from-violet-500 via-blue-500 to-cyan-400' },
  { id: 'violet', label: 'Violeta Luminoso', swatch: 'from-fuchsia-500 via-violet-500 to-indigo-500' },
  { id: 'cobalt', label: 'Azul Profundo', swatch: 'from-blue-600 via-indigo-500 to-sky-400' },
  { id: 'turquoise', label: 'Turquesa Brillante', swatch: 'from-cyan-400 via-teal-400 to-blue-500' },
];

const APPEARANCE_OPTIONS: { id: PlayerAppearance; label: string; desc: string }[] = [
  { id: 'prism', label: 'Cristal Prisma', desc: 'Refracción luminosa equilibrada' },
  { id: 'frosted', label: 'Escarchado Profundo', desc: 'Mayor densidad y contraste' },
  { id: 'crystal', label: 'Cristal Puro', desc: 'Transparencia máxima sobre el fondo' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = React.memo(({
  settings,
  onUpdateSettings,
  onSelectCustomBackground,
  onSelectPresetBackground,
  onResetDefaults,
}) => {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const { background } = settings;

  return (
    <section className="space-y-6 max-w-5xl mx-auto">
      {/* Hidden inputs for Photo & MP4 Video selection */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelectCustomBackground(file, 'image');
            e.target.value = '';
          }
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelectCustomBackground(file, 'video');
            e.target.value = '';
          }
        }}
      />

      {/* Section 1: Custom Photo & Video Wallpaper */}
      <div className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-white">
              Fondo personalizado y atmósfera
            </h2>
            <p className="text-sm text-slate-300/80 mt-1">
              Elige cualquier fotografía o vídeo MP4 en bucle silencioso detrás de toda la interfaz Liquid Glass.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="liquid-glass-button px-4 py-2.5 rounded-2xl text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RotateCcw size={14} />
            Restaurar predeterminados
          </button>
        </div>

        {/* Device Media Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className={`liquid-glass glass-sheen rounded-2xl p-4 flex items-center gap-4 text-left transition-all min-h-[76px] ${
              background.type === 'image' ? 'border-cyan-300/60 bg-white/[0.12]' : ''
            }`}
          >
            <div className="h-12 w-12 rounded-2xl bg-violet-500/20 border border-violet-300/30 flex items-center justify-center shrink-0">
              <ImageIcon size={22} className="text-violet-200" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Elegir fotografía del dispositivo</p>
              <p className="text-xs text-slate-300/75 truncate mt-0.5">
                {background.type === 'image' && background.customMediaName
                  ? background.customMediaName
                  : 'JPG, PNG, WebP o HEIC desde tu galería'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className={`liquid-glass glass-sheen rounded-2xl p-4 flex items-center gap-4 text-left transition-all min-h-[76px] ${
              background.type === 'video' ? 'border-cyan-300/60 bg-white/[0.12]' : ''
            }`}
          >
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/20 border border-cyan-300/30 flex items-center justify-center shrink-0">
              <Film size={22} className="text-cyan-200" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Elegir vídeo MP4 animado</p>
              <p className="text-xs text-slate-300/75 truncate mt-0.5">
                {background.type === 'video' && background.customMediaName
                  ? background.customMediaName
                  : 'Reproducción en bucle y completamente silencioso'}
              </p>
            </div>
          </button>
        </div>

        {/* Built-in Presets */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-slate-300/85">Escenas integradas</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.values(PRESET_BACKGROUNDS).map((preset) => {
              const selected =
                background.type === 'preset' && background.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPresetBackground(preset.id)}
                  className={`relative rounded-2xl overflow-hidden border text-left transition-all h-28 group ${
                    selected
                      ? 'border-cyan-300/80 ring-2 ring-cyan-400/30'
                      : 'border-white/15 hover:border-white/30'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 select-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="relative h-full p-4 flex flex-col justify-end">
                    <p className="text-sm font-semibold text-white">{preset.name}</p>
                    <p className="text-xs text-slate-300/80">{preset.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 2: Optical Glass & Media Calibration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="liquid-glass rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal size={18} className="text-cyan-300" />
            <h3 className="text-lg font-display font-semibold text-white">
              Calibración óptica del cristal
            </h3>
          </div>

          <div className="space-y-4">
            {/* Blur */}
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">Intensidad del desenfoque real</span>
                <span className="font-mono-tabular text-cyan-200">{background.blur} px</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={background.blur}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: { ...prev.background, blur: Number(e.target.value) },
                  }))
                }
                className="glass-range w-full"
              />
            </label>

            {/* Refraction distortion */}
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">Distorsión de refracción del cristal</span>
                <span className="font-mono-tabular text-cyan-200">{background.refraction}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={background.refraction}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: { ...prev.background, refraction: Number(e.target.value) },
                  }))
                }
                className="glass-range w-full"
              />
            </label>

            {/* Darkness */}
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">Oscuridad del fondo</span>
                <span className="font-mono-tabular text-cyan-200">{background.darkness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={1}
                value={background.darkness}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: { ...prev.background, darkness: Number(e.target.value) },
                  }))
                }
                className="glass-range w-full"
              />
            </label>

            {/* Brightness */}
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">Brillo del fondo</span>
                <span className="font-mono-tabular text-cyan-200">{background.brightness}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={1}
                value={background.brightness}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: { ...prev.background, brightness: Number(e.target.value) },
                  }))
                }
                className="glass-range w-full"
              />
            </label>

            {/* Saturation */}
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">Saturación cromática</span>
                <span className="font-mono-tabular text-cyan-200">{background.saturation}%</span>
              </div>
              <input
                type="range"
                min={40}
                max={180}
                step={1}
                value={background.saturation}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: { ...prev.background, saturation: Number(e.target.value) },
                  }))
                }
                className="glass-range w-full"
              />
            </label>
          </div>
        </div>

        {/* Section 3: Lighting Colors, Appearance & Motion */}
        <div className="liquid-glass rounded-3xl p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <Sparkles size={18} className="text-violet-300" />
            <h3 className="text-lg font-display font-semibold text-white">
              Iluminación y estilo del reproductor
            </h3>
          </div>

          {/* Lighting Colors */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-300">Colores de iluminación ambiental</p>
            <div className="grid grid-cols-2 gap-2.5">
              {LIGHTING_OPTIONS.map((opt) => {
                const active = settings.lighting === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({ ...prev, lighting: opt.id }))
                    }
                    className={`px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all min-h-[46px] ${
                      active
                        ? 'border-cyan-300/65 bg-white/[0.12] text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-gradient-to-tr ${opt.swatch} shrink-0`}
                    />
                    <span className="text-xs font-medium truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Player Glass Appearance */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-300">Apariencia del cristal</p>
            <div className="grid grid-cols-3 gap-2">
              {APPEARANCE_OPTIONS.map((opt) => {
                const active = settings.appearance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({ ...prev, appearance: opt.id }))
                    }
                    className={`px-3 py-2.5 rounded-2xl border text-left transition-all ${
                      active
                        ? 'border-cyan-300/65 bg-white/[0.12] text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{opt.label}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Motion & Audio-Reactive Switches */}
          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-white">Animaciones fluidas</p>
                <p className="text-xs text-slate-400">
                  Transiciones suaves, flotación de portada y reflejos de cristal
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.animationsEnabled}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    animationsEnabled: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-cyan-400 rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-white">Iluminación reactiva a la música</p>
                <p className="text-xs text-slate-400">
                  Pulso ambiental sincronizado con las frecuencias graves en tiempo real
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.audioReactiveGlow}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    audioReactiveGlow: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-cyan-400 rounded cursor-pointer"
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
});
SettingsPanel.displayName = 'SettingsPanel';
