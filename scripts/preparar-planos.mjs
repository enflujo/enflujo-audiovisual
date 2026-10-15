import { mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) {
  console.error('Uso: node scripts/preparar-planos.mjs <carpeta de fragmentos>');
  process.exit(1);
}
const source = resolve(process.argv[2]);
const destination = join(root, 'estaticos/herramientas/taller-camaras/planos');
mkdirSync(destination, { recursive: true });
const clips = [
  ['amazona.mov', 'amazona'],
  ['Bergman persona.mov', 'persona'],
  ['charles lim.mov', 'one-day'],
  ['in the mood for love.mov', 'in-the-mood-for-love'],
  ['moonlight.mov', 'moonlight'],
  ['paz encina.mov', 'ejercicios-de-memoria'],
  ['playtime.mov', 'playtime'],
  ['zidane.mov', 'zidane'],
  ['tres colores - azul escena doctor en ojo.mov', 'tres-colores-azul'],
];
function ffmpeg(args) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('No se pudo preparar el fragmento.');
}
for (const [file, id] of clips) {
  console.log(`Preparando ${id}…`);
  const video = join(destination, `${id}.mp4`);
  ffmpeg([
    '-i',
    join(source, file),
    '-map',
    '0:v:0',
    '-map',
    '0:a:0?',
    '-vf',
    'scale=1280:-2',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '24',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    '-y',
    video,
  ]);
  ffmpeg([
    '-ss',
    '2',
    '-i',
    video,
    '-frames:v',
    '1',
    '-vf',
    'scale=960:-2',
    '-q:v',
    '3',
    '-y',
    join(destination, `${id}.jpg`),
  ]);
}
