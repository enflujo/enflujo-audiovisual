import { getHolidaysByYear } from 'colombian-holidays/getHolidaysByYear';
import type { CollectionEntry } from 'astro:content';

type Edicion = NonNullable<CollectionEntry<'programs'>['data']['edicion']>;

export interface SesionCalculada {
  fecha: string;
  fechaLarga: string;
  semana?: number;
  pausa?: string;
  numero?: number;
  titulo: string;
  descripcion: string;
  festivo?: string;
  sinClase: boolean;
  entregas: Edicion['entregas'];
  nota?: string;
}

const unDia = 86_400_000;

function desdeIso(fecha: string): Date {
  return new Date(`${fecha}T12:00:00.000Z`);
}

function aIso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

function fechaLarga(fecha: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(fecha);
}

export function crearCalendario(edicion: Edicion): SesionCalculada[] {
  const inicio = desdeIso(edicion.inicio);
  const fin = desdeIso(edicion.fin);
  if (fin < inicio) throw new Error(`La edición ${edicion.periodo} termina antes de comenzar.`);
  const semanasCalendario = Math.floor((fin.getTime() - inicio.getTime()) / (unDia * 7)) + 1;
  const semanasEnPausa = new Set<number>();
  for (const pausa of edicion.pausas) {
    const inicioPausa = desdeIso(pausa.inicio);
    const finPausa = desdeIso(pausa.fin);
    if (finPausa < inicioPausa) throw new Error(`La pausa “${pausa.titulo}” termina antes de comenzar.`);
    for (let cursor = new Date(inicioPausa); cursor <= finPausa; cursor = new Date(cursor.getTime() + unDia)) {
      if (edicion.diasClase.includes(cursor.getUTCDay())) {
        semanasEnPausa.add(Math.floor((cursor.getTime() - inicio.getTime()) / (unDia * 7)) + 1);
      }
    }
  }
  const semanasEnRango = semanasCalendario - semanasEnPausa.size;
  if (semanasEnRango !== edicion.semanas) {
    throw new Error(
      `La edición ${edicion.periodo} declara ${edicion.semanas} semanas, pero el rango contiene ${semanasEnRango}.`
    );
  }

  const festivos = new Map<string, string>();
  for (let anio = inicio.getUTCFullYear(); anio <= fin.getUTCFullYear(); anio += 1) {
    for (const festivo of getHolidaysByYear(anio)) {
      festivos.set(festivo.celebrationDate, festivo.name);
    }
  }
  for (const fecha of edicion.festivosIgnorados) festivos.delete(fecha);
  for (const festivo of edicion.festivosAdicionales) festivos.set(festivo.fecha, festivo.nombre);

  const excepciones = new Map(edicion.excepciones.map((item) => [item.fecha, item]));
  const fechasClase = new Set<string>();
  for (let cursor = new Date(inicio); cursor <= fin; cursor = new Date(cursor.getTime() + unDia)) {
    if (edicion.diasClase.includes(cursor.getUTCDay())) fechasClase.add(aIso(cursor));
  }
  for (const excepcion of edicion.excepciones) {
    if (excepcion.tipo === 'reposicion') fechasClase.add(excepcion.fecha);
  }
  const fechas = new Set(fechasClase);
  for (const entrega of edicion.entregas) {
    if (entrega.fecha) fechas.add(entrega.fecha);
  }

  let indiceContenido = 0;
  const calendario = [...fechas].sort().map((fecha): SesionCalculada => {
    const dia = desdeIso(fecha);
    const excepcion = excepciones.get(fecha);
    const nombreFestivo = festivos.get(fecha);
    const pausa = edicion.pausas.find((item) => fecha >= item.inicio && fecha <= item.fin);
    const entregasPorFecha = edicion.entregas.filter((item) => item.fecha === fecha);
    const entregaFueraDeClase = entregasPorFecha.length > 0 && !fechasClase.has(fecha);
    const sinClase =
      Boolean(pausa) || excepcion?.tipo === 'sin-clase' || Boolean(nombreFestivo && excepcion?.tipo !== 'clase');
    const numero = sinClase || entregaFueraDeClase ? undefined : indiceContenido + 1;
    const contenido = sinClase || entregaFueraDeClase ? undefined : edicion.sesiones[indiceContenido++];
    const entregasPorSesion = numero
      ? edicion.entregas.filter((item) => item.sesion === numero && !entregasPorFecha.includes(item))
      : [];
    const entregas = [...entregasPorFecha, ...entregasPorSesion];
    const primeraEntrega = entregas[0];
    const semanaCalendario = Math.floor((dia.getTime() - inicio.getTime()) / (unDia * 7)) + 1;
    const semana = pausa
      ? undefined
      : semanaCalendario - [...semanasEnPausa].filter((numeroSemana) => numeroSemana < semanaCalendario).length;
    return {
      fecha,
      fechaLarga: fechaLarga(dia),
      semana,
      pausa: pausa?.titulo,
      numero,
      titulo:
        contenido?.titulo ??
        primeraEntrega?.titulo ??
        pausa?.titulo ??
        (sinClase ? (nombreFestivo ?? 'Sin clase') : 'Sesión por definir'),
      descripcion: contenido?.descripcion ?? '',
      festivo: nombreFestivo,
      sinClase,
      entregas,
      nota: pausa?.nota ?? excepcion?.nota,
    };
  });

  if (indiceContenido < edicion.sesiones.length) {
    const faltantes = edicion.sesiones.length - indiceContenido;
    throw new Error(
      `La edición ${edicion.periodo} tiene ${faltantes} sesiones sin fecha. Amplía el rango o añade una reposición.`
    );
  }

  return calendario;
}
