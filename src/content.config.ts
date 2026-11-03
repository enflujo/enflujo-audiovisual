import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const imagen = z.string().optional();
const publicado = z.boolean().default(false);
const etiquetas = z
  .union([z.string(), z.array(z.string())])
  .default([])
  .transform((valor) =>
    typeof valor === 'string'
      ? valor
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : valor
  );
const fecha = z
  .union([z.string(), z.number()])
  .optional()
  .transform((valor) => (valor === undefined ? undefined : String(valor)));

const edicion = z.object({
  nombreAnterior: z.string().optional(),
  periodo: z.string(),
  inicio: z.string(),
  fin: z.string(),
  semanas: z.union([z.literal(8), z.literal(16)]),
  diasClase: z.array(z.number().int().min(0).max(6)).min(1),
  encabezado: z.object({
    docente: z.object({ nombre: z.string(), correo: z.email() }),
    monitores: z.array(z.object({ nombre: z.string(), correo: z.email() })).default([]),
    horario: z.string(),
    salon: z.string(),
    atencion: z.string(),
  }),
  entregas: z
    .array(
      z.object({
        sesion: z.number().int().positive().optional(),
        fecha: z.string().optional(),
        titulo: z.string(),
        porcentaje: z.number().min(0).max(100).optional(),
        nota: z.string().optional(),
        guia: reference('assignments').optional(),
      })
    )
    .default([]),
  sesiones: z.array(z.object({ titulo: z.string(), descripcion: z.string() })),
  excepciones: z
    .array(
      z.object({
        fecha: z.string(),
        tipo: z.enum(['sin-clase', 'clase', 'reposicion']),
        nota: z.string().optional(),
      })
    )
    .default([]),
  festivosAdicionales: z.array(z.object({ fecha: z.string(), nombre: z.string() })).default([]),
  festivosIgnorados: z.array(z.string()).default([]),
  pausas: z
    .array(
      z.object({
        inicio: z.string(),
        fin: z.string(),
        titulo: z.string(),
        nota: z.string().optional(),
      })
    )
    .default([]),
});

const courses = defineCollection({
  loader: file('./contenido/cursos.json'),
  schema: z.object({
    codigo: z.string(),
    numero: z.string(),
    titulo: z.string(),
    tituloCorto: z.string(),
    descripcion: z.string(),
    enfoque: z.string(),
    color: z.string(),
    duracion: z.string(),
    periodo: z.string(),
    publicado,
  }),
});

const programs = defineCollection({
  loader: glob({ pattern: '**/programa.{md,mdx}', base: './contenido/cursos' }),
  schema: z.object({
    titulo: z.string(),
    bajada: z.string(),
    tipo: z.string(),
    curso: reference('courses'),
    codigo: z.string(),
    periodo: z.string(),
    duracion: z.string(),
    imagen,
    publicado,
    edicion: edicion.optional(),
  }),
});

const assignments = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/entregas' }),
  schema: z.object({
    titulo: z.string(),
    bajada: z.string(),
    tipo: z.string().default('Guía de entrega'),
    curso: reference('courses'),
    orden: z.number().default(99),
    imagen,
    publicado,
  }),
});

const materialSchema = z.object({
  titulo: z.string(),
  bajada: z.string(),
  tipo: z.string(),
  clase: z.enum(['tutorial', 'recurso']),
  herramienta: z.enum(['taller-camaras']).optional(),
  compartido: z.boolean(),
  cursos: z.array(reference('courses')).default([]),
  duracion: z.string(),
  orden: z.number().default(99),
  imagen,
  etiquetas,
  publicado,
});

const materials = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/materiales' }),
  schema: materialSchema,
});

const tutorials = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/tutoriales' }),
  schema: materialSchema,
});

const references = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/referentes' }),
  schema: z.object({
    titulo: z.string(),
    autor: z.string(),
    bajada: z.string(),
    tipo: z.string(),
    fecha,
    etiquetas,
    cursos: z.array(reference('courses')).default([]),
    orden: z.number().default(99),
    enlace: z.url(),
    publicado,
    embed: z
      .object({
        proveedor: z.enum(['youtube', 'vimeo']),
        id: z.string(),
      })
      .optional(),
  }),
});

const viewing = defineCollection({
  loader: file('./contenido/donde-ver.json'),
  schema: z.object({
    titulo: z.string(),
    bajada: z.string(),
    tipo: z.string(),
    region: z.string(),
    acceso: z.string(),
    accesoTipo: z.enum(['gratuito', 'registro', 'mixto', 'pago']),
    utilidad: z.string(),
    etiquetas,
    enlace: z.url(),
    imagen,
    ajusteImagen: z.enum(['cover', 'contain']).default('cover'),
    orden: z.number().default(99),
    publicado,
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/proyectos' }),
  schema: z.object({
    titulo: z.string(),
    autor: z.string(),
    bajada: z.string(),
    curso: reference('courses'),
    periodo: z.string(),
    tipo: z.string(),
    fecha,
    etiquetas,
    destacado: z.boolean().default(false),
    orden: z.number().default(99),
    imagen: z.string(),
    publicado,
    consentimiento: z.boolean().default(false),
    enlaceExterno: z.url().optional(),
    embed: z
      .object({
        proveedor: z.enum(['youtube', 'vimeo', 'sitio']),
        id: z.string().optional(),
        url: z.url().optional(),
      })
      .optional(),
    licencia: z.string().default('Todos los derechos reservados'),
  }),
});

const gallery = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './contenido/galeria' }),
  schema: z.object({
    titulo: z.string(),
    bajada: z.string(),
    fecha,
    orden: z.number().default(99),
    imagen: z.string(),
    cursos: z.array(reference('courses')).default([]),
    publicado,
  }),
});

export const collections = {
  courses,
  programs,
  assignments,
  materials,
  tutorials,
  references,
  viewing,
  projects,
  gallery,
};
