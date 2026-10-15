import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.argv[2] || join(root, '..', 'enflujo-taller-camaras'));
const destination = join(root, 'estaticos', 'herramientas', 'taller-camaras');
await mkdir(join(destination, 'vendor'), { recursive: true });
for (const file of [
  'styles.css',
  'app.js',
  'scene.js',
  'optics.js',
  'diagram.js',
  'boceto-original.html',
  'vendor/three.module.js',
  'vendor/three.core.js',
  'vendor/LICENSE-three.txt',
]) {
  await copyFile(join(source, file), join(destination, file));
}
const html = await readFile(join(source, 'index.html'), 'utf8');
await writeFile(
  join(destination, 'index.html'),
  html
    .replace('class="brand" href="./"', 'class="brand" href="../../tutoriales/"')
    .replace(
      '</head>',
      '  <script src="../taller-camaras-clase.js"></script>\n  <link rel="stylesheet" href="../taller-camaras-clase.css">\n  <link rel="stylesheet" href="galeria.css">\n  <script type="module" src="galeria.js"></script>\n</head>'
    )
);
console.log(`Taller sincronizado desde ${source}`);
