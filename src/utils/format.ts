export function formatDurationMs(ms?: number): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return '--:--';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const ss = secs < 10 ? `0${secs}` : `${secs}`;
  if (hrs > 0) {
    const mm = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mins}:${ss}`;
}

export function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  return formatDurationMs(sec * 1000);
}

export function formatTotalDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const totalMins = Math.round(ms / 60_000);
  if (totalMins < 1) return '<1m';
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  return `${mins}m`;
}

export function formatBitrate(codec?: string, bitrateKbps?: number): string {
  const parts: string[] = [];
  if (bitrateKbps && bitrateKbps > 0) parts.push(`${Math.round(bitrateKbps)} kbps`);
  if (codec) parts.push(codec.toUpperCase());
  return parts.join(' · ');
}

export function stripFileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return name;
  return name.slice(0, dot);
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toUpperCase().slice(0, 8);
}

const SLUG_WORDS = [
  'bollywood',
  'hollywood',
  'punjabi',
  'marathi',
  'gujarati',
  'bengali',
  'tamil',
  'telugu',
  'kannada',
  'malayalam',
  'classic',
  'classics',
  'golden',
  'retro',
  'super',
  'hits',
  'gold',
  'hindi',
  'india',
  'radio',
  'music',
  'songs',
  'song',
  'fm',
  'am',
  'news',
  'chill',
  'lofi',
  'jazz',
  'rock',
  'pop',
  'kishore',
  'kumar',
  'sanu',
  'lata',
  'rafi',
  'asha',
  'udit',
  'alka',
  'arijit',
  'sonu',
  'mukesh',
  'gaane',
  'purane',
  'yaadein',
  'dil',
  'se',
  'bhakti',
  'devotional',
  'ghazal',
  'sufi',
  'nonstop',
  'live',
  'online',
  'world',
  'wave',
  'beats',
  'club',
  'dance',
  'love',
  'evergreen',
];

const KEEP_UPPER = new Set([
  'FM',
  'AM',
  'BBC',
  'AIR',
  'VIP',
  'HD',
  'HQ',
  'DJ',
  'TV',
  'USA',
  'UK',
  'BIG',
  'NPR',
  'KEXP',
  'EDM',
  'RNB',
  'HITZ',
  'MIRCHI',
  'MY',
]);

const KEEP_LOWER_SHORT = new Set(['of', 'in', 'to', 'by', 'and', 'the', 'or', 'for']);

function splitGluedSlug(slug: string): string {
  const lower = slug.toLowerCase();
  if (lower.length < 8 || lower.includes(' ')) return slug;
  const sorted = [...SLUG_WORDS].sort((a, b) => b.length - a.length);
  const parts: string[] = [];
  let cursor = 0;
  let matchedChars = 0;

  while (cursor < lower.length) {
    // Consume digits/decade tokens like 90s / 80s / 24x7
    const digitMatch = /^(?:\d{2,4}s?|\d+x\d+)/.exec(lower.slice(cursor));
    if (digitMatch) {
      parts.push(digitMatch[0]);
      cursor += digitMatch[0].length;
      matchedChars += digitMatch[0].length;
      continue;
    }
    let found = '';
    for (const w of sorted) {
      if (lower.startsWith(w, cursor)) {
        found = w;
        break;
      }
    }
    if (found) {
      parts.push(found);
      cursor += found.length;
      matchedChars += found.length;
    } else {
      // Unknown chunk: consume until next match boundary
      let next = cursor + 1;
      while (next < lower.length && !sorted.some((w) => lower.startsWith(w, next))) {
        next += 1;
      }
      parts.push(lower.slice(cursor, next));
      cursor = next;
    }
  }

  // Only accept split if we recognized most of the slug cleanly.
  if (parts.length > 1 && matchedChars / lower.length >= 0.72) {
    return parts.join(' ');
  }
  return slug;
}

export function formatStationTitle(raw: string): string {
  let cleaned = (raw || '')
    .replace(/[_|]+/g, ' ')
    .replace(/\s*[-–—]+\s*/g, ' - ')
    .replace(/^[\s\-–—.:•·]+|[\s\-–—.:•·]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Live Radio';

  // Split glued lowercase slugs like "kishorekumarradio".
  if (!cleaned.includes(' ') && /^[a-z0-9]+$/i.test(cleaned)) {
    cleaned = splitGluedSlug(cleaned);
  } else {
    // Insert space inside camelCase only for glued words like "HindiGold"
    cleaned = cleaned.replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  const isAllLower = cleaned === cleaned.toLowerCase();
  const isAllUpper = cleaned.length > 5 && cleaned === cleaned.toUpperCase();

  if (isAllLower || isAllUpper) {
    const words = cleaned.split(' ');
    cleaned = words
      .map((word, idx) => {
        if (!word) return word;
        if (word === '-') return '-';
        const upper = word.toUpperCase();
        if (upper === 'FM' || upper === 'AM' || upper === 'BBC' || upper === 'AIR' || upper === 'HD' || upper === 'HQ' || upper === 'DJ' || upper === 'USA' || upper === 'UK' || upper === 'NPR' || upper === 'EDM' || upper === 'TV') {
          return upper;
        }
        if (/^\d+s$/i.test(word)) return word.toLowerCase();
        const low = word.toLowerCase();
        if (idx > 0 && KEEP_LOWER_SHORT.has(low)) return low;
        if (KEEP_UPPER.has(upper) && upper.length <= 3) return upper;
        return low.charAt(0).toUpperCase() + low.slice(1);
      })
      .join(' ');
  }

  return cleaned.replace(/\s+-\s+$/g, '').trim();
}

export function formatStationSubtitle(
  country?: string,
  rawTags?: string,
  codec?: string,
  bitrateKbps?: number
): string {
  const c = (country || '').trim();
  const seen = new Set<string>();
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (c) seen.add(norm(c));

  const tagList: string[] = [];
  for (const raw of (rawTags || '').split(/[,·]/)) {
    const t = raw.trim();
    if (t.length < 2 || t.length > 18) continue;
    const key = norm(t);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (key === 'lofi') tagList.push('Lo-Fi');
    else if (key === 'rnb') tagList.push('R&B');
    else tagList.push(t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
    if (tagList.length >= 1) break;
  }

  const techParts: string[] = [];
  if (bitrateKbps && bitrateKbps > 0) techParts.push(`${Math.round(bitrateKbps)}k`);
  if (codec && codec.trim()) techParts.push(codec.trim().toUpperCase().slice(0, 6));
  const tech = techParts.join(' ');

  const parts = [c, ...tagList, tech].filter(Boolean);
  return parts.join(' · ') || 'Live Radio';
}

export function formatLocalTrackTitle(raw: string): string {
  let clean = (raw || '')
    .replace(/^(?:AudioCutter|OnWave|AUD|VID|Recording|Voice)[_\-\s]+/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—.:•·]+|[\s\-–—.:•·]+$/g, '')
    .trim();
  if (!clean) return 'Audio Track';

  // Strip repeated artist prefix like "Apashe - Apashe - Good news"
  const dupArtist = /^(.{2,28}?)\s*[-–—]\s*\1\s*[-–—]\s*(.+)$/i.exec(clean);
  if (dupArtist) {
    clean = `${dupArtist[1].trim()} - ${dupArtist[2].trim()}`;
  }

  // Drop ugly trailing capture timestamps if a readable prefix remains
  const strippedTs = clean.replace(/\s+\d{8}(?:\s+\d{6,9})?(?:\s+\d+)?$/, '').trim();
  if (strippedTs.length >= 3) clean = strippedTs;

  return clean || 'Audio Track';
}

export function getMonogram(title: string): string {
  const clean = (title || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!clean) return 'RR';
  const words = clean.split(/\s+/).filter(Boolean);
  const alphaWords = words.filter((w) => /[a-zA-Z]/.test(w) && !/^\d+s$/i.test(w));

  if (alphaWords.length >= 2) {
    const a = alphaWords[0].replace(/[^a-zA-Z]/g, '')[0] ?? alphaWords[0][0];
    const b = alphaWords[1].replace(/[^a-zA-Z]/g, '')[0] ?? alphaWords[1][0];
    const pair = `${a}${b}`.toUpperCase();
    if (pair.length === 2) return pair;
  }
  const single = (alphaWords[0] ?? words[0]).replace(/[^a-zA-Z0-9]/g, '');
  if (single.length >= 2) return single.slice(0, 2).toUpperCase();
  return `${single}R`.slice(0, 2).toUpperCase();
}
