export type TabId = 'radio' | 'music' | 'favorites' | 'settings';

export type RepeatMode = 'off' | 'all' | 'one';

export type SleepPreset = 0 | 15 | 30 | 45 | 60;

export type PlayerThemeId = 'charcoal' | 'aurora' | 'sunset' | 'starfield' | 'synth' | 'matrix';

export type ArtworkStyle = 'cover' | 'vinyl' | 'cassette';

export const SLEEP_PRESETS: readonly SleepPreset[] = [0, 15, 30, 45, 60];

export const PLAYBACK_RATES: readonly number[] = [0.75, 1, 1.25, 1.5, 2];

export interface Playlist {
  id: string;
  name: string;
  items: AudioItem[];
  createdAt: number;
}

export interface IcyLogEntry {
  title: string;
  stationTitle: string;
  at: number;
}

export interface AudioItem {
  id: string;
  title: string;
  subtitle: string;
  streamUrl: string;
  artworkUrl?: string;
  isLiveRadio: boolean;
  country?: string;
  tags?: string;
  codec?: string;
  bitrateKbps?: number;
  durationMs?: number;
  album?: string;
  artist?: string;
  source?: 'radio' | 'medialibrary' | 'picker';
}

export interface RadioPreset {
  id: string;
  label: string;
  path: string;
}

export const RADIO_PRESETS: readonly RadioPreset[] = [
  {
    id: 'india',
    label: 'India',
    path: '/json/stations/search?countrycode=IN&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40',
  },
  {
    id: 'lofi',
    label: 'Lo-Fi',
    path: '/json/stations/search?tag=lofi&hidebroken=true&is_https=true&order=votes&reverse=true&limit=40',
  },
  {
    id: 'hindi',
    label: 'Hindi',
    path: '/json/stations/search?language=hindi&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40',
  },
  {
    id: 'bollywood90s',
    label: '90s',
    path: '/json/stations/search?name=90s&countrycode=IN&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'punjabi',
    label: 'Punjabi',
    path: '/json/stations/search?language=punjabi&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'tamil',
    label: 'Tamil',
    path: '/json/stations/search?language=tamil&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'telugu',
    label: 'Telugu',
    path: '/json/stations/search?language=telugu&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'marathi',
    label: 'Marathi',
    path: '/json/stations/search?language=marathi&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'bhakti',
    label: 'Bhakti',
    path: '/json/stations/search?tag=devotional&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30',
  },
  {
    id: 'chill',
    label: 'Chill',
    path: '/json/stations/search?tag=chill&hidebroken=true&is_https=true&order=votes&reverse=true&limit=40',
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    path: '/json/stations/search?tag=synthwave&hidebroken=true&is_https=true&order=votes&reverse=true&limit=40',
  },
  {
    id: 'jazz',
    label: 'Jazz',
    path: '/json/stations/search?tag=jazz&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40',
  },
  {
    id: 'news',
    label: 'News',
    path: '/json/stations/search?tag=news&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40',
  },
  {
    id: 'top',
    label: 'Global Top',
    path: '/json/stations/search?hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40',
  },
] as const;

export interface AppSettings {
  autoReconnect: boolean;
  lastPreset: string;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  playerTheme: PlayerThemeId;
  artworkStyle: ArtworkStyle;
  daylightMood: boolean;
  hideShortClips: boolean;
  hapticsEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  autoReconnect: true,
  lastPreset: 'india',
  shuffleEnabled: false,
  repeatMode: 'off',
  playerTheme: 'aurora',
  artworkStyle: 'cover',
  daylightMood: false,
  hideShortClips: true,
  hapticsEnabled: true,
};
