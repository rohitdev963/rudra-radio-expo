export type TabId = 'radio' | 'music' | 'favorites' | 'settings';

export type RepeatMode = 'off' | 'all' | 'one';

export type SleepPreset = 0 | 15 | 30 | 45 | 60;

export const SLEEP_PRESETS: readonly SleepPreset[] = [0, 15, 30, 45, 60];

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
    path: '/json/stations/topclick/40?hidebroken=true',
  },
] as const;

export interface AppSettings {
  autoReconnect: boolean;
  lastPreset: string;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
}

export const DEFAULT_SETTINGS: AppSettings = {
  autoReconnect: true,
  lastPreset: 'india',
  shuffleEnabled: false,
  repeatMode: 'off',
};
