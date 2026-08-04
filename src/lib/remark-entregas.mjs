function textoPlano(nodo) {
  if (nodo.type === 'text') return nodo.value;
  return Array.isArray(nodo.children) ? nodo.children.map(textoPlano).join('') : '';
}

function enlaceEntrega(entrega, curso, base) {
  const guiaId = typeof entrega.guia === 'string' ? entrega.guia : entrega.guia?.id;
  if (!guiaId || !curso) return { type: 'text', value: entrega.titulo };
  const slug = guiaId.split('/').at(-1);
  const prefijo = base ? `/${base.replace(/^\/+|\/+$/g, '')}` : '';

  return {
    type: 'link',
    url: `${prefijo}/cursos/${curso}/entregas/${slug}/`,
    children: [{ type: 'text', value: entrega.titulo }],
  };
}

function itemEntrega(entrega, curso, base) {
  const contenido = [];
  const titulo = enlaceEntrega(entrega, curso, base);

  if (entrega.porcentaje !== undefined) {
    contenido.push({ type: 'strong', children: [{ type: 'text', value: `${entrega.porcentaje} %` }] });
    contenido.push({ type: 'text', value: ' · ' });
    contenido.push(titulo);
  } else {
    contenido.push(titulo);
  }

  if (entrega.nota) contenido.push({ type: 'text', value: ` — ${entrega.nota}` });

  return {
    type: 'listItem',
    spread: false,
    children: [{ type: 'paragraph', children: contenido }],
  };
}

export default function remarkEntregas({ base = '' } = {}) {
  return (arbol, archivo) => {
    const frontmatter = archivo.data?.astro?.frontmatter ?? archivo.data?.frontmatter;
    const entregas = frontmatter?.edicion?.entregas;
    if (!Array.isArray(entregas) || entregas.length === 0) return;

    const indiceCriterios = arbol.children.findIndex(
      (nodo) =>
        nodo.type === 'heading' &&
        nodo.depth === 2 &&
        textoPlano(nodo).toLocaleLowerCase('es').startsWith('criterios de evaluación')
    );
    const indiceNotas = arbol.children.findIndex(
      (nodo) =>
        nodo.type === 'heading' &&
        nodo.depth === 2 &&
        textoPlano(nodo).toLocaleLowerCase('es') === 'para tener en cuenta'
    );
    const indiceInsercion =
      indiceCriterios >= 0 ? indiceCriterios : indiceNotas >= 0 ? indiceNotas : arbol.children.length;

    arbol.children.splice(
      indiceInsercion,
      0,
      { type: 'heading', depth: 2, children: [{ type: 'text', value: 'Entregas' }] },
      {
        type: 'list',
        ordered: false,
        spread: false,
        children: entregas.map((entrega) => itemEntrega(entrega, frontmatter.curso, base)),
      }
    );
  };
}
