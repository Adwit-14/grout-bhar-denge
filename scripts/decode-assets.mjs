// Binary assets are stored as base64 text in assets-b64/ and decoded before every dev/build run.
import fs from 'node:fs';
import path from 'node:path';

const targets = {
  'mason-face.png': 'src/assets',
  'grout-bhar-denge.mp3': 'public',
  'icon-192.png': 'public',
  'icon-512.png': 'public',
};

for (const [name, dir] of Object.entries(targets)) {
  const src = path.join('assets-b64', `${name}.b64`);
  const dest = path.join(dir, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dest, Buffer.from(fs.readFileSync(src, 'utf8'), 'base64'));
}
console.log('assets decoded');
