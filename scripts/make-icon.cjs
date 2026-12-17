// Generates build/icon.png (256x256) and build/icon.ico (PNG-compressed ICO)
// with no external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SIZE = 256;
const CENTER = SIZE / 2;
const SAMPLES = 4;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Signed distance to a centered rounded rectangle (negative inside)
function sdRoundRect(px, py, halfSize, radius) {
  const qx = Math.abs(px - CENTER) - (halfSize - radius);
  const qy = Math.abs(py - CENTER) - (halfSize - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

// Signed distance to a round-capped C-shaped arc opening to the right
function sdCoreArc(px, py, radius, halfStroke, openRad) {
  const dx = px - CENTER;
  const dy = py - CENTER;
  const dist = Math.hypot(dx, dy);
  const angle = Math.abs(Math.atan2(dy, dx));
  if (angle >= openRad) {
    return Math.abs(dist - radius) - halfStroke;
  }
  const capX = CENTER + radius * Math.cos(openRad);
  const capY = radius * Math.sin(openRad);
  return Math.hypot(px - capX, Math.abs(py - CENTER) - capY) - halfStroke;
}

function sampleColor(px, py) {
  const tileDist = sdRoundRect(px, py, 114, 52);
  if (tileDist > 0) {
    return [0, 0, 0, 0];
  }

  const nx = px / SIZE;
  const ny = py / SIZE;
  const dx = px - CENTER;
  const dy = py - CENTER;
  const centerDist = Math.hypot(dx, dy);

  // Deep obsidian background gradient (#191924 -> #0b0b10)
  let r = lerp(25, 11, (nx * 0.4 + ny * 0.6));
  let g = lerp(25, 11, (nx * 0.4 + ny * 0.6));
  let b = lerp(36, 16, (nx * 0.4 + ny * 0.6));

  // Subtle top-left cool sheen
  const sheen = Math.max(0, 1 - Math.hypot(px - 68, py - 52) / 170);
  r += 18 * sheen;
  g += 19 * sheen;
  b += 26 * sheen;

  // Ambient crimson core glow on the tile surface
  const coreGlow = Math.exp(-(centerDist * centerDist) / (2 * 56 * 56));
  r += 54 * coreGlow;
  g += 4 * coreGlow;
  b += 8 * coreGlow;

  // Subtle crisp inner edge rim
  if (tileDist > -2.5) {
    const rim = smoothstep(-2.5, -0.5, tileDist);
    const topLight = clamp(1.1 - ny * 0.9, 0.25, 1);
    r = lerp(r, 255 * topLight * 0.22 + 30, rim * 0.55);
    g = lerp(g, 255 * topLight * 0.22 + 30, rim * 0.55);
    b = lerp(b, 255 * topLight * 0.26 + 38, rim * 0.55);
  }

  // Crimson "C" arc mark (#ff2e39 -> #bf0610)
  const arcDist = sdCoreArc(px, py, 56, 13.5, (40 * Math.PI) / 180);
  if (arcDist <= 0) {
    const gradT = clamp((nx * 0.45 + ny * 0.55 - 0.18) / 0.65, 0, 1);
    let ar = lerp(255, 194, gradT);
    let ag = lerp(44, 6, gradT);
    let ab = lerp(55, 18, gradT);

    // Subtle specular highlight along top edge of the arc
    const edgeShade = smoothstep(-6, 0, arcDist);
    const topBias = clamp(0.65 - (dy / 70) * 0.65, 0, 1);
    ar = Math.min(255, ar + 26 * topBias * (1 - edgeShade * 0.5));
    ag = Math.min(255, ag + 16 * topBias * (1 - edgeShade * 0.5));
    ab = Math.min(255, ab + 16 * topBias * (1 - edgeShade * 0.5));

    return [ar, ag, ab, 255];
  }

  // Centered luminous Core orb
  const coreRadius = 17.5;
  if (centerDist <= coreRadius) {
    const orbShade = clamp(Math.hypot(px - (CENTER - 5), py - (CENTER - 5)) / (coreRadius * 1.45), 0, 1);
    const cr = lerp(255, 232, orbShade);
    const cg = lerp(255, 224, orbShade);
    const cb = lerp(255, 230, orbShade);
    return [cr, cg, cb, 255];
  }

  return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255), 255];
}

function renderPixel(x, y) {
  let accR = 0;
  let accG = 0;
  let accB = 0;
  let accA = 0;
  const total = SAMPLES * SAMPLES;

  for (let sy = 0; sy < SAMPLES; sy++) {
    for (let sx = 0; sx < SAMPLES; sx++) {
      const px = x + (sx + 0.5) / SAMPLES;
      const py = y + (sy + 0.5) / SAMPLES;
      const [r, g, b, a] = sampleColor(px, py);
      const alpha = a / 255;
      accR += r * alpha;
      accG += g * alpha;
      accB += b * alpha;
      accA += alpha;
    }
  }

  if (accA === 0) {
    return [0, 0, 0, 0];
  }

  return [
    Math.round(clamp(accR / accA, 0, 255)),
    Math.round(clamp(accG / accA, 0, 255)),
    Math.round(clamp(accB / accA, 0, 255)),
    Math.round(clamp((accA / total) * 255, 0, 255)),
  ];
}

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function buildPng() {
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    const rowStart = y * (SIZE * 4 + 1);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b, a] = renderPixel(x, y);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildIco(png) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count

  const entry = Buffer.alloc(16);
  entry[0] = 0; // width 256
  entry[1] = 0; // height 256
  entry[2] = 0; // palette
  entry[3] = 0; // reserved
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12); // offset (6 + 16)

  return Buffer.concat([header, entry, png]);
}

const outDir = path.join(__dirname, '..', 'build');
fs.mkdirSync(outDir, { recursive: true });
const png = buildPng();
fs.writeFileSync(path.join(outDir, 'icon.png'), png);
fs.writeFileSync(path.join(outDir, 'icon.ico'), buildIco(png));
console.log(`Generated build/icon.png (${png.length} bytes) and build/icon.ico`);
