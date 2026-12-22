// Builds PWA icons by compositing the real brand logo (src/assets/zubkas_icon_hd_new.png)
// centered onto a clean white background at each required size.
// The decoded PNG is drawn with nearest-neighbor scaling (logo art is simple/flat).
import { deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';

const LOGO = 'src/assets/zubkas_icon_hd_new.png';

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
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// Minimal PNG decoder: expects 8-bit RGBA or RGB, non-interlaced.
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('Not a PNG file.');
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idatChunks = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (bitDepth !== 8 || ![2, 6].includes(colorType)) {
    throw new Error(`Unsupported PNG format (bit depth ${bitDepth}, color type ${colorType}).`);
  }
  const channels = colorType === 6 ? 4 : 3;
  const inflated = require('node:zlib').inflateSync(Buffer.concat(idatChunks));
  const rgba = Buffer.alloc(width * height * 4);
  const stride = width * channels;
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (stride + 1)];
    const row = inflated.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < width; x++) {
      const ri = y * width * 4 + x * 4;
      const si = x * channels;
      if (filter === 0) {
        rgba[ri] = row[si];
        rgba[ri + 1] = row[si + 1];
        rgba[ri + 2] = row[si + 2];
        rgba[ri + 3] = channels === 4 ? row[si + 3] : 255;
      } else {
        // Handle Paeth (4) which most encoders use; others fall back to treating as none.
        const a = x > 0 ? rgba[ri - 4] : 0;
        const b = y > 0 ? rgba[ri - width * 4] : 0;
        const c = x > 0 && y > 0 ? rgba[ri - width * 4 - 4] : 0;
        const paeth = (a, b, c) => {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        };
        for (let ch = 0; ch < channels; ch++) {
          const v = row[si + ch];
          const out = filter === 4 ? v + paeth(a, b, c) : v;
          rgba[ri + ch] = ch === 3 && channels === 3 ? 255 : out & 0xff;
          if (channels === 4 && ch === 3) rgba[ri + 3] = out & 0xff;
        }
      }
    }
  }
  return { width, height, rgba };
}

const logoBuf = readFileSync(LOGO);
if (logoBuf.length === 0) {
  console.error(`Brand logo ${LOGO} is empty. Copy the real logo file into place first.`);
  process.exit(1);
}

const logo = decodePng(logoBuf);

function makeIcon(size) {
  // 10% padding on each side, logo centered.
  const drawW = size * 0.8;
  const drawH = size * 0.8;
  const scale = Math.min(drawW / logo.width, drawH / logo.height);
  const scaledW = Math.round(logo.width * scale);
  const scaledH = Math.round(logo.height * scale);
  const offX = Math.round((size - scaledW) / 2);
  const offY = Math.round((size - scaledH) / 2);

  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      rgba[i] = 255;
      rgba[i + 1] = 255;
      rgba[i + 2] = 255;
      rgba[i + 3] = 255;
    }
  }
  for (let y = 0; y < scaledH; y++) {
    for (let x = 0; x < scaledW; x++) {
      const sx = Math.min(logo.width - 1, Math.floor(x / scale));
      const sy = Math.min(logo.height - 1, Math.floor(y / scale));
      const si = (sy * logo.width + sx) * 4;
      if (logo.rgba[si + 3] === 0) continue;
      const di = ((y + offY) * size + (x + offX)) * 4;
      rgba[di] = logo.rgba[si];
      rgba[di + 1] = logo.rgba[si + 1];
      rgba[di + 2] = logo.rgba[si + 2];
      rgba[di + 3] = logo.rgba[si + 3];
    }
  }
  return encodePng(size, size, rgba);
}

for (const [name, size] of [['pwa-192x192.png', 192], ['pwa-512x512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(`public/${name}`, makeIcon(size));
  console.log(`wrote public/${name} (${size}x${size}) from brand logo`);
}
