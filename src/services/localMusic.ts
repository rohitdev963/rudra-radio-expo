import * as DocumentPicker from 'expo-document-picker';
import * as MediaLibrary from 'expo-media-library/legacy';
import { AudioItem } from '../types/audio';
import { fileExtension, formatLocalTrackTitle, stripFileExtension } from '../utils/format';
import { isSafeLocalAudioUri, sanitizeDisplayText } from './security';

const MAX_SCANNED_TRACKS = 1000;
const PAGE_SIZE = 200;

const AUDIO_EXTENSIONS = [
  '.mp3',
  '.m4a',
  '.aac',
  '.flac',
  '.ogg',
  '.oga',
  '.opus',
  '.wav',
  '.3gp',
  '.amr',
  '.mid',
  '.midi',
  '.aif',
  '.aiff',
];

function isAudioFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export async function checkAudioPermission(): Promise<boolean> {
  try {
    const res = await MediaLibrary.getPermissionsAsync(false, ['audio']);
    return res.granted;
  } catch {
    return false;
  }
}

export async function requestAudioPermission(): Promise<boolean> {
  try {
    const res = await MediaLibrary.requestPermissionsAsync(false, ['audio']);
    return res.granted;
  } catch {
    return false;
  }
}

export async function scanDeviceMusic(): Promise<AudioItem[]> {
  const granted = await checkAudioPermission();
  if (!granted) return [];

  const collected: AudioItem[] = [];
  const seen = new Set<string>();
  let after: string | undefined;
  let hasNext = true;

  try {
    while (hasNext && collected.length < MAX_SCANNED_TRACKS) {
      const page = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.audio,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
        first: PAGE_SIZE,
        after,
      });

      for (const asset of page.assets) {
        if (collected.length >= MAX_SCANNED_TRACKS) break;
        const durationSec = typeof asset.duration === 'number' ? asset.duration : 0;
        if (durationSec > 0 && durationSec < 8) continue; // skip short notification chimes
        const uri = asset.uri;
        if (!isSafeLocalAudioUri(uri) || seen.has(uri)) continue;
        seen.add(uri);

        const rawName = sanitizeDisplayText(asset.filename, 120) || `Track ${asset.id}`;
        const ext = fileExtension(rawName);
        const cleanTitle = formatLocalTrackTitle(stripFileExtension(rawName));
        collected.push({
          id: `ml:${asset.id}`,
          title: cleanTitle,
          subtitle: ext ? `Local Audio · ${ext}` : 'Local Audio',
          streamUrl: uri,
          isLiveRadio: false,
          codec: ext,
          durationMs: durationSec > 0 ? Math.round(durationSec * 1000) : undefined,
          source: 'medialibrary',
        });
      }

      hasNext = page.hasNextPage && Boolean(page.endCursor);
      after = page.endCursor;
    }
  } catch {
    return collected;
  }

  return collected.sort((a, b) => a.title.localeCompare(b.title));
}

export async function pickLocalAudioFiles(): Promise<AudioItem[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['audio/*', 'application/ogg', 'application/flac'],
    multiple: true,
    copyToCacheDirectory: true,
  });

  if (result.canceled || !Array.isArray(result.assets)) {
    return [];
  }

  const out: AudioItem[] = [];
  for (const asset of result.assets) {
    if (!asset?.uri || !isSafeLocalAudioUri(asset.uri)) continue;
    const rawName = sanitizeDisplayText(asset.name, 120) || 'Imported Audio';
    const mimeOk = typeof asset.mimeType === 'string' && asset.mimeType.startsWith('audio/');
    if (!mimeOk && !isAudioFilename(rawName)) continue;
    const ext = fileExtension(rawName);
    out.push({
      id: `pick:${rawName}:${asset.size ?? 0}:${asset.lastModified ?? 0}`,
      title: formatLocalTrackTitle(stripFileExtension(rawName)),
      subtitle: ext ? `Imported · ${ext}` : 'Imported Audio',
      streamUrl: asset.uri,
      isLiveRadio: false,
      codec: ext,
      source: 'picker',
    });
  }
  return out;
}
