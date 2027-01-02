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
  recentSearches: '@rudra_radio_expo:recent_searches_v1',
  quickDial: '@rudra_radio_expo:quick_dial_v1',
  streamHealth: '@rudra_radio_expo:stream_health_v1',
  presetCachePrefix: '@rudra_radio_expo:preset_cache_v1:',
} as const;

const MAX_RECENT_SEARCHES = 6;
export const QUICK_DIAL_SLOTS = 5;
const MAX_HEALTH_ENTRIES = 120;

const MAX_CACHED_PRESET_ITEMS = 40;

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
    parsed.playerTheme === 'synth' ||
    parsed.playerTheme === 'matrix'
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
  if (typeof parsed.hapticsEnabled === 'boolean') out.hapticsEnabled = parsed.hapticsEnabled;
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

export async function loadCachedPreset(presetId: string): Promise<AudioItem[]> {
  if (!VALID_PRESET_IDS.has(presetId)) return [];
  try {
    const raw = await AsyncStorage.getItem(`${KEYS.presetCachePrefix}${presetId}`);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw), false)
      .filter((i) => i.isLiveRadio)
      .slice(0, MAX_CACHED_PRESET_ITEMS);
  } catch {
    return [];
  }
}

export async function saveCachedPreset(presetId: string, items: AudioItem[]): Promise<void> {
  if (!VALID_PRESET_IDS.has(presetId)) return;
  const safe = items
    .filter((i) => i.isLiveRadio && isSafePublicHttpsUrl(i.streamUrl))
    .slice(0, MAX_CACHED_PRESET_ITEMS);
  if (safe.length === 0) return;
  await AsyncStorage.setItem(`${KEYS.presetCachePrefix}${presetId}`, JSON.stringify(safe));
}

export async function clearAllPresetCaches(): Promise<void> {
  const keys = Array.from(VALID_PRESET_IDS).map((id) => `${KEYS.presetCachePrefix}${id}`);
  try {
    await AsyncStorage.multiRemove(keys);
  } catch {
    // ignore cache clear failure
  }
}

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.recentSearches);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const row of arr) {
      if (typeof row !== 'string') continue;
      const clean = sanitizeDisplayText(row, 48);
      if (clean.length < 2) continue;
      const k = clean.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(clean);
      if (out.length >= MAX_RECENT_SEARCHES) break;
    }
    return out;
  } catch {
    return [];
  }
}

export async function saveRecentSearches(queries: string[]): Promise<void> {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const q of queries) {
    const clean = sanitizeDisplayText(q, 48);
    if (clean.length < 2) continue;
    const k = clean.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(clean);
    if (out.length >= MAX_RECENT_SEARCHES) break;
  }
  await AsyncStorage.setItem(KEYS.recentSearches, JSON.stringify(out));
}

export async function loadQuickDial(): Promise<(AudioItem | null)[]> {
  const empty = Array<AudioItem | null>(QUICK_DIAL_SLOTS).fill(null);
  try {
    const raw = await AsyncStorage.getItem(KEYS.quickDial);
    if (!raw) return empty;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return empty;
    return empty.map((_, idx) => {
      const entry = arr[idx];
      if (!entry || typeof entry !== 'object') return null;
      const safe = sanitizeItems([entry], false).filter((i) => i.isLiveRadio);
      return safe[0] ?? null;
    });
  } catch {
    return empty;
  }
}

export async function saveQuickDial(slots: (AudioItem | null)[]): Promise<void> {
  const payload = Array.from({ length: QUICK_DIAL_SLOTS }, (_, idx) => {
    const entry = slots[idx];
    if (!entry || !entry.isLiveRadio || !isSafePublicHttpsUrl(entry.streamUrl)) return null;
    return entry;
  });
  await AsyncStorage.setItem(KEYS.quickDial, JSON.stringify(payload));
}

export async function loadStreamHealth(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.streamHealth);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    let count = 0;
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (count >= MAX_HEALTH_ENTRIES) break;
      if (typeof v === 'number' && Number.isFinite(v) && v > 0 && k.length <= 2048) {
        out[k] = Math.min(20, Math.floor(v));
        count += 1;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export async function saveStreamHealth(map: Record<string, number>): Promise<void> {
  const trimmed: Record<string, number> = {};
  const entries = Object.entries(map).filter(([, v]) => v > 0).slice(-MAX_HEALTH_ENTRIES);
  for (const [k, v] of entries) {
    trimmed[k] = Math.min(20, Math.floor(v));
  }
  await AsyncStorage.setItem(KEYS.streamHealth, JSON.stringify(trimmed));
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
