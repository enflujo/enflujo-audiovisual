const mediaBase = import.meta.env.PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '');
const siteBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function mediaUrl(origen: string): string {
  if (/^https?:\/\//i.test(origen)) return origen;
  const ruta = origen.replace(/^\/+/, '');
  if (mediaBase) return `${mediaBase}/${ruta}`;
  return `${siteBase}/${ruta}`;
}
