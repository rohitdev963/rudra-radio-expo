import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, AudioItem, DEFAULT_SETTINGS, Playlist, RADIO_PRESETS } from '../types/audio';
import { isSafeArtworkUrl, isSafeLocalAudioUri, isSafePublicHttpsUrl, sanitizeDisplayText } from './security';
import { formatStationSubtitle, formatStationTitle } from '../utils/format';

const KEYS = {
  favorites: '@rudra_radio_expo:favorites_v1',
  recents: '@rudra_radio_expo:recents_v1',
  imported: '@rudra_radio_expo:imported_music_v1',
  customStations: '@rudra_radio_expo:custom_stations_v1',
  playlists: '@rudra_radio_expo:playlists_v1',
  settings: '@rudra_radio_expo:settings_v1',
} as const;

const MAX_FAVORITES = 80;
const MAX_RECENTS = 25;
const MAX_IMPORTED = 200;
const MAX_CUSTOM_STATIONS = 50;
const MAX_PLAYLISTS = 30;
const MAX_PLAYLIST_ITEMS = 200;

function sanitizeItems(raw: unknown, allowLocal: boolean): AudioItem[] {
  if (!Array.isArray(raw)) return [];
  const out: AudioItem[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const item = row as Partial<AudioItem>;
    if (typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
    if (typeof item.streamUrl !== 'string' || !item.streamUrl) continue;

    const isRadio = item.isLiveRadio === true;
    const safeUrl = isRadio
      ? isSafePublicHttpsUrl(item.streamUrl)
      : allowLocal && isSafeLocalAudioUri(item.streamUrl);
    if (!safeUrl) continue;

    const safeArt =
      typeof item.artworkUrl === 'string' && isSafeArtworkUrl(item.artworkUrl)
        ? item.artworkUrl
        : undefined;

    seen.add(item.id);
    const rawTitle = typeof item.title === 'string' && item.title.trim() ? item.title : 'Audio';
    const rawSubtitle = typeof item.subtitle === 'string' ? item.subtitle : isRadio ? 'Live Radio' : 'Local Music';
    out.push({
      id: item.id,
      title: isRadio ? formatStationTitle(rawTitle) : rawTitle,
      subtitle: isRadio ? formatStationSubtitle(item.country, item.tags, item.codec, item.bitrateKbps) || rawSubtitle : rawSubtitle,
      streamUrl: item.streamUrl,
      artworkUrl: safeArt,
      isLiveRadio: isRadio,
      country: typeof item.country === 'string' ? item.country : undefined,
      tags: typeof item.tags === 'string' ? item.tags : undefined,
      codec: typeof item.codec === 'string' ? item.codec : undefined,
      bitrateKbps: typeof item.bitrateKbps === 'number' ? item.bitrateKbps : undefined,
      durationMs: typeof item.durationMs === 'number' ? item.durationMs : undefined,
      album: typeof item.album === 'string' ? item.album : undefined,
      artist: typeof item.artist === 'string' ? item.artist : undefined,
      source: item.source,
    });
  }
  return out;
}

export async function loadFavorites(): Promise<AudioItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.favorites);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw), false);
  } catch {
    return [];
  }
}

export async function saveFavorites(items: AudioItem[]): Promise<void> {
  const safe = items.filter((i) => i.isLiveRadio && isSafePublicHttpsUrl(i.streamUrl)).slice(0, MAX_FAVORITES);
  await AsyncStorage.setItem(KEYS.favorites, JSON.stringify(safe));
}

export async function loadRecents(): Promise<AudioItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.recents);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw), true);
  } catch {
    return [];
  }
}

export async function saveRecents(items: AudioItem[]): Promise<void> {
  const safe = items
    .filter((i) => (i.isLiveRadio ? isSafePublicHttpsUrl(i.streamUrl) : isSafeLocalAudioUri(i.streamUrl)))
    .slice(0, MAX_RECENTS);
  await AsyncStorage.setItem(KEYS.recents, JSON.stringify(safe));
}

export async function loadImportedTracks(): Promise<AudioItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.imported);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw), true).filter((i) => !i.isLiveRadio);
  } catch {
    return [];
  }
}

export async function saveImportedTracks(items: AudioItem[]): Promise<void> {
  const safe = items.filter((i) => !i.isLiveRadio && isSafeLocalAudioUri(i.streamUrl)).slice(0, MAX_IMPORTED);
  await AsyncStorage.setItem(KEYS.imported, JSON.stringify(safe));
}

const VALID_PRESET_IDS = new Set(RADIO_PRESETS.map((p) => p.id));

function sanitizePartialSettings(raw: unknown): Partial<AppSettings> {
  if (!raw || typeof raw !== 'object') return {};
  const parsed = raw as Record<string, unknown>;
  const out: Partial<AppSettings> = {};
  if (typeof parsed.autoReconnect === 'boolean') out.autoReconnect = parsed.autoReconnect;
  if (typeof parsed.lastPreset === 'string' && VALID_PRESET_IDS.has(parsed.lastPreset)) {
    out.lastPreset = parsed.lastPreset;
  }
  if (typeof parsed.shuffleEnabled === 'boolean') out.shuffleEnabled = parsed.shuffleEnabled;
  if (parsed.repeatMode === 'all' || parsed.repeatMode === 'one' || parsed.repeatMode === 'off') {
    out.repeatMode = parsed.repeatMode;
  }
  if (
    parsed.playerTheme === 'charcoal' ||
    parsed.playerTheme === 'aurora' ||
    parsed.playerTheme === 'sunset' ||
    parsed.playerTheme === 'starfield' ||
    parsed.playerTheme === 'synth'
  ) {
    out.playerTheme = parsed.playerTheme;
  }
  if (
    parsed.artworkStyle === 'cover' ||
    parsed.artworkStyle === 'vinyl' ||
    parsed.artworkStyle === 'cassette'
  ) {
    out.artworkStyle = parsed.artworkStyle;
  }
  if (typeof parsed.daylightMood === 'boolean') out.daylightMood = parsed.daylightMood;
  if (typeof parsed.hideShortClips === 'boolean') out.hideShortClips = parsed.hideShortClips;
  return out;
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...sanitizePartialSettings(JSON.parse(raw)),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export async function clearStoredList(key: 'favorites' | 'recents' | 'imported' | 'customStations' | 'playlists'): Promise<void> {
  await AsyncStorage.removeItem(KEYS[key]);
}

export async function loadCustomStations(): Promise<AudioItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.customStations);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw), false).filter((i) => i.isLiveRadio);
  } catch {
    return [];
  }
}

export async function saveCustomStations(items: AudioItem[]): Promise<void> {
  const safe = items
    .filter((i) => i.isLiveRadio && isSafePublicHttpsUrl(i.streamUrl))
    .slice(0, MAX_CUSTOM_STATIONS);
  await AsyncStorage.setItem(KEYS.customStations, JSON.stringify(safe));
}

function sanitizePlaylists(raw: unknown): Playlist[] {
  if (!Array.isArray(raw)) return [];
  const out: Playlist[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const p = row as Partial<Playlist>;
    if (typeof p.id !== 'string' || !p.id || seen.has(p.id)) continue;
    const name = sanitizeDisplayText(p.name, 48);
    if (!name) continue;
    seen.add(p.id);
    out.push({
      id: p.id,
      name,
      items: sanitizeItems(p.items, true).slice(0, MAX_PLAYLIST_ITEMS),
      createdAt: typeof p.createdAt === 'number' && Number.isFinite(p.createdAt) ? p.createdAt : Date.now(),
    });
    if (out.length >= MAX_PLAYLISTS) break;
  }
  return out;
}

export async function loadPlaylists(): Promise<Playlist[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.playlists);
    if (!raw) return [];
    return sanitizePlaylists(JSON.parse(raw));
  } catch {
    return [];
  }
}

export async function savePlaylists(playlists: Playlist[]): Promise<void> {
  const safe = sanitizePlaylists(playlists);
  await AsyncStorage.setItem(KEYS.playlists, JSON.stringify(safe));
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  favorites: AudioItem[];
  customStations: AudioItem[];
  playlists: Playlist[];
  settings: AppSettings;
}

export function buildBackupJson(data: {
  favorites: AudioItem[];
  customStations: AudioItem[];
  playlists: Playlist[];
  settings: AppSettings;
}): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    favorites: data.favorites.filter((i) => i.isLiveRadio && isSafePublicHttpsUrl(i.streamUrl)).slice(0, MAX_FAVORITES),
    customStations: data.customStations.filter((i) => i.isLiveRadio && isSafePublicHttpsUrl(i.streamUrl)).slice(0, MAX_CUSTOM_STATIONS),
    playlists: sanitizePlaylists(data.playlists),
    settings: data.settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string): {
  favorites: AudioItem[];
  customStations: AudioItem[];
  playlists: Playlist[];
  settings: Partial<AppSettings>;
} | null {
  if (!raw || raw.length > 512_000) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BackupPayload>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      favorites: sanitizeItems(parsed.favorites, false).filter((i) => i.isLiveRadio).slice(0, MAX_FAVORITES),
      customStations: sanitizeItems(parsed.customStations, false).filter((i) => i.isLiveRadio).slice(0, MAX_CUSTOM_STATIONS),
      playlists: sanitizePlaylists(parsed.playlists),
      settings: sanitizePartialSettings(parsed.settings),
    };
  } catch {
    return null;
  }
}
