import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BASE } from './site';

// The width and height of a picture in public/ (JPEG, PNG, WebP, GIF), read
// from its first bytes at build time: written on <img> they keep the page
// from jumping while pictures load (CLS). Unknown or missing: nothing.
const cache = new Map<string, { width: number; height: number } | undefined>();

export function imageSize(src: string): { width: number; height: number } | undefined {
  if (!src.startsWith('/') || src.startsWith('//')) return undefined;
  if (cache.has(src)) return cache.get(src);
  let out: { width: number; height: number } | undefined;
  try {
    const file = join(process.cwd(), 'public', decodeURIComponent(BASE && src.startsWith(`${BASE}/`) ? src.slice(BASE.length) : src));
    out = parse(readFileSync(file));
  } catch {
    out = undefined;
  }
  cache.set(src, out);
  return out;
}

function parse(b: Buffer): { width: number; height: number } | undefined {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 10 && b.toString('ascii', 0, 3) === 'GIF') return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const n = b.readUInt32LE(21);
      return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    return undefined;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0xff) { i += marker === 0xff ? 1 : 2; continue; }
      const len = b.readUInt16BE(i + 2);
      // SOF0-SOF15 but DHT (C4), JPG (C8) and DAC (CC).
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  }
  return undefined;
}
