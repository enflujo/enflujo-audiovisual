import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const [curso, periodo, ...adicionales] = process.argv.slice(2);

if (!curso || !periodo || adicionales.length > 0) {
  throw new Error('Uso: yarn archivar <curso> <periodo>');
}
if (!/^[a-z0-9-]+$/.test(curso) || !/^[a-zA-Z0-9._-]+$/.test(periodo)) {
  throw new Error('El curso o el periodo contienen caracteres no permitidos.');
}

const manifiestoRuta = path.resolve('contenido', 'programas-archivados.json');
const origen = path.resolve('output', 'pdf', curso, `${periodo}.pdf`);
const carpetaDestino = path.resolve('estaticos', 'programas', curso);
const destino = path.join(carpetaDestino, `${periodo}.pdf`);

try {
  await access(origen);
} catch {
  throw new Error(`No existe ${path.relative(process.cwd(), origen)}. Ejecuta primero yarn release y revisa el PDF.`);
}

const archivados = JSON.parse(await readFile(manifiestoRuta, 'utf8'));
if (!Array.isArray(archivados)) throw new Error('El manifiesto de programas archivados no es una lista válida.');
if (archivados.some((item) => item.curso === curso && item.periodo === periodo)) {
  throw new Error(`El programa ${curso} · ${periodo} ya está en el archivo.`);
}

try {
  await access(destino);
  throw new Error(`Ya existe ${path.relative(process.cwd(), destino)}. No se sobrescribió.`);
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

await mkdir(carpetaDestino, { recursive: true });
await copyFile(origen, destino);
archivados.push({
  id: `${curso}-${periodo}`,
  curso,
  periodo,
  archivo: `/programas/${curso}/${periodo}.pdf`,
  fechaArchivo: new Date().toISOString().slice(0, 10),
});
archivados.sort((a, b) => a.curso.localeCompare(b.curso) || b.periodo.localeCompare(a.periodo));
await writeFile(manifiestoRuta, `${JSON.stringify(archivados, null, 2)}\n`, 'utf8');

process.stdout.write(`Archivado · ${curso} · ${periodo}\nRevisa el PDF y los cambios de Git antes de hacer commit.\n`);
