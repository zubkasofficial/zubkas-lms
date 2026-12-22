// Generates brand-styled PWA icons (rounded square, brand red, white "Z")
// as stand-ins because the source logo PNGs are empty in this environment.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function makeIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const r = size * 0.2; // corner radius
  const R = 0x9f, G = 0x0f, B = 0x0f;

  const inRoundedSquare = (x, y) => {
    const cx = Math.min(Math.max(x, r), size - r);
    const cy = Math.min(Math.max(y, r), size - r);
    const dx = x - cx, dy = y - cy;
    return dx * dx + dy * dy <= r * r || (x >= r && x <= size - r) || (y >= r && y <= size - r)
      ? x >= 0 && x < size && y >= 0 && y < size &&
        (x >= r && x <= size - r ? true : y >= r && y <= size - r ? true : dx * dx + dy * dy <= r * r)
      : false;
  };

  // White "Z" geometry (fractions of size)
  const barThick = size * 0.11;
  const topY = size * 0.26;
  const botY = size * 0.63 + barThick;
  const leftX = size * 0.3;
  const rightX = size * 0.7;

  const inZ = (x, y) => {
    // top bar
    if (y >= topY && y < topY + barThick && x >= leftX && x < rightX) return true;
    // bottom bar
    if (y >= botY - barThick && y < botY && x >= leftX && x < rightX) return true;
    // diagonal
    if (y >= topY + barThick && y < botY - barThick) {
      const t = (y - (topY + barThick)) / (botY - barThick - (topY + barThick));
      const center = rightX - barThick / 2 - t * (rightX - leftX - barThick);
      return x >= center && x < center + barThick;
    }
    return false;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (inRoundedSquare(x, y)) {
        if (inZ(x, y)) {
          rgba[i] = 255; rgba[i + 1] = 255; rgba[i + 2] = 255; rgba[i + 3] = 255;
        } else {
          rgba[i] = R; rgba[i + 1] = G; rgba[i + 2] = B; rgba[i + 3] = 255;
        }
      } else {
        rgba[i + 3] = 0;
      }
    }
  }
  return encodePng(size, size, rgba);
}

for (const [name, size] of [['pwa-192x192.png', 192], ['pwa-512x512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(`public/${name}`, makeIcon(size));
  console.log(`wrote public/${name} (${size}x${size})`);
}
