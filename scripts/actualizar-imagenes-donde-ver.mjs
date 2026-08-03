import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const raiz = process.cwd();
const fuente = path.join(raiz, 'contenido', 'donde-ver.json');
const destino = path.join(raiz, 'estaticos', 'imagenes', 'donde-ver');
const sitios = JSON.parse(await readFile(fuente, 'utf8'));
const extensiones = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

await mkdir(destino, { recursive: true });

function atributos(meta) {
  return Object.fromEntries(
    [...meta.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(([, nombre, valor]) => [nombre.toLowerCase(), valor])
  );
}

function encontrarImagen(html, pagina) {
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([meta]) => atributos(meta));
  const prioridades = ['og:image:secure_url', 'og:image', 'twitter:image'];
  for (const propiedad of prioridades) {
    const meta = metas.find(
      (item) => item.property?.toLowerCase() === propiedad || item.name?.toLowerCase() === propiedad
    );
    if (meta?.content) return new URL(meta.content, pagina).href;
  }
}

for (const sitio of sitios) {
  try {
    const pagina = await fetch(sitio.enlace, {
      headers: {
        accept: 'text/html,application/xhtml+xml',
        'user-agent': 'Mozilla/5.0 (compatible; ArchivoDeClase/1.0; +https://github.com/)',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
    if (!pagina.ok) throw new Error(`página ${pagina.status}`);
    const imagenRemota = encontrarImagen(await pagina.text(), pagina.url);
    if (!imagenRemota) throw new Error('sin imagen OG');

    const respuesta = await fetch(imagenRemota, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; ArchivoDeClase/1.0)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
    if (!respuesta.ok) throw new Error(`imagen ${respuesta.status}`);
    const tipo = respuesta.headers.get('content-type')?.split(';')[0].toLowerCase() ?? '';
    const extension = extensiones.get(tipo);
    if (!extension) throw new Error(`formato no admitido: ${tipo || 'desconocido'}`);
    const bytes = Buffer.from(await respuesta.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) throw new Error('imagen mayor a 8 MB');

    const nombre = `${sitio.id}.${extension}`;
    await writeFile(path.join(destino, nombre), bytes);
    console.log(`OK\t${sitio.id}\t/imagenes/donde-ver/${nombre}\t${imagenRemota}`);
  } catch (error) {
    console.log(`OMITIDA\t${sitio.id}\t${error instanceof Error ? error.message : String(error)}`);
  }
}
