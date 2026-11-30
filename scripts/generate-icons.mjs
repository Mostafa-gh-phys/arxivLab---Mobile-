import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    rgbaBuffer.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  // For maskable, shrink foreground glyph inside central 76% safe zone
  const glyphScale = maskable ? 0.72 : 0.92;
  const offset = (512 * (1 - glyphScale)) / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = x / scale;
      const ny = y / scale;

      // Background: deep slate #0F172A
      let r = 15;
      let g = 23;
      let b = 42;
      let a = 255;

      // Transform coordinates for inner document glyph
      const gx = (nx - offset) / glyphScale;
      const gy = (ny - offset) / glyphScale;

      const inDoc = gx >= 148 && gx <= 356 && gy >= 136 && gy <= 392;
      const inFold = gx > 308 && gy < 184 && gx - 308 > gy - 136;

      if (inDoc && !inFold) {
        // Document paper surface #F8FAFC
        r = 248;
        g = 250;
        b = 252;

        // Folded corner shadow
        if (gx >= 308 && gy <= 184) {
          r = 203;
          g = 213;
          b = 225;
        }

        // Crimson X / Chi mark (#B31B1B)
        const d1 = distToSegment(gx, gy, 204, 224, 300, 324);
        const d2 = distToSegment(gx, gy, 300, 224, 204, 324);
        if (Math.min(d1, d2) <= 14) {
          r = 179;
          g = 27;
          b = 27;
        }

        // Bottom rule line
        if (gx >= 190 && gx <= 314 && gy >= 346 && gy <= 358) {
          r = 148;
          g = 163;
          b = 184;
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }

  return encodePNG(size, size, buf);
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderIcon(180, false));

// Minimal ICO wrapper embedding 32x32 PNG for favicon.ico
const png32 = renderIcon(32, false);
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0); // reserved
icoHeader.writeUInt16LE(1, 2); // type ICO
icoHeader.writeUInt16LE(1, 4); // count
icoHeader[6] = 32; // width
icoHeader[7] = 32; // height
icoHeader[8] = 0; // colors
icoHeader[9] = 0; // reserved
icoHeader.writeUInt16LE(1, 10); // planes
icoHeader.writeUInt16LE(32, 12); // bpp
icoHeader.writeUInt32LE(png32.length, 14); // bytes
icoHeader.writeUInt32LE(22, 18); // offset
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), Buffer.concat([icoHeader, png32]));

console.log('Generated PWA & iOS icons in public/');
