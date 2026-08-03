import { createServer } from 'node:http';
import { access, copyFile, mkdir, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const raiz = path.resolve('publico');
const salidaLocal = path.resolve('output', 'pdf');

const tipos = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

async function existe(ruta) {
  try {
    await access(ruta);
    return true;
  } catch {
    return false;
  }
}

async function buscarChrome() {
  const candidatos = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const candidato of candidatos) {
    if (await existe(candidato)) return candidato;
  }
  throw new Error('No se encontró Chrome o Edge. Define CHROME_PATH para generar los PDF.');
}

async function encontrarImprimibles(directorio = raiz) {
  const encontrados = [];
  for (const item of await readdir(directorio, { withFileTypes: true })) {
    const ruta = path.join(directorio, item.name);
    if (item.isDirectory()) encontrados.push(...(await encontrarImprimibles(ruta)));
    if (item.isFile() && item.name === 'index.html' && ruta.includes(`${path.sep}imprimir${path.sep}`)) {
      const relativa = path.relative(raiz, ruta).split(path.sep);
      const indiceCursos = relativa.indexOf('cursos');
      const indicePrograma = relativa.indexOf('programa');
      if (indiceCursos >= 0 && indicePrograma > indiceCursos && relativa[indicePrograma + 1] === 'imprimir') {
        const html = await readFile(ruta, 'utf8');
        const periodo = html.match(/data-programa-periodo="([^"]+)"/)?.[1];
        if (!periodo) throw new Error(`No se encontró el periodo del programa en ${ruta}.`);
        encontrados.push({
          curso: relativa[indiceCursos + 1],
          periodo,
          url: `/${relativa.slice(0, -1).join('/')}/`,
        });
      }
    }
  }
  return encontrados;
}

const inicioHtml = await readFile(path.join(raiz, 'index.html'), 'utf8');
const coincidenciaBase = inicioHtml.match(/(?:href|src)="([^"?]*?)\/_astro\//);
const base = coincidenciaBase?.[1] ?? '';

const servidor = createServer(async (peticion, respuesta) => {
  try {
    const pathname = decodeURIComponent(new URL(peticion.url ?? '/', 'http://localhost').pathname);
    const sinBase = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
    let relativa = sinBase.replace(/^\/+/, '');
    if (!relativa || relativa.endsWith('/')) relativa += 'index.html';
    const archivo = path.resolve(raiz, relativa);
    if (!archivo.startsWith(raiz) || !(await existe(archivo)) || !(await stat(archivo)).isFile()) {
      respuesta.writeHead(404).end('No encontrado');
      return;
    }
    respuesta.writeHead(200, { 'Content-Type': tipos[path.extname(archivo)] ?? 'application/octet-stream' });
    respuesta.end(await readFile(archivo));
  } catch (error) {
    respuesta.writeHead(500).end(String(error));
  }
});

await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
const direccion = servidor.address();
if (!direccion || typeof direccion === 'string') throw new Error('No fue posible iniciar el servidor de impresión.');

const imprimibles = await encontrarImprimibles();
const navegador = await chromium.launch({ executablePath: await buscarChrome(), headless: true });

try {
  for (const programa of imprimibles) {
    const pagina = await navegador.newPage();
    await pagina.goto(`http://127.0.0.1:${direccion.port}${base}${programa.url}`, { waitUntil: 'networkidle' });
    await pagina.evaluate(() => document.fonts.ready);
    const carpetaPublica = path.join(raiz, 'programas', programa.curso);
    const carpetaLocal = path.join(salidaLocal, programa.curso);
    await mkdir(carpetaPublica, { recursive: true });
    await mkdir(carpetaLocal, { recursive: true });
    const destinoPublico = path.join(carpetaPublica, `${programa.periodo}.pdf`);
    await pagina.pdf({
      path: destinoPublico,
      format: 'Letter',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="box-sizing:border-box;display:flex;width:100%;justify-content:space-between;padding:0 15mm;color:#181816;font:7px monospace;text-transform:uppercase"><span>Archivo de clase</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    });
    await copyFile(destinoPublico, path.join(carpetaLocal, `${programa.periodo}.pdf`));
    await pagina.close();
    process.stdout.write(`PDF · ${programa.curso} · ${programa.periodo}\n`);
  }
} finally {
  await navegador.close();
  servidor.close();
}

if (imprimibles.length === 0) throw new Error('No se encontraron programas publicados para exportar.');
