import { isSafePublicHttpsUrl, sanitizeDisplayText } from './security';

const MAX_META_INT = 131_072; // 128 KB max stream interval read
const TIMEOUT_MS = 4500;

/**
 * Experimental HTTPS-only ICY StreamTitle reader.
 * Strictly capped byte budget, aborts immediately after first metadata block,
 * and silently returns null on platforms/streams without ReadableStream or Icy-MetaInt.
 */
export async function fetchIcyStreamTitle(streamUrl: string): Promise<string | null> {
  if (!isSafePublicHttpsUrl(streamUrl)) return null;
  if (typeof AbortController === 'undefined') return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(streamUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Icy-MetaData': '1',
        'User-Agent': 'RudraRadioExpo/1.2',
        Accept: '*/*',
      },
    });
    if (res.url && !isSafePublicHttpsUrl(res.url)) return null;
    const rawInt = res.headers.get('icy-metaint');
    if (!rawInt) return null;
    const metaInt = Number.parseInt(rawInt, 10);
    if (!Number.isFinite(metaInt) || metaInt <= 0 || metaInt > MAX_META_INT) return null;

    const body = res.body;
    if (!body || typeof body.getReader !== 'function') return null;

    const reader = body.getReader();
    const targetEnd = metaInt + 1 + 4080;
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
      while (total < targetEnd) {
        const step = await reader.read();
        if (step.done || !step.value) break;
        chunks.push(step.value);
        total += step.value.byteLength;
        if (total > metaInt + 1) {
          const firstMetaLen = readByteAt(chunks, metaInt) * 16;
          if (firstMetaLen === 0) return null;
          if (total >= metaInt + 1 + firstMetaLen) {
            const metaBytes = sliceBytes(chunks, metaInt + 1, firstMetaLen);
            const rawMeta = bytesToAscii(metaBytes);
            const match =
              /StreamTitle='([\s\S]*?)';/i.exec(rawMeta) ??
              /StreamTitle='([^']*)'/i.exec(rawMeta);
            if (!match || !match[1]) return null;
            const cleaned = sanitizeDisplayText(match[1], 110).replace(
              /^\d{1,3}[\s.\-_]+(?=[A-Za-z])/,
              ''
            );
            return cleaned.length >= 2 ? cleaned : null;
          }
        }
      }
    } finally {
      reader.cancel().catch(() => {});
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

function readByteAt(chunks: Uint8Array[], index: number): number {
  let offset = 0;
  for (const c of chunks) {
    if (index < offset + c.byteLength) return c[index - offset];
    offset += c.byteLength;
  }
  return 0;
}

function sliceBytes(chunks: Uint8Array[], start: number, len: number): Uint8Array {
  const out = new Uint8Array(len);
  let srcOffset = 0;
  let dstOffset = 0;
  for (const c of chunks) {
    const chunkStart = Math.max(start, srcOffset);
    const chunkEnd = Math.min(start + len, srcOffset + c.byteLength);
    if (chunkEnd > chunkStart) {
      out.set(c.subarray(chunkStart - srcOffset, chunkEnd - srcOffset), dstOffset);
      dstOffset += chunkEnd - chunkStart;
      if (dstOffset >= len) break;
    }
    srcOffset += c.byteLength;
  }
  return out;
}

function bytesToAscii(bytes: Uint8Array): string {
  try {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
  } catch {
    // Fallback below
  }
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    if (b === 0) break;
    s += String.fromCharCode(b);
  }
  return s;
}
