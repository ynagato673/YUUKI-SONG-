import React, { useEffect, useRef } from 'react';
import { AudioBands, YuukiAudioEngine } from '../audio/AudioEngine';

export type VisualizerMode = 'waves' | 'equalizer' | 'mirror' | 'bass' | 'radial';

export const VISUALIZER_MODES: { id: VisualizerMode; label: string; title: string }[] = [
  { id: 'waves', label: 'Línea', title: 'Línea rítmica' },
  { id: 'equalizer', label: 'Barras', title: 'Barras espectrales' },
  { id: 'mirror', label: 'Espejo', title: 'Espectro simétrico' },
  { id: 'bass', label: 'Bajos', title: 'Pulso de bajos' },
  { id: 'radial', label: 'Orbital', title: 'Anillo rítmico' },
];

interface AudioVisualizerProps {
  engine: YuukiAudioEngine | null;
  isPlaying: boolean;
  mode: VisualizerMode;
  animationsEnabled: boolean;
  height?: number;
  className?: string;
}

const ZERO_BANDS: AudioBands = {
  subBass: 0,
  bass: 0,
  lowMid: 0,
  mid: 0,
  high: 0,
  beatPulse: 0,
  overall: 0,
};

function computeLogSpectrum(
  freq: Uint8Array,
  count: number,
  sampleRate: number,
  fftSize: number,
  minHz: number,
  maxHz: number,
  bands: AudioBands,
  out: Float32Array
): void {
  const binHz = sampleRate / fftSize;
  const maxBin = freq.length - 1;
  const ratio = maxHz / minHz;

  for (let i = 0; i < count; i++) {
    const fLow = minHz * Math.pow(ratio, i / count);
    const fHigh = minHz * Math.pow(ratio, (i + 1) / count);
    const bStart = Math.max(1, Math.floor(fLow / binHz));
    const bEnd = Math.min(maxBin, Math.max(bStart, Math.ceil(fHigh / binHz)));

    let sum = 0;
    let peak = 0;
    for (let b = bStart; b <= bEnd; b++) {
      const v = freq[b] / 255;
      sum += v;
      if (v > peak) peak = v;
    }
    const avg = sum / Math.max(1, bEnd - bStart + 1);
    let val = avg * 0.52 + peak * 0.48;

    // Accentuate sub-bass & bass punch in the low-end bars + subtle beat lift
    const normPos = i / Math.max(1, count - 1);
    if (normPos < 0.3) {
      val = Math.min(1, val * 1.18 + bands.beatPulse * (0.22 * (1 - normPos / 0.3)));
    } else {
      val = Math.min(1, val * 1.06 + bands.beatPulse * 0.06);
    }

    out[i] = val;
  }
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = React.memo(
  ({ engine, isPlaying, mode, animationsEnabled, height = 88, className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
      width: 300,
      height,
      dpr: 1,
    });
    const gradientRef = useRef<CanvasGradient | null>(null);
    const spectrumRef = useRef<Float32Array>(new Float32Array(64));
    const peaksRef = useRef<Float32Array>(new Float32Array(64));
    const bassHistoryRef = useRef<Float32Array>(new Float32Array(72));
    const bassSmoothRef = useRef<number>(0);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const updateDimensions = (w: number, h: number) => {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.max(1, Math.floor(w));
        const ch = Math.max(1, Math.floor(h));
        sizeRef.current = { width, height: ch, dpr };
        canvas.width = width * dpr;
        canvas.height = ch * dpr;

        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#A855F7');
        gradient.addColorStop(0.35, '#6366F1');
        gradient.addColorStop(0.68, '#38BDF8');
        gradient.addColorStop(1, '#22D3EE');
        gradientRef.current = gradient;
      };

      const initialRect = canvas.getBoundingClientRect();
      updateDimensions(initialRect.width || 300, initialRect.height || height);

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          updateDimensions(entry.contentRect.width, entry.contentRect.height);
        }
      });
      observer.observe(canvas);

      let rafId = 0;

      const renderFrame = (time: number) => {
        const { width, height: h, dpr } = sizeRef.current;
        const gradient = gradientRef.current;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, h);

        if (gradient) {
          const bands = isPlaying && engine ? engine.getAudioBands() : ZERO_BANDS;
          const freq = isPlaying && engine ? engine.getFrequencyData() : null;
          const wave = isPlaying && engine ? engine.getWaveformData() : null;
          const sampleRate = engine?.getSampleRate() ?? 48000;
          const fftSize = engine?.getFftSize() ?? 2048;

          const bassCombined = Math.min(1, bands.subBass * 0.52 + bands.bass * 0.48);
          bassSmoothRef.current = bassSmoothRef.current * 0.55 + bassCombined * 0.45;
          const bassLift = bassSmoothRef.current;

          if (mode === 'waves') {
            // Line equalizer tightly locked to real 2048-sample waveform + sub-bass beat displacement
            const points = 96;
            const buildWavePoints = (phaseShift: number, scale: number, bassWeight: number) => {
              const pts: { x: number; y: number }[] = [];
              for (let i = 0; i <= points; i++) {
                const t = i / points;
                const x = t * width;
                const envelope = Math.pow(Math.sin(t * Math.PI), 0.75);

                let realSample = 0;
                if (isPlaying && wave && wave.length > 0) {
                  // Average small window for ultra-clean rhythmic line without high-freq hash
                  const centerIdx = Math.floor(t * (wave.length - 1));
                  let sum = 0;
                  let count = 0;
                  for (let k = -3; k <= 3; k++) {
                    const idx = centerIdx + k;
                    if (idx >= 0 && idx < wave.length) {
                      sum += (wave[idx] - 128) / 128;
                      count++;
                    }
                  }
                  realSample = (sum / Math.max(1, count)) * (1.55 + bands.beatPulse * 0.9);
                }

                // Bass & beat rhythmic swell carrier so deep bass hits bend the whole line cleanly
                const bassWave =
                  Math.sin(t * Math.PI * 3.0 + time * 0.0045 + phaseShift) *
                    (isPlaying ? bassLift * bassWeight + bands.beatPulse * 0.28 : 0.04) +
                  Math.cos(t * Math.PI * 6.0 - time * 0.006 + phaseShift) *
                    (isPlaying ? bands.mid * 0.16 : 0.02);

                const displacement = (realSample * 0.68 + bassWave * 0.62) * scale;
                const clamped = Math.max(-0.92, Math.min(0.92, displacement));
                const y = h / 2 + clamped * (h * 0.44) * envelope;
                pts.push({ x, y });
              }
              return pts;
            };

            const strokeSmooth = (pts: { x: number; y: number }[]) => {
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let i = 1; i < pts.length - 1; i++) {
                const xc = (pts[i].x + pts[i + 1].x) / 2;
                const yc = (pts[i].y + pts[i + 1].y) / 2;
                ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
              }
              const last = pts[pts.length - 1];
              ctx.lineTo(last.x, last.y);
              ctx.stroke();
            };

            const primaryPts = buildWavePoints(0, 1.0, 0.58);
            const harmonicPts = buildWavePoints(1.7, 0.72, 0.42);

            // Soft bass glow ribbon behind main line (zero shadowBlur overhead)
            ctx.strokeStyle = gradient;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.globalAlpha = isPlaying ? 0.18 + bands.beatPulse * 0.22 : 0.08;
            ctx.lineWidth = 7 + bands.beatPulse * 4;
            strokeSmooth(primaryPts);

            // Secondary harmonic echo line
            ctx.globalAlpha = isPlaying ? 0.36 + bands.mid * 0.22 : 0.16;
            ctx.lineWidth = 1.5;
            strokeSmooth(harmonicPts);

            // Crisp primary rhythm line
            ctx.globalAlpha = isPlaying ? 0.94 : 0.38;
            ctx.lineWidth = 2.4 + bands.beatPulse * 0.9;
            strokeSmooth(primaryPts);
          } else if (mode === 'equalizer') {
            // Logarithmic bar spectrum with floating peak-hold caps
            const barCount = Math.min(40, Math.max(22, Math.floor(width / 10)));
            const spectrum = spectrumRef.current;
            const peaks = peaksRef.current;

            if (isPlaying && freq) {
              computeLogSpectrum(freq, barCount, sampleRate, fftSize, 28, 12000, bands, spectrum);
            } else {
              for (let i = 0; i < barCount; i++) {
                spectrum[i] = 0.06 + 0.025 * Math.sin(i * 0.45);
              }
            }

            const gap = 3.5;
            const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);

            ctx.fillStyle = gradient;
            for (let i = 0; i < barCount; i++) {
              let level = Math.max(0.06, spectrum[i]);
              if (!animationsEnabled && isPlaying) level *= 0.75;

              peaks[i] = Math.max(level, peaks[i] - (isPlaying ? 0.014 : 0.03));

              const barHeight = Math.max(4, level * (h - 8));
              const x = i * (barWidth + gap);
              const y = h - barHeight;

              ctx.globalAlpha = isPlaying ? 0.84 + bands.beatPulse * 0.14 : 0.34;
              ctx.beginPath();
              ctx.roundRect(x, y, barWidth, barHeight, Math.min(4, barWidth / 2));
              ctx.fill();

              // Peak-hold cap
              if (isPlaying) {
                const peakY = Math.max(2, h - peaks[i] * (h - 8) - 3);
                ctx.globalAlpha = 0.9;
                ctx.beginPath();
                ctx.roundRect(x, peakY, barWidth, 2, 1);
                ctx.fill();
              }
            }
          } else if (mode === 'mirror') {
            // Symmetric dual-direction spectrum expanding from glowing bass centerline
            const barCount = Math.min(44, Math.max(24, Math.floor(width / 9.5)));
            const spectrum = spectrumRef.current;
            const peaks = peaksRef.current;

            if (isPlaying && freq) {
              computeLogSpectrum(freq, barCount, sampleRate, fftSize, 30, 11000, bands, spectrum);
            } else {
              for (let i = 0; i < barCount; i++) {
                spectrum[i] = 0.08 + 0.04 * Math.sin(i * 0.5);
              }
            }

            const gap = 3;
            const barWidth = Math.max(2.5, (width - gap * (barCount - 1)) / barCount);
            const midY = h / 2;

            // Bass-reactive horizon guide line
            ctx.strokeStyle = gradient;
            ctx.globalAlpha = isPlaying ? 0.3 + bands.beatPulse * 0.45 : 0.18;
            ctx.lineWidth = 1.2 + bands.beatPulse * 1.4;
            ctx.beginPath();
            ctx.moveTo(0, midY);
            ctx.lineTo(width, midY);
            ctx.stroke();

            ctx.fillStyle = gradient;
            for (let i = 0; i < barCount; i++) {
              const level = Math.max(0.05, spectrum[i]);
              peaks[i] = Math.max(level, peaks[i] - 0.015);

              const halfH = Math.max(2, level * (h * 0.45));
              const x = i * (barWidth + gap);

              ctx.globalAlpha = isPlaying ? 0.88 : 0.34;
              ctx.beginPath();
              ctx.roundRect(x, midY - halfH, barWidth, halfH * 2, Math.min(4, barWidth / 2));
              ctx.fill();

              if (isPlaying) {
                const peakOffset = peaks[i] * (h * 0.45) + 2;
                ctx.globalAlpha = 0.72;
                ctx.fillRect(x, Math.max(1, midY - peakOffset), barWidth, 1.5);
                ctx.fillRect(x, Math.min(h - 2.5, midY + peakOffset - 1.5), barWidth, 1.5);
              }
            }
          } else if (mode === 'bass') {
            // Dedicated Sub-Bass & Beat Pulse Equalizer: rolling bass history ribbon + low-end bars
            const hist = bassHistoryRef.current;
            const pulseSample = isPlaying
              ? Math.min(1, bands.subBass * 0.55 + bands.bass * 0.3 + bands.beatPulse * 0.45)
              : 0.05;

            for (let i = 0; i < hist.length - 1; i++) {
              hist[i] = hist[i + 1];
            }
            hist[hist.length - 1] = pulseSample;

            // Background filled bass pulse curve
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let i = 0; i < hist.length; i++) {
              const x = (i / (hist.length - 1)) * width;
              const y = h - Math.max(4, hist[i] * (h - 10));
              ctx.lineTo(x, y);
            }
            ctx.lineTo(width, h);
            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.globalAlpha = isPlaying ? 0.16 + bands.beatPulse * 0.14 : 0.08;
            ctx.fill();

            // Crisp bass envelope stroke
            ctx.beginPath();
            for (let i = 0; i < hist.length; i++) {
              const x = (i / (hist.length - 1)) * width;
              const y = h - Math.max(4, hist[i] * (h - 10));
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = gradient;
            ctx.globalAlpha = isPlaying ? 0.92 : 0.35;
            ctx.lineWidth = 2.2 + bands.beatPulse * 1.4;
            ctx.stroke();

            // Foreground 16-band low-end & rhythm pillars (24Hz - 2200Hz focus)
            const barCount = 16;
            const spectrum = spectrumRef.current;
            if (isPlaying && freq) {
              computeLogSpectrum(freq, barCount, sampleRate, fftSize, 24, 2200, bands, spectrum);
            } else {
              for (let i = 0; i < barCount; i++) {
                spectrum[i] = 0.08;
              }
            }

            const gap = Math.max(4, width * 0.015);
            const barWidth = Math.max(5, (width - gap * (barCount - 1)) / barCount);
            ctx.fillStyle = gradient;
            for (let i = 0; i < barCount; i++) {
              const val = Math.max(0.06, spectrum[i]);
              const bh = val * (h * 0.72);
              const x = i * (barWidth + gap);
              ctx.globalAlpha = isPlaying ? 0.42 + val * 0.42 : 0.2;
              ctx.beginPath();
              ctx.roundRect(x, h - bh, barWidth, bh, Math.min(5, barWidth / 2));
              ctx.fill();
            }
          } else {
            // 'radial' (Orbital): Circular rhythm & bass-reactive equalizer ring
            const rayCount = 48;
            const spectrum = spectrumRef.current;
            if (isPlaying && freq) {
              computeLogSpectrum(freq, rayCount, sampleRate, fftSize, 28, 12000, bands, spectrum);
            } else {
              for (let i = 0; i < rayCount; i++) {
                spectrum[i] = 0.08 + 0.04 * Math.sin(i * 0.5);
              }
            }

            const cx = width / 2;
            const cy = h / 2;
            const maxOuter = Math.max(18, Math.min(width, h) * 0.44);
            const baseRadius = maxOuter * (0.46 + bands.beatPulse * 0.12 + bassLift * 0.08);
            const rotOffset = isPlaying && animationsEnabled ? time * 0.0005 : 0;

            // Inner bass pulse ring
            ctx.strokeStyle = gradient;
            ctx.globalAlpha = isPlaying ? 0.45 + bands.beatPulse * 0.45 : 0.25;
            ctx.lineWidth = 1.6 + bands.beatPulse * 2;
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius * 0.78, 0, Math.PI * 2);
            ctx.stroke();

            // Outer continuous rhythmic polygon + radial rays
            ctx.lineCap = 'round';
            for (let i = 0; i < rayCount; i++) {
              const angle = (i / rayCount) * Math.PI * 2 + rotOffset;
              const energy = spectrum[i];
              const rayLen = 4 + energy * (maxOuter - baseRadius + 10);
              const x1 = cx + Math.cos(angle) * baseRadius;
              const y1 = cy + Math.sin(angle) * baseRadius;
              const x2 = cx + Math.cos(angle) * (baseRadius + rayLen);
              const y2 = cy + Math.sin(angle) * (baseRadius + rayLen);

              ctx.globalAlpha = isPlaying ? 0.65 + energy * 0.35 : 0.32;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }

            // Secondary horizontal bass horizon pulse flanking the orbital core
            const wingGap = maxOuter + 12;
            if (width > maxOuter * 2.8) {
              const wingEnergy = isPlaying ? 0.25 + bands.beatPulse * 0.65 : 0.12;
              ctx.globalAlpha = wingEnergy;
              ctx.lineWidth = 1.5;
              const halfSpan = (cx - wingGap) * (0.45 + bassLift * 0.55);
              ctx.beginPath();
              ctx.moveTo(cx - wingGap, cy);
              ctx.lineTo(cx - wingGap - halfSpan, cy);
              ctx.moveTo(cx + wingGap, cy);
              ctx.lineTo(cx + wingGap + halfSpan, cy);
              ctx.stroke();
            }
          }
        }

        if (isPlaying && animationsEnabled) {
          rafId = requestAnimationFrame(renderFrame);
        }
      };

      rafId = requestAnimationFrame(renderFrame);

      return () => {
        observer.disconnect();
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [engine, isPlaying, mode, animationsEnabled, height]);

    return (
      <canvas
        ref={canvasRef}
        style={{ height: `${height}px` }}
        className={`w-full block ${className}`}
        aria-label={`Visualizador de audio: ${mode}`}
      />
    );
  }
);
AudioVisualizer.displayName = 'AudioVisualizer';
