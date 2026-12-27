// Dessine les icônes (soleil et lagune) sans dépendance.
import zlib from 'node:zlib'; import fs from 'node:fs/promises';
const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const bloc = (t, d) => { const l = Buffer.alloc(4), x = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(x)); return Buffer.concat([l, x, c]); };
const coul = (x, y) => {
  const onde = (b, a, p) => b + Math.sin(x * Math.PI * 3 + p) * a;
  if (y > onde(0.80, 0.02, 4)) return [11, 52, 64]; if (y > onde(0.69, 0.024, 2.6)) return [7, 122, 128]; if (y > onde(0.58, 0.028, 1.2)) return [63, 182, 174];
  if (Math.hypot(x - 0.5, y - 0.55) < 0.23) return [247, 178, 103]; return [223, 245, 239];
};
await fs.mkdir('public/icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const d = Buffer.alloc(n * (n * 3 + 1)); let o = 0;
  for (let y = 0; y < n; y++) { d[o++] = 0; for (let x = 0; x < n; x++) { const s = [0, 0, 0]; for (let i = 0; i < 9; i++) coul((x + (i % 3 + 0.5) / 3) / n, (y + ((i / 3 | 0) + 0.5) / 3) / n).forEach((v, k) => { s[k] += v; }); for (const v of s) d[o++] = Math.round(v / 9); } }
  const e = Buffer.alloc(13); e.writeUInt32BE(n, 0); e.writeUInt32BE(n, 4); e[8] = 8; e[9] = 2;
  await fs.writeFile(`public/icons/${n}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', e), bloc('IDAT', zlib.deflateSync(d, { level: 9 })), bloc('IEND', Buffer.alloc(0))]));
}
