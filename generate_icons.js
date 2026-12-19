import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(size) {
  // Simple PNG generator with gradient blue circle and yellow/white "H" symbol for HEBAT UNAIR
  const width = size;
  const height = size;
  
  const rawData = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  
  const center = size / 2;
  const radius = size * 0.44;
  
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter type: None
    for (let x = 0; x < width; x++) {
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist <= radius) {
        // Inner blue gradient with gold border
        const t = (y / height);
        let r = Math.round(15 * (1 - t) + 24 * t);
        let g = Math.round(59 * (1 - t) + 115 * t);
        let b = Math.round(180 * (1 - t) + 235 * t);
        let a = 255;
        
        // Gold rim
        if (dist >= radius - 2 && size >= 32) {
          r = 234; g = 179; b = 8;
        }
        
        // Draw modern H / book shape
        const nx = x / size;
        const ny = y / size;
        
        const isLeftBar = nx >= 0.28 && nx <= 0.38 && ny >= 0.26 && ny <= 0.74;
        const isRightBar = nx >= 0.62 && nx <= 0.72 && ny >= 0.26 && ny <= 0.74;
        const isMidBar = nx >= 0.28 && nx <= 0.72 && ny >= 0.46 && ny <= 0.56;
        const isDot = nx >= 0.45 && nx <= 0.55 && ny >= 0.28 && ny <= 0.38;
        
        if (isLeftBar || isRightBar || isMidBar || isDot) {
          r = 255; g = 255; b = 255; // White letter H
          if (isDot) {
            r = 250; g = 204; b = 21; // Yellow accent dot
          }
        }

        rawData[offset++] = r;
        rawData[offset++] = g;
        rawData[offset++] = b;
        rawData[offset++] = a;
      } else {
        // Transparent
        rawData[offset++] = 0;
        rawData[offset++] = 0;
        rawData[offset++] = 0;
        rawData[offset++] = 0;
      }
    }
  }

  const deflated = zlib.deflateSync(rawData);
  
  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);
  
  // IDAT chunk
  const idatChunk = makeChunk('IDAT', deflated);
  
  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));
  
  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

const table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  table[i] = c;
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(8 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const typeAndData = chunk.subarray(4, 8 + len);
  const crc = crc32(typeAndData);
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

const iconsDir = path.resolve('assets/icons');
fs.mkdirSync(iconsDir, { recursive: true });

[16, 48, 128].forEach(size => {
  const png = createPNG(size);
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), png);
  console.log(`Generated icon${size}.png (${size}x${size})`);
});
