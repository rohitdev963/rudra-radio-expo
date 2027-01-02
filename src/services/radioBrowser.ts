import { AudioItem, RADIO_PRESETS } from '../types/audio';
import {
  isAllowedDirectoryHost,
  isSafeArtworkUrl,
  isSafePublicHttpsUrl,
  sanitizeDisplayText,
} from './security';
import { formatStationSubtitle, formatStationTitle } from '../utils/format';
import { clearAllPresetCaches, loadCachedPreset, saveCachedPreset } from './storage';

const USER_AGENT = 'RudraRadioExpo/1.0';
const DNS_HOST = 'all.api.radio-browser.info';
const FALLBACK_HOSTS: readonly string[] = [
  'de1.api.radio-browser.info',
  'fi1.api.radio-browser.info',
  'nl1.api.radio-browser.info',
  'at1.api.radio-browser.info',
];

const REQUEST_TIMEOUT_MS = 6500;
const MAX_JSON_BYTES = 1024 * 1024;
const CACHE_TTL_MS = 3 * 60_000;
const MIRROR_TTL_MS = 10 * 60_000;
const MAX_CACHE_ENTRIES = 18;

interface CacheEntry {
  atMs: number;
  items: AudioItem[];
}

interface RawRadioStation {
  stationuuid?: string;
  name?: string;
  url?: string;
  url_resolved?: string;
  country?: string;
  tags?: string;
  codec?: string;
  bitrate?: number;
  favicon?: string;
  lastcheckok?: number;
}

interface RawServerRecord {
  name?: string;
}

let cachedHost: string | null = null;
let cachedHostAtMs = 0;
let discoveredHosts: string[] = [];
let discoveredAtMs = 0;

const queryCache = new Map<string, CacheEntry>();

export function clearRadioCache(): void {
  queryCache.clear();
  cachedHost = null;
  cachedHostAtMs = 0;
  discoveredHosts = [];
  discoveredAtMs = 0;
  clearAllPresetCaches().catch(() => {});
}

export async function loadPersistedRadioPreset(presetId: string): Promise<AudioItem[]> {
  return loadCachedPreset(presetId);
}

async function fetchJsonStrict(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<unknown> {
  if (!isSafePublicHttpsUrl(url)) {
    throw new Error('Blocked unsafe directory URL');
  }
  const parsed = new URL(url);
  if (!isAllowedDirectoryHost(parsed.hostname)) {
    throw new Error('Blocked unexpected directory host');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
    });

    if (res.url) {
      const finalUrl = new URL(res.url);
      if (finalUrl.protocol !== 'https:' || !isAllowedDirectoryHost(finalUrl.hostname)) {
        throw new Error('Blocked unsafe directory redirect');
      }
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
        throw new Error('Directory response exceeded size limit');
      }
    }

    const text = await res.text();
    if (text.length > MAX_JSON_BYTES) {
      throw new Error('Directory response exceeded size limit');
    }
    return JSON.parse(text) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

async function discoverMirrors(): Promise<string[]> {
  const ordered = new Set<string>();
  const now = Date.now();

  if (cachedHost && now - cachedHostAtMs < MIRROR_TTL_MS && isAllowedDirectoryHost(cachedHost)) {
    ordered.add(cachedHost);
  }

  if (discoveredHosts.length > 0 && now - discoveredAtMs < MIRROR_TTL_MS) {
    for (const h of discoveredHosts) ordered.add(h);
  } else {
    try {
      const data = await fetchJsonStrict(`https://${DNS_HOST}/json/servers`, 4000);
      if (Array.isArray(data)) {
        const fresh: string[] = [];
        for (const row of data as RawServerRecord[]) {
          const name = typeof row?.name === 'string' ? row.name.trim().toLowerCase().replace(/\.+$/, '') : '';
          if (isAllowedDirectoryHost(name) && name !== DNS_HOST) {
            fresh.push(name);
          }
        }
        // Shuffle lightly so load spreads evenly across Radio-Browser mirrors.
        for (let i = fresh.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = fresh[i];
          fresh[i] = fresh[j];
          fresh[j] = tmp;
        }
        if (fresh.length > 0) {
          discoveredHosts = fresh.slice(0, 6);
          discoveredAtMs = now;
          for (const h of discoveredHosts) ordered.add(h);
        }
      }
    } catch {
      // Fall through cleanly to pinned .radio-browser.info mirrors.
    }
  }

  for (const h of FALLBACK_HOSTS) ordered.add(h);
  return Array.from(ordered);
}

function normalizeStreamKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

function parseStations(raw: unknown): AudioItem[] {
  if (!Array.isArray(raw)) return [];
  const out: AudioItem[] = [];
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  for (const item of raw as RawRadioStation[]) {
    if (!item || typeof item !== 'object') continue;
    if (item.lastcheckok === 0) continue;
    const rawName = sanitizeDisplayText(item.name, 100);
    const streamUrl = (item.url_resolved || item.url || '').trim();
    if (!rawName || !isSafePublicHttpsUrl(streamUrl)) continue;
    const title = formatStationTitle(rawName);

    const id = sanitizeDisplayText(item.stationuuid, 80) || streamUrl;
    const urlKey = normalizeStreamKey(streamUrl);
    if (seenIds.has(id) || seenUrls.has(urlKey)) continue;
    seenIds.add(id);
    seenUrls.add(urlKey);

    const country = sanitizeDisplayText(item.country, 48);
    const tags = (typeof item.tags === 'string' ? item.tags : '')
      .split(',')
      .map((t) => sanitizeDisplayText(t, 24))
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
    const codec = sanitizeDisplayText(item.codec, 16).toUpperCase();
    const bitrateKbps =
      typeof item.bitrate === 'number' && Number.isFinite(item.bitrate) && item.bitrate > 0
        ? Math.min(Math.round(item.bitrate), 1920)
        : 0;
    const rawFavicon = typeof item.favicon === 'string' ? item.favicon.trim() : '';
    const artworkUrl = isSafeArtworkUrl(rawFavicon) ? rawFavicon : undefined;
    const subtitle = formatStationSubtitle(country, tags, codec, bitrateKbps);

    out.push({
      id,
      title,
      subtitle,
      streamUrl,
      artworkUrl,
      isLiveRadio: true,
      country,
      tags,
      codec,
      bitrateKbps,
      source: 'radio',
    });
  }

  return out;
}

async function queryDirectory(cacheKey: string, path: string): Promise<AudioItem[]> {
  const now = Date.now();
  const hit = queryCache.get(cacheKey);
  if (hit && now - hit.atMs < CACHE_TTL_MS) {
    // Refresh LRU order
    queryCache.delete(cacheKey);
    queryCache.set(cacheKey, hit);
    return hit.items;
  }

  const hosts = await discoverMirrors();
  let lastError: unknown = null;

  for (const host of hosts) {
    if (!isAllowedDirectoryHost(host)) continue;
    try {
      const json = await fetchJsonStrict(`https://${host}${path}`);
      const parsed = parseStations(json);
      if (parsed.length > 0) {
        cachedHost = host;
        cachedHostAtMs = Date.now();
        queryCache.set(cacheKey, { atMs: cachedHostAtMs, items: parsed });
        if (queryCache.size > MAX_CACHE_ENTRIES) {
          const oldest = queryCache.keys().next().value;
          if (oldest) queryCache.delete(oldest);
        }
        return parsed;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError instanceof Error) {
    throw lastError;
  }
  return [];
}

export async function fetchRadioPreset(presetId: string): Promise<AudioItem[]> {
  const preset = RADIO_PRESETS.find((p) => p.id === presetId) ?? RADIO_PRESETS[0];
  try {
    const items = await queryDirectory(`preset:${preset.id}`, preset.path);
    if (items.length > 0) {
      saveCachedPreset(preset.id, items).catch(() => {});
    }
    return items;
  } catch (err) {
    const cached = await loadCachedPreset(preset.id);
    if (cached.length > 0) return cached;
    throw err;
  }
}

export async function searchRadioStations(query: string): Promise<AudioItem[]> {
  const clean = sanitizeDisplayText(query, 80);
  if (!clean) return [];
  const encoded = encodeURIComponent(clean);
  const byName = await queryDirectory(
    `search:${clean.toLowerCase()}`,
    `/json/stations/search?name=${encoded}&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40`
  );
  if (byName.length >= 12 || clean.includes(' ')) {
    return byName;
  }
  try {
    const byTag = await queryDirectory(
      `search_tag:${clean.toLowerCase()}`,
      `/json/stations/search?tag=${encoded}&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30`
    );
    if (byTag.length === 0) return byName;
    const seenIds = new Set(byName.map((s) => s.id));
    const seenUrls = new Set(byName.map((s) => normalizeStreamKey(s.streamUrl)));
    const merged = [...byName];
    for (const s of byTag) {
      const urlKey = normalizeStreamKey(s.streamUrl);
      if (seenIds.has(s.id) || seenUrls.has(urlKey)) continue;
      seenIds.add(s.id);
      seenUrls.add(urlKey);
      merged.push(s);
    }
    return merged.slice(0, 40);
  } catch {
    return byName;
  }
}
