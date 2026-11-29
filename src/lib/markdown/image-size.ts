// src/lib/markdown/image-size.ts — intrinsic size probing for local public images.
import { readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

/** Intrinsic pixel size of an image. */
export interface ImageSize {
  width: number;
  height: number;
}

const cache = new Map<string, ImageSize | null>();

const JPEG_SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function readPng(buffer: Buffer): ImageSize | null {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) {
    return null;
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readGif(buffer: Buffer): ImageSize | null {
  if (buffer.length < 10 || buffer.toString('ascii', 0, 3) !== 'GIF') {
    return null;
  }
  return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
}

function readJpeg(buffer: Buffer): ImageSize | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2) {
      return null;
    }
    if (JPEG_SOF_MARKERS.has(marker)) {
      return {
        width: buffer.readUInt16BE(offset + 7),
        height: buffer.readUInt16BE(offset + 5),
      };
    }
    offset += 2 + length;
  }
  return null;
}

function readWebp(buffer: Buffer): ImageSize | null {
  if (buffer.length < 30 || buffer.toString('ascii', 0, 4) !== 'RIFF') {
    return null;
  }
  if (buffer.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) };
  }
  if (chunk === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  return null;
}

/** `<svg>` width/height, falling back to its `viewBox`. */
function readSvg(buffer: Buffer): ImageSize | null {
  const head = buffer.toString('utf8', 0, Math.min(buffer.length, 4096));
  if (!head.includes('<svg')) {
    return null;
  }
  const width = /<svg[^>]*\swidth=["']?\s*([\d.]+)/i.exec(head);
  const height = /<svg[^>]*\sheight=["']?\s*([\d.]+)/i.exec(head);
  if (width && height) {
    return { width: Math.round(Number(width[1])), height: Math.round(Number(height[1])) };
  }
  const viewBox = /viewBox=["']\s*[-\d.]+[, ]+[-\d.]+[, ]+([\d.]+)[, ]+([\d.]+)\s*["']/i.exec(head);
  return viewBox
    ? { width: Math.round(Number(viewBox[1])), height: Math.round(Number(viewBox[2])) }
    : null;
}

function parse(buffer: Buffer): ImageSize | null {
  return readPng(buffer) ?? readGif(buffer) ?? readJpeg(buffer) ?? readWebp(buffer) ?? readSvg(buffer);
}

/**
 * Size of a local `/images/…` or `/media/…` asset, or `null` when the source is
 * remote, outside the public asset folders, or not a supported image.
 */
export function probeLocalImageSize(src: string): ImageSize | null {
  if (!src.startsWith('/') || src.startsWith('//')) {
    return null;
  }
  const pathname = src.split(/[?#]/, 1)[0];
  if (!/^\/(?:images|media)\//.test(pathname)) {
    return null;
  }
  const cached = cache.get(pathname);
  if (cached !== undefined) {
    return cached;
  }
  const relative = normalize(pathname).replace(/^[\\/]+/, '');
  if (relative.length === 0 || relative.startsWith('..')) {
    cache.set(pathname, null);
    return null;
  }
  try {
    const size = parse(readFileSync(join(process.cwd(), 'public', relative)));
    cache.set(pathname, size);
    return size;
  } catch {
    cache.set(pathname, null);
    return null;
  }
}
