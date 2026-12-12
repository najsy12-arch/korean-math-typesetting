import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = new Map([
  ['index.html', 'demo/landing/index.html'],
  ['demo/index.html', 'demo/index.html'],
  ['demo/app.mjs', 'demo/app.mjs'],
  ['demo/examples.mjs', 'demo/examples.mjs'],
  ['demo/print-graphs/index.html', 'demo/print-graphs/index.html'],
  ['demo/print-graphs/plot.mjs', 'demo/print-graphs/plot.mjs'],
  ['dist/index.js', 'dist/index.js'],
]);
for (const [out, input] of files) {
  const destination = resolve(root, 'site', out);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(resolve(root, input), destination);
}
