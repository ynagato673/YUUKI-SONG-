import { SynthPreset, Track } from '../types/music';

interface SynthRecipe {
  bpm: number;
  chords: number[][];
  arpPattern: number[];
  padWaveform: OscillatorType;
  leadWaveform: OscillatorType;
  filterCutoff: number;
}

const SYNTH_RECIPES: Record<SynthPreset, SynthRecipe> = {
  nocturne: {
    bpm: 78,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    arpPattern: [0, 2, 1, 3, 2, 3, 1, 2],
    padWaveform: 'sine',
    leadWaveform: 'triangle',
    filterCutoff: 1350,
  },
  turquoise: {
    bpm: 92,
    chords: [
      [146.83, 220.0, 261.63, 349.23], // Dm9
      [196.0, 246.94, 293.66, 349.23], // G7
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
    arpPattern: [0, 1, 2, 3, 3, 2, 1, 0],
    padWaveform: 'triangle',
    leadWaveform: 'sine',
    filterCutoff: 1750,
  },
  horizon: {
    bpm: 72,
    chords: [
      [164.81, 246.94, 329.63, 392.0], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [196.0, 246.94, 293.66, 370.0], // Gmaj7
      [146.83, 220.0, 293.66, 370.0], // Dmaj7
    ],
    arpPattern: [0, 2, 3, 1, 2, 0, 3, 1],
    padWaveform: 'sine',
    leadWaveform: 'sine',
    filterCutoff: 1150,
  },
  velvet: {
    bpm: 98,
    chords: [
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [138.59, 174.61, 207.65, 261.63], // Dbmaj7
      [155.56, 196.0, 233.08, 311.13], // Eb6
      [130.81, 155.56, 196.0, 261.63], // Cm7
    ],
    arpPattern: [0, 3, 1, 2, 0, 2, 3, 1],
    padWaveform: 'sawtooth',
    leadWaveform: 'triangle',
    filterCutoff: 1050,
  },
  luminous: {
    bpm: 104,
    chords: [
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [146.83, 220.0, 293.66, 369.99], // Dmaj7
      [220.0, 277.18, 329.63, 415.3], // Amaj7
    ],
    arpPattern: [0, 1, 3, 2, 1, 3, 2, 0],
    padWaveform: 'triangle',
    leadWaveform: 'sine',
    filterCutoff: 1900,
  },
  prism: {
    bpm: 86,
    chords: [
      [207.65, 246.94, 311.13, 392.0], // G#m7-ish
      [164.81, 207.65, 246.94, 311.13], // Emaj7
      [185.0, 220.0, 277.18, 329.63], // F#m7
      [246.94, 311.13, 369.99, 440.0], // B7sus
    ],
    arpPattern: [3, 1, 2, 0, 2, 3, 1, 0],
    padWaveform: 'sine',
    leadWaveform: 'triangle',
    filterCutoff: 1500,
  },
};

export interface AudioBands {
  subBass: number;
  bass: number;
  lowMid: number;
  mid: number;
  high: number;
  beatPulse: number;
  overall: number;
}

export interface EngineCallbacks {
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onPlayStateChange: (playing: boolean) => void;
}

export class YuukiAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private activeTrack: Track | null = null;
  private isPlaying = false;
  private volume = 0.78;
  private synthElapsed = 0;
  private synthLastTick = 0;
  private synthStepIndex = 0;
  private synthTimerId: number | null = null;
  private rafProgressId: number | null = null;

  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(1024));
  private waveBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(2048));
  private movingBassAvg = 0;
  private beatEnvelope = 0;
  private lastBandSampleTime = 0;

  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  private ensureContext(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.62;
      this.analyser.minDecibels = -85;
      this.analyser.maxDecibels = -18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.waveBuffer = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'auto';

      this.audioEl.addEventListener('ended', () => {
        this.isPlaying = false;
        this.callbacks.onPlayStateChange(false);
        this.callbacks.onTrackEnded();
      });

      this.audioEl.addEventListener('timeupdate', () => {
        if (this.activeTrack?.sourceType === 'local' && this.audioEl) {
          const dur = Number.isFinite(this.audioEl.duration)
            ? this.audioEl.duration
            : this.activeTrack.duration;
          this.callbacks.onTimeUpdate(this.audioEl.currentTime, dur);
        }
      });
    }
    return this.audioEl;
  }

  private stopSynthScheduler(): void {
    if (this.synthTimerId !== null) {
      window.clearInterval(this.synthTimerId);
      this.synthTimerId = null;
    }
    if (this.rafProgressId !== null) {
      cancelAnimationFrame(this.rafProgressId);
      this.rafProgressId = null;
    }
  }

  public loadTrack(track: Track, autoPlay = true): void {
    this.stopSynthScheduler();

    if (this.audioEl) {
      this.audioEl.pause();
    }

    this.activeTrack = track;
    this.synthElapsed = 0;
    this.synthStepIndex = 0;
    this.callbacks.onTimeUpdate(0, track.duration);

    if (track.sourceType === 'local' && track.objectUrl) {
      this.ensureContext();
      const el = this.ensureAudioElement();
      if (!this.mediaSource && this.ctx && this.analyser) {
        this.mediaSource = this.ctx.createMediaElementSource(el);
        this.mediaSource.connect(this.analyser);
      }
      el.src = track.objectUrl;
      el.load();
      if (autoPlay) {
        void this.play();
      } else {
        this.isPlaying = false;
        this.callbacks.onPlayStateChange(false);
      }
    } else {
      if (autoPlay) {
        void this.play();
      } else {
        this.isPlaying = false;
        this.callbacks.onPlayStateChange(false);
      }
    }
  }

  public async play(): Promise<void> {
    if (!this.activeTrack) return;
    this.ensureContext();

    if (this.activeTrack.sourceType === 'local') {
      const el = this.ensureAudioElement();
      try {
        await el.play();
        this.isPlaying = true;
        this.callbacks.onPlayStateChange(true);
      } catch {
        this.isPlaying = false;
        this.callbacks.onPlayStateChange(false);
      }
      return;
    }

    this.isPlaying = true;
    this.callbacks.onPlayStateChange(true);
    this.startSynthScheduler();
  }

  public pause(): void {
    if (this.activeTrack?.sourceType === 'local' && this.audioEl) {
      this.audioEl.pause();
    }
    this.stopSynthScheduler();
    this.isPlaying = false;
    this.callbacks.onPlayStateChange(false);
  }

  public seek(seconds: number): void {
    if (!this.activeTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.activeTrack.duration));

    if (this.activeTrack.sourceType === 'local' && this.audioEl) {
      this.audioEl.currentTime = clamped;
      this.callbacks.onTimeUpdate(clamped, this.activeTrack.duration);
    } else {
      this.synthElapsed = clamped;
      this.synthLastTick = performance.now();
      this.callbacks.onTimeUpdate(clamped, this.activeTrack.duration);
    }
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  private startSynthScheduler(): void {
    this.stopSynthScheduler();
    if (!this.activeTrack || !this.ctx || !this.analyser) return;

    const preset = this.activeTrack.synthPreset ?? 'nocturne';
    const recipe = SYNTH_RECIPES[preset];
    const stepMs = (60 / recipe.bpm / 2) * 1000;

    this.synthLastTick = performance.now();
    let lastEmit = this.synthLastTick;

    // Trigger immediate chord note so audio begins instantaneously
    this.triggerSynthStep(recipe);

    this.synthTimerId = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.triggerSynthStep(recipe);
    }, stepMs);

    const tickProgress = (now: number) => {
      if (!this.isPlaying || !this.activeTrack) return;
      const delta = (now - this.synthLastTick) / 1000;
      this.synthLastTick = now;
      this.synthElapsed += delta;

      if (this.synthElapsed >= this.activeTrack.duration) {
        this.synthElapsed = this.activeTrack.duration;
        this.callbacks.onTimeUpdate(this.synthElapsed, this.activeTrack.duration);
        this.stopSynthScheduler();
        this.isPlaying = false;
        this.callbacks.onPlayStateChange(false);
        this.callbacks.onTrackEnded();
        return;
      }

      if (now - lastEmit >= 250) {
        lastEmit = now;
        this.callbacks.onTimeUpdate(this.synthElapsed, this.activeTrack.duration);
      }
      this.rafProgressId = requestAnimationFrame(tickProgress);
    };

    this.rafProgressId = requestAnimationFrame(tickProgress);
  }

  private triggerSynthStep(recipe: SynthRecipe): void {
    if (!this.ctx || !this.analyser) return;
    const now = this.ctx.currentTime;
    const stepInBar = this.synthStepIndex % 8;
    const chordIndex = Math.floor(this.synthStepIndex / 8) % recipe.chords.length;
    const chord = recipe.chords[chordIndex];

    // Warm resonant low-pass filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(recipe.filterCutoff, now);
    filter.Q.setValueAtTime(1.8, now);
    filter.connect(this.analyser);

    // Every bar start, trigger lush ambient chord pad + deep sub bass
    if (stepInBar === 0) {
      const barDuration = (60 / recipe.bpm) * 4;
      chord.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = recipe.padWaveform;
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 1.5) * 6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.065, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.032, now + barDuration * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + barDuration);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + barDuration + 0.05);
      });

      // Sub bass foundation
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(chord[0] / 2, now);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.exponentialRampToValueAtTime(0.16, now + 0.12);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + barDuration * 0.9);
      subOsc.connect(subGain);
      subGain.connect(this.analyser);
      subOsc.start(now);
      subOsc.stop(now + barDuration);
    }

    // Soft glass pluck arpeggio
    const noteDegree = recipe.arpPattern[stepInBar];
    const leadFreq = chord[noteDegree % chord.length] * 2;
    const leadOsc = this.ctx.createOscillator();
    const leadGain = this.ctx.createGain();
    leadOsc.type = recipe.leadWaveform;
    leadOsc.frequency.setValueAtTime(leadFreq, now);

    const pluckLen = 60 / recipe.bpm / 1.4;
    leadGain.gain.setValueAtTime(0.0001, now);
    leadGain.gain.exponentialRampToValueAtTime(0.09, now + 0.025);
    leadGain.gain.exponentialRampToValueAtTime(0.0001, now + pluckLen);

    leadOsc.connect(leadGain);
    leadGain.connect(filter);
    leadOsc.start(now);
    leadOsc.stop(now + pluckLen + 0.04);

    // Subtle soft pulse kick on beats 0 and 4
    if (stepInBar === 0 || stepInBar === 4) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(110, now);
      kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

      kickGain.gain.setValueAtTime(0.18, now);
      kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      kickOsc.connect(kickGain);
      kickGain.connect(this.analyser);
      kickOsc.start(now);
      kickOsc.stop(now + 0.24);
    }

    this.synthStepIndex += 1;
  }

  public getSampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  public getFftSize(): number {
    return this.analyser?.fftSize ?? 2048;
  }

  public getFrequencyData(): Uint8Array {
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      return this.freqBuffer;
    }
    this.freqBuffer.fill(0);
    return this.freqBuffer;
  }

  public getWaveformData(): Uint8Array {
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteTimeDomainData(this.waveBuffer);
      return this.waveBuffer;
    }
    this.waveBuffer.fill(128);
    return this.waveBuffer;
  }

  public getAudioBands(): AudioBands {
    if (!this.analyser || !this.isPlaying) {
      this.movingBassAvg *= 0.85;
      this.beatEnvelope *= 0.8;
      return {
        subBass: 0,
        bass: 0,
        lowMid: 0,
        mid: 0,
        high: 0,
        beatPulse: 0,
        overall: 0,
      };
    }

    this.analyser.getByteFrequencyData(this.freqBuffer);
    const binHz = this.getSampleRate() / this.getFftSize();

    const readBand = (lowHz: number, highHz: number): number => {
      const startBin = Math.max(1, Math.floor(lowHz / binHz));
      const endBin = Math.min(this.freqBuffer.length - 1, Math.max(startBin, Math.ceil(highHz / binHz)));
      let sum = 0;
      let peak = 0;
      const count = endBin - startBin + 1;
      for (let i = startBin; i <= endBin; i++) {
        const val = this.freqBuffer[i] / 255;
        sum += val;
        if (val > peak) peak = val;
      }
      const avg = sum / Math.max(1, count);
      return Math.min(1, avg * 0.55 + peak * 0.45);
    };

    const subBass = readBand(24, 70);
    const bass = readBand(70, 185);
    const lowMid = readBand(185, 500);
    const mid = readBand(500, 2400);
    const high = readBand(2400, 12000);
    const overall = subBass * 0.28 + bass * 0.28 + lowMid * 0.18 + mid * 0.16 + high * 0.1;

    const now = performance.now();
    if (now - this.lastBandSampleTime >= 10) {
      this.lastBandSampleTime = now;
      const instantBass = subBass * 0.58 + bass * 0.42;
      this.movingBassAvg = this.movingBassAvg * 0.9 + instantBass * 0.1;
      const threshold = Math.max(0.12, this.movingBassAvg * 1.12);
      if (instantBass > threshold) {
        const punch = Math.min(1, instantBass * 1.25);
        this.beatEnvelope = Math.max(this.beatEnvelope, punch);
      } else {
        this.beatEnvelope = Math.max(instantBass * 0.55, this.beatEnvelope * 0.87);
      }
    }

    return {
      subBass,
      bass,
      lowMid,
      mid,
      high,
      beatPulse: this.beatEnvelope,
      overall,
    };
  }

  public getBassEnergy(): number {
    const bands = this.getAudioBands();
    return Math.min(1, Math.max(bands.subBass, bands.bass) * 0.7 + bands.beatPulse * 0.45);
  }

  public destroy(): void {
    this.stopSynthScheduler();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
