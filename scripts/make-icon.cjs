// Generates build/icon.png (256x256) and build/icon.ico (multi-size PNG ICO)
// with no external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const REF_SIZE = 256;
const REF_CENTER = REF_SIZE / 2;
const SAMPLES = 4;
const SQRT1_2 = Math.SQRT1_2;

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
function sdRoundBox(dx, dy, halfSize, radius) {
  const qx = Math.abs(dx) - (halfSize - radius);
  const qy = Math.abs(dy) - (halfSize - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

// Signed distance to a precision architectural C-aperture ring (sharp chamfered cuts)
function sdApertureArc(dx, dy, innerR, outerR, openRad, cornerRadius) {
  const adjInner = innerR + cornerRadius;
  const adjOuter = outerR - cornerRadius;
  const midR = (adjInner + adjOuter) * 0.5;
  const halfWidth = (adjOuter - adjInner) * 0.5;

  const px = dx;
  const py = Math.abs(dy);
  const dist = Math.hypot(px, py);
  const theta = Math.atan2(py, px);

  if (theta >= openRad) {
    const dRadial = Math.abs(dist - midR) - halfWidth;
    const dCut = -dist * Math.sin(theta - openRad);
    return Math.max(dRadial, dCut) - cornerRadius;
  }

  const ux = Math.cos(openRad);
  const uy = Math.sin(openRad);
  const proj = clamp(px * ux + py * uy, adjInner, adjOuter);
  return Math.hypot(px - proj * ux, py - proj * uy) - cornerRadius;
}

// Signed distance to a centered 45-degree diamond core with crisp filleted tips
function sdDiamondCore(dx, dy, halfSize, cornerRadius) {
  const rx = (dx + dy) * SQRT1_2;
  const ry = (dy - dx) * SQRT1_2;
  return sdRoundBox(rx, ry, halfSize, cornerRadius);
}

function sampleColor(px, py, size) {
  const scale = REF_SIZE / size;
  const x = px * scale;
  const y = py * scale;
  const dx = x - REF_CENTER;
  const dy = y - REF_CENTER;

  const tileDist = sdRoundBox(dx, dy, 116, 52);
  if (tileDist > 0) {
    return [0, 0, 0, 0];
  }

  const nx = x / REF_SIZE;
  const ny = y / REF_SIZE;
  const centerDist = Math.hypot(dx, dy);

  // Deep obsidian surface (#151520 -> #09090e)
  const bgT = clamp(nx * 0.35 + ny * 0.65, 0, 1);
  let r = lerp(21, 9, bgT);
  let g = lerp(21, 9, bgT);
  let b = lerp(32, 14, bgT);

  // Subtle ambient crimson aura behind the aperture mark
  const aura = Math.exp(-(centerDist * centerDist) / (2 * 64 * 64));
  r += 34 * aura;
  g += 3 * aura;
  b += 7 * aura;

  // Crisp hairline inner border
  if (tileDist > -2.5) {
    const rim = smoothstep(-2.5, -0.5, tileDist);
    const topBias = clamp(1.05 - ny * 0.85, 0.25, 1);
    r = lerp(r, 255 * 0.18 * topBias + 22, rim * 0.7);
    g = lerp(g, 255 * 0.18 * topBias + 22, rim * 0.7);
    b = lerp(b, 255 * 0.22 * topBias + 28, rim * 0.7);
  }

  // Precision crimson C-aperture ring
  const openRad = (42 * Math.PI) / 180;
  const arcDist = sdApertureArc(dx, dy, 46, 76, openRad, 2.2);
  if (arcDist <= 0) {
    const gradT = clamp((nx * 0.4 + ny * 0.6 - 0.18) / 0.64, 0, 1);
    let ar = lerp(255, 196, gradT);
    let ag = lerp(36, 6, gradT);
    let ab = lerp(48, 17, gradT);

    // Subtle crisp top-left sheen across the bevel
    const topEdge = smoothstep(-4, 0, arcDist) * clamp(0.6 - dy / 90, 0, 1);
    ar = Math.min(255, ar + 16 * topEdge);
    ag = Math.min(255, ag + 10 * topEdge);
    ab = Math.min(255, ab + 12 * topEdge);

    return [ar, ag, ab, 255];
  }

  // Crisp white faceted diamond core
  const coreDist = sdDiamondCore(dx, dy, 18.5, 2.5);
  if (coreDist <= 0) {
    const coreT = clamp((dy + 24) / 48, 0, 1);
    return [
      lerp(255, 236, coreT),
      lerp(255, 236, coreT),
      lerp(255, 244, coreT),
      255,
    ];
  }

  return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255), 255];
}

function renderPixel(x, y, size) {
  let accR = 0;
  let accG = 0;
  let accB = 0;
  let accA = 0;
  const total = SAMPLES * SAMPLES;

  for (let sy = 0; sy < SAMPLES; sy++) {
    for (let sx = 0; sx < SAMPLES; sx++) {
      const px = x + (sx + 0.5) / SAMPLES;
      const py = y + (sy + 0.5) / SAMPLES;
      const [r, g, b, a] = sampleColor(px, py, size);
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

function buildPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = renderPixel(x, y, size);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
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

function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);

  let offset = 6 + entries.length * 16;
  const dir = [];
  const payloads = [];

  for (const { size, png } of entries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0; // palette
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    dir.push(entry);
    payloads.push(png);
  }

  return Buffer.concat([header, ...dir, ...payloads]);
}

const outDir = path.join(__dirname, '..', 'build');
fs.mkdirSync(outDir, { recursive: true });

const icoSizes = [16, 32, 48, 64, 256];
const entries = icoSizes.map((size) => ({ size, png: buildPng(size) }));
const mainPng = entries[entries.length - 1].png;
const ico = buildIco(entries);

fs.writeFileSync(path.join(outDir, 'icon.png'), mainPng);
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico);
console.log(
  `Generated build/icon.png (${mainPng.length} bytes) and build/icon.ico (${ico.length} bytes, ${icoSizes.join('/')}px)`,
);
