// Original geometric % ledger emblem for URSSAF Micro Calc (FR). Pure Node PNG generator.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x244855;   // Deep French slate-blue
  const fg = 0xf5f3ec;   // Warm stone paper
  const border = 0x356170;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / n;
      const py = (y + 0.5) / n;

      // Subtle inner ledger frame
      const margin = 0.09;
      const frameThick = 0.022;
      const inOuter = px >= margin && px <= 1 - margin && py >= margin && py <= 1 - margin;
      const inInner = px >= margin + frameThick && px <= 1 - margin - frameThick &&
                      py >= margin + frameThick && py <= 1 - margin - frameThick;
      const isFrame = inOuter && !inInner;

      // Geometric % sign: diagonal slash + two crisp rings
      const slashDist = distToSegment(px, py, 0.30, 0.70, 0.70, 0.30);
      const topDotDist = Math.hypot(px - 0.34, py - 0.34);
      const botDotDist = Math.hypot(px - 0.66, py - 0.66);

      const isSlash = slashDist < 0.036;
      const isTopRing = topDotDist >= 0.042 && topDotDist <= 0.094;
      const isBotRing = botDotDist >= 0.042 && botDotDist <= 0.094;

      let color = bg;
      if (isFrame) color = border;
      if (isSlash || isTopRing || isBotRing) color = fg;

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
