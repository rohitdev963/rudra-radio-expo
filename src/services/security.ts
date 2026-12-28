/**
 * Strict HTTPS-only + SSRF guards ported from Rudra Radio Compose.
 * Blocks loopback, RFC1918, link-local, CGNAT, multicast, reserved IP ranges,
 * IPv6 private/ULA/link-local/mapped-v4 literals, userinfo credentials, and control chars.
 */

const DNS_DIRECTORY_HOST = 'all.api.radio-browser.info';
const MAX_URL_LENGTH = 2048;

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const SINGLE_INT_HOST_RE = /^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i;
const DOTTED_HEX_OR_OCT_RE = /^(?:(?:0x[0-9a-f]+|\d+)\.){1,3}(?:0x[0-9a-f]+|\d+)$/i;

function isPrivateOrReservedIpv4Octets(a: number, b: number, c: number, d: number): boolean {
  if (a < 0 || a > 255 || b < 0 || b > 255 || c < 0 || c > 255 || d < 0 || d > 255) {
    return true;
  }
  if (a === 0 || a === 10 || a === 127) return true; // unspecified, RFC1918, loopback
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved / broadcast
  return false;
}

function expandIpv6(raw: string): number[] | null {
  let addr = raw.toLowerCase();
  const zoneIdx = addr.indexOf('%');
  if (zoneIdx >= 0) addr = addr.slice(0, zoneIdx);

  // Convert trailing dotted IPv4 (e.g. ::ffff:127.0.0.1) into two 16-bit hextets.
  const lastColon = addr.lastIndexOf(':');
  if (lastColon >= 0 && addr.slice(lastColon + 1).includes('.')) {
    const v4Part = addr.slice(lastColon + 1);
    const m = IPV4_RE.exec(v4Part);
    if (!m) return null;
    const o = m.slice(1).map((n) => Number.parseInt(n, 10));
    if (o.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
    const hi = ((o[0] << 8) | o[1]).toString(16);
    const lo = ((o[2] << 8) | o[3]).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 0) return null;

  const groups = [...left, ...Array<string>(Math.max(0, missing)).fill('0'), ...right];
  if (groups.length !== 8) return null;
  const nums: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    nums.push(Number.parseInt(g, 16));
  }
  return nums;
}

function isBlockedIpv6(host: string): boolean {
  const groups = expandIpv6(host);
  if (!groups) return true; // unparseable colon host -> deny
  const isAllZero = groups.every((g) => g === 0);
  if (isAllZero) return true; // ::
  const isLoopback = groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1;
  if (isLoopback) return true; // ::1

  const g0 = groups[0];
  if ((g0 & 0xfe00) === 0xfc00) return true; // ULA fc00::/7
  if ((g0 & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((g0 & 0xffc0) === 0xfec0) return true; // deprecated site-local fec0::/10
  if ((g0 & 0xff00) === 0xff00) return true; // multicast ff00::/8

  // IPv4-mapped ::ffff:a.b.c.d or IPv4-compatible ::a.b.c.d
  const prefixZero = groups.slice(0, 5).every((g) => g === 0);
  if (prefixZero && (groups[5] === 0xffff || groups[5] === 0)) {
    const a = (groups[6] >> 8) & 0xff;
    const b = groups[6] & 0xff;
    const c = (groups[7] >> 8) & 0xff;
    const d = groups[7] & 0xff;
    return isPrivateOrReservedIpv4Octets(a, b, c, d);
  }
  // NAT64 well-known prefix 64:ff9b::/96
  if (groups[0] === 0x0064 && groups[1] === 0xff9b && groups.slice(2, 6).every((g) => g === 0)) {
    const a = (groups[6] >> 8) & 0xff;
    const b = groups[6] & 0xff;
    const c = (groups[7] >> 8) & 0xff;
    const d = groups[7] & 0xff;
    return isPrivateOrReservedIpv4Octets(a, b, c, d);
  }
  return false;
}

export function isAllowedDirectoryHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.trim().toLowerCase().replace(/\.+$/, '');
  if (!h || h.length > 253 || CONTROL_CHAR_RE.test(h)) return false;
  if (!/^[a-z0-9.-]+$/.test(h)) return false;
  return h === DNS_DIRECTORY_HOST || h.endsWith('.radio-browser.info');
}

export function isSafePublicHttpsUrl(raw: string | null | undefined): boolean {
  if (!raw || raw.length > MAX_URL_LENGTH) return false;
  if (CONTROL_CHAR_RE.test(raw)) return false;
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  // Reject userinfo even before URL parsing to avoid parser edge-case discrepancies.
  const schemeEnd = trimmed.indexOf('://');
  if (schemeEnd <= 0) return false;
  const scheme = trimmed.slice(0, schemeEnd).toLowerCase();
  if (scheme !== 'https') return false;

  const afterScheme = trimmed.slice(schemeEnd + 3);
  const authorityEnd = afterScheme.search(/[/?#]/);
  const authority = authorityEnd >= 0 ? afterScheme.slice(0, authorityEnd) : afterScheme;
  if (!authority || authority.includes('@') || authority.includes('\\')) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.username !== '' || parsed.password !== '') return false;

  const hostRaw = parsed.hostname.toLowerCase();
  const host = hostRaw.replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!host) return false;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return false;
  }

  if (host.includes(':')) {
    return !isBlockedIpv6(host);
  }

  const ipv4 = IPV4_RE.exec(host);
  if (ipv4) {
    const o = ipv4.slice(1).map((n) => Number.parseInt(n, 10));
    // Reject leading-zero octal ambiguity (e.g. 0177.0.0.1).
    if (ipv4.slice(1).some((part) => part.length > 1 && part.startsWith('0'))) return false;
    return !isPrivateOrReservedIpv4Octets(o[0], o[1], o[2], o[3]);
  }

  // Block alternate numeric encodings (decimal integer, hex IP, shorthand dotted IPv4).
  if (SINGLE_INT_HOST_RE.test(host) || DOTTED_HEX_OR_OCT_RE.test(host)) {
    return false;
  }

  // Reject single-label intranet hostnames without a dot.
  if (!host.includes('.')) return false;

  return true;
}

export function isSafeLocalAudioUri(raw: string | null | undefined): boolean {
  if (!raw || raw.length > MAX_URL_LENGTH || CONTROL_CHAR_RE.test(raw)) return false;
  const trimmed = raw.trim();
  return trimmed.startsWith('content://') || trimmed.startsWith('file://');
}

const BLOCKED_ARTWORK_PATTERNS = [
  'mytuner-radio.com',
  'mytuner.mobi',
  'mytuner',
  'onlineradiobox.com/img/l/',
  'default_logo',
  'no-image',
  'noimage',
  'placeholder',
  'spacer.gif',
  '1x1.',
];

export function isSafeArtworkUrl(raw: string | null | undefined): boolean {
  if (!isSafePublicHttpsUrl(raw)) return false;
  const lower = raw!.toLowerCase();
  return !BLOCKED_ARTWORK_PATTERNS.some((pat) => lower.includes(pat));
}

export function sanitizeDisplayText(raw: string | null | undefined, maxLen = 140): string {
  if (!raw) return '';
  return raw.replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}
