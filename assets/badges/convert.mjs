import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const WIDTH = 1240; // 105mm @ ~300 DPI
const HEIGHT = 1535; // 130mm @ ~300 DPI

const files = (await readdir(dir)).filter((f) => f.endsWith('.svg'));
for (const f of files) {
  const out = path.join(dir, f.replace(/\.svg$/, '.png'));
  await sharp(path.join(dir, f), { density: 300 })
    .resize(WIDTH, HEIGHT, { fit: 'fill' })
    .png()
    .toFile(out);
  console.log('wrote', out);
}
