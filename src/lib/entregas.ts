export function slugEntrega(id: string): string {
  return id.split('/').at(-1) ?? id;
}

export function rutaEntrega(cursoId: string, entregaId: string): string {
  return `/cursos/${cursoId}/entregas/${slugEntrega(entregaId)}/`;
}
