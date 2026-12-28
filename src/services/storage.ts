import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, AudioItem, DEFAULT_SETTINGS } from '../types/audio';
import { isSafeArtworkUrl, isSafeLocalAudioUri, isSafePublicHttpsUrl } from './security';
import { formatStationSubtitle, formatStationTitle } from '../utils/format';

const KEYS = {
  favorites: '@rudra_radio_expo:favorites_v1',
  recents: '@rudra_radio_expo:recents_v1',
  imported: '@rudra_radio_expo:imported_music_v1',
  settings: '@rudra_radio_expo:settings_v1',
} as const;

const MAX_FAVORITES = 80;
const MAX_RECENTS = 25;
const MAX_IMPORTED = 200;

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
      subtitle: isRadio ? formatStationSubtitle(item.country, item.tags) || rawSubtitle : rawSubtitle,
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

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      autoReconnect: typeof parsed.autoReconnect === 'boolean' ? parsed.autoReconnect : DEFAULT_SETTINGS.autoReconnect,
      lastPreset: typeof parsed.lastPreset === 'string' ? parsed.lastPreset : DEFAULT_SETTINGS.lastPreset,
      shuffleEnabled: typeof parsed.shuffleEnabled === 'boolean' ? parsed.shuffleEnabled : DEFAULT_SETTINGS.shuffleEnabled,
      repeatMode:
        parsed.repeatMode === 'all' || parsed.repeatMode === 'one' || parsed.repeatMode === 'off'
          ? parsed.repeatMode
          : DEFAULT_SETTINGS.repeatMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export async function clearStoredList(key: 'favorites' | 'recents' | 'imported'): Promise<void> {
  await AsyncStorage.removeItem(KEYS[key]);
}
