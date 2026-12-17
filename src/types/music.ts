export type SynthPreset = 'nocturne' | 'turquoise' | 'horizon' | 'velvet' | 'luminous' | 'prism';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  folder: string;
  duration: number;
  coverUrl?: string;
  sourceType: 'synth' | 'local';
  synthPreset?: SynthPreset;
  objectUrl?: string;
  fileName?: string;
  addedAt: number;
  accentColor: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export type LibraryCategory =
  | 'all'
  | 'artists'
  | 'albums'
  | 'folders'
  | 'favorites'
  | 'playlists'
  | 'recent';

export type RepeatMode = 'off' | 'all' | 'one';

export type LightingTheme = 'aurora' | 'violet' | 'cobalt' | 'turquoise';

export type PlayerAppearance = 'prism' | 'frosted' | 'crystal';

export type BackgroundPresetId = 'aurora' | 'prism';

export interface BackgroundConfig {
  type: 'preset' | 'image' | 'video';
  presetId: BackgroundPresetId;
  customMediaName?: string;
  blur: number;
  refraction: number;
  darkness: number;
  brightness: number;
  saturation: number;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  username: string;
  bio: string;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  firstName: 'Yuuki',
  lastName: 'Listener',
  username: '@yuuki.music',
  bio: 'Feel the music, live the moment.',
};

export interface AppSettings {
  background: BackgroundConfig;
  lighting: LightingTheme;
  appearance: PlayerAppearance;
  animationsEnabled: boolean;
  audioReactiveGlow: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  background: {
    type: 'preset',
    presetId: 'aurora',
    blur: 14,
    refraction: 46,
    darkness: 24,
    brightness: 105,
    saturation: 125,
  },
  lighting: 'aurora',
  appearance: 'prism',
  animationsEnabled: true,
  audioReactiveGlow: true,
};
