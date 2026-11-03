# Archivo de clase

Sitio editorial estático para **Laboratorio de animación**, **Taller Audiovisual I** y **Narrativa Audiovisual II**. Cada curso conserva su programa y recursos internos; tutoriales, referentes, registros y proyectos forman un archivo común.

La arquitectura usa Astro y colecciones de contenido validadas. El texto vive en Markdown/MDX, el sitio se publica gratis en GitHub Pages y las imágenes pueden comenzar dentro del repositorio para trasladarse después a Cloudflare R2 sin reescribir los componentes.

## Trabajar en local

Necesitas Node.js 22 y Corepack:

```bash
corepack enable
yarn install
yarn dev
```

Astro mostrará la dirección local. La compilación de producción se comprueba con:

```bash
yarn build
```

Este comando valida tipos, cabeceras de contenido, referencias entre colecciones y todas las rutas antes de generar los archivos en `publico`.

## Dónde vive cada cosa

- `contenido/cursos.json`: nombre, código, color y descripción de los tres cursos.
- `contenido/cursos/<curso>/programa.md`: único programa vigente de cada curso, incluidos sus datos semestrales y calendario.
- `contenido/entregas/<curso>`: guías independientes para explicar las entregas y enlazarlas desde el programa.
- `contenido/programas-archivados.json`: índice de los PDF que decidiste congelar como archivo.
- `contenido/tutoriales`: tutoriales compartidos.
- `contenido/materiales`: recursos internos de los cursos y tutoriales existentes que siguen allí.
- `contenido/referentes`: fichas y enlaces de la biblioteca de referentes.
- `contenido/proyectos`: proyectos de estudiantes, publicación, consentimiento y embebidos.
- `contenido/galeria`: registros visuales breves del proceso de clase.
- `src/content.config.ts`: reglas que validan todas esas colecciones.
- `src/pages`: plantillas y rutas del sitio.
- `src/components/mdx`: bloques editoriales disponibles dentro de archivos `.mdx`.
- `estaticos`: archivos públicos pequeños, iconos y tarjeta social.

## Crear contenido

Para un tutorial compartido, duplica un archivo de `contenido/tutoriales` y usa esta cabecera:

```md
---
titulo: Del material al primer corte
bajada: Una descripción breve para la tarjeta y la portada.
tipo: Montaje
clase: tutorial
compartido: true
publicado: false
cursos: [laboratorio-animacion, taller-audiovisual-1, narrativa-audiovisual-2]
duracion: 15 min
orden: 3
imagen: /imagenes/primer-corte.jpg
---
```

Para un recurso interno cambia `clase` a `recurso`, `compartido` a `false` y deja solamente los cursos que deben mostrarlo. El nombre del archivo se convierte en su dirección; por ejemplo, `primer-corte.md` crea `tutoriales/primer-corte/`.

Todo contenido editable —cursos, programas, materiales, referentes, sitios de **Dónde ver**, proyectos y registros de galería— usa la bandera `publicado`. Crea y revisa borradores con:

```yaml
publicado: false
```

Cuando el contenido esté listo, cambia únicamente esa línea a `publicado: true`. Si la bandera falta, el sitio lo considera borrador. Los borradores se validan durante la compilación, pero no aparecen en listados ni generan una URL pública.

Existe un solo programa web vigente por curso. Los proyectos no aparecen públicamente hasta tener estas dos banderas:

```yaml
publicado: true
consentimiento: true
```

El sitio omite cualquier proyecto que no cumpla ambas condiciones. `consentimiento` no reemplaza a `publicado`: confirma el permiso de mostrar el trabajo, mientras `publicado` controla el momento editorial de salida.

## Programa vigente

El archivo `programa.md` de cada curso es la única fuente del programa que se lee en el sitio y del PDF que se descarga. No existe una segunda página web por semestre.

`contenido/cursos/narrativa-audiovisual-2/programa.md` funciona como ejemplo completo. Su cabecera contiene tres grupos de datos:

- Identificación: curso, código, periodo y nombre anterior.
- Información variable: docente, monitorías, horario, salón y atención.
- Calendario: inicio, fin, número de semanas, días de clase, sesiones y entregas.

Los días de clase usan la numeración de JavaScript: domingo `0`, lunes `1`, martes `2`, miércoles `3`, jueves `4`, viernes `5` y sábado `6`.

```yaml
inicio: '2026-01-20'
fin: '2026-03-12'
semanas: 8
diasClase: [2, 4]

entregas:
  - sesion: 5
    titulo: Entrega 1 · Simulacro del final
    porcentaje: 20
  - fecha: '2026-02-15'
    titulo: Entrega fuera del horario de clase
    porcentaje: 20
  - titulo: Participación y asistencia
    porcentaje: 5

pausas:
  - inicio: '2026-03-16'
    fin: '2026-03-20'
    titulo: Semana de receso
```

El sitio genera automáticamente la sección **Entregas** del programa a partir de esta lista, incluidos sus porcentajes y notas; no debe repetirse en el cuerpo Markdown. También calcula las fechas de las sesiones dentro del rango y vincula al cronograma las entregas que tengan `sesion` o `fecha`. Los rubros generales, como participación o asistencia, pueden omitir ambas. Una entrega fechada puede caer fuera del horario de clase y no crea una sesión adicional.

Cada entrega puede enlazar una guía Markdown mediante `guia`:

```yaml
- sesion: 2
  titulo: 'Entrega 1: Autorretrato en video'
  porcentaje: 10
  guia: taller-audiovisual-1/autorretrato-en-video
```

La referencia corresponde a un archivo dentro de `contenido/entregas`; en este ejemplo, `contenido/entregas/taller-audiovisual-1/autorretrato-en-video.md`. Cuando la guía tiene `publicado: true`, genera la página `cursos/taller-audiovisual-1/entregas/autorretrato-en-video/`. El programa usa ese mismo enlace en la sección **Entregas** y en todas las apariciones de la entrega dentro del cronograma. Una guía puede permanecer como borrador mientras se escribe, pero debe añadirse a `guia` solamente al publicarla; la compilación rechaza referencias que producirían enlaces rotos.

`pausas` es un campo genérico para cualquier semana sin clases. La semana de receso y la Semana Santa se registran del mismo modo; solo cambia el `titulo`:

```yaml
pausas:
  - inicio: '2026-03-16'
    fin: '2026-03-21'
    titulo: Semana de receso
  - inicio: '2026-03-30'
    fin: '2026-04-04'
    titulo: Semana Santa
```

Las pausas académicas se muestran en el cronograma como jornadas sin clase y no consumen una de las semanas de contenido. El rango entre `inicio` y `fin` debe incluir las semanas de pausa para que todas las sesiones conserven su numeración.

Los festivos nacionales colombianos se detectan automáticamente. Cuando coinciden con un día de clase, aparecen como una jornada sin clase y el contenido siguiente avanza a la próxima fecha disponible. Si esto deja sesiones por fuera del rango, la compilación se detiene y pide ampliar la fecha final o añadir una reposición.

Las decisiones particulares del calendario se escriben así:

```yaml
excepciones:
  - fecha: '2026-02-10'
    tipo: sin-clase
    nota: Jornada institucional.
  - fecha: '2026-02-14'
    tipo: reposicion
    nota: Reposición acordada con el grupo.

festivosAdicionales:
  - fecha: '2026-07-13'
    nombre: Festivo nacional adicional

festivosIgnorados: []
```

Una excepción de tipo `clase` permite dictar una sesión aunque la fecha haya sido identificada como festivo. Las listas de festivos adicionales e ignorados permiten responder a cambios legales o decisiones específicas del calendario universitario sin modificar el generador.

El programa vigente crea automáticamente:

- Una página web en `cursos/<curso>/programa/`.
- Una vista tipográfica de impresión en `cursos/<curso>/programa/imprimir/`.
- Un PDF descargable en `programas/<curso>/<periodo>.pdf`.
- Una copia local del PDF en `output/pdf/<curso>/` para revisión o entrega institucional.

Los PDF se regeneran desde la misma fuente; no se editan manualmente.

## Archivar un programa

Archivar es una decisión manual. El sitio nunca convierte automáticamente el programa vigente en histórico. Cuando una edición esté cerrada:

1. Ejecuta `yarn release` para generar el sitio y el PDF.
2. Revisa `output/pdf/<curso>/<periodo>.pdf` y confirma que esa es la versión definitiva.
3. Ejecuta `yarn archivar <curso> <periodo>`. Por ejemplo: `yarn archivar narrativa-audiovisual-2 2026-1`.
4. Revisa los cambios de Git y haz commit únicamente cuando quieras congelar esa versión.

El comando se niega a sobrescribir un PDF o a registrar dos veces el mismo periodo. Al aprobarlo, copia el documento definitivo a `estaticos/programas/<curso>/`, que sí queda versionado, y añade su enlace a `contenido/programas-archivados.json`. El histórico público muestra solamente esos PDF: no crea páginas web antiguas.

Después de archivar puedes actualizar el mismo `programa.md` con el periodo siguiente. El PDF archivado no cambia aunque el programa vigente continúe evolucionando.

## Texto enriquecido con MDX

Usa `.md` para páginas principalmente escritas. Cambia la extensión a `.mdx` cuando necesites composiciones más ricas:

```mdx
<Callout tipo="antes de salir">Lleva una batería adicional y graba diez segundos de prueba.</Callout>

<Figure src="/imagenes/prueba.jpg" alt="Prueba de iluminación" caption="Luz lateral, 17:40." />

<Gallery
  images={[
    { src: '/imagenes/plano-01.jpg', alt: 'Primer plano', caption: 'Ensayo 01' },
    { src: '/imagenes/plano-02.jpg', alt: 'Segundo plano', caption: 'Ensayo 02' },
  ]}
/>

<YouTube id="ID_DEL_VIDEO" title="Demostración" />
<Vimeo id="ID_DEL_VIDEO" title="Proyecto final" />
<ProjectEmbed src="https://sitio-del-proyecto.example" title="Proyecto interactivo" />
<Download href="/archivos/plantilla.pdf" titulo="Plantilla de rodaje" meta="PDF · 220 KB" />
```

Los videos cargan su reproductor solamente cuando alguien decide reproducirlos. Así las páginas largas siguen siendo ligeras aunque contengan varios embebidos.

El taller de cámaras incluye una quinta sección, **Reconstruye un plano**, con fragmentos, créditos y notas por película guardadas en el navegador. La selección y las pistas se editan en `estaticos/herramientas/taller-camaras/galeria.js`; su presentación está en `galeria.css`. Las notas se pueden descargar como texto.

Esta galería usa copias MP4 locales preparadas para la web, con carga de video bajo demanda y carteles JPEG. Para regenerarlas desde los originales (requiere FFmpeg):

```powershell
node scripts/preparar-planos.mjs "C:\ruta\a\planos"
```

El comando escribe únicamente las copias en `estaticos/herramientas/taller-camaras/planos` y conserva los originales. La sincronización del simulador mantiene los enlaces a la galería propia del sitio.

## Imágenes ahora y en R2 después

Mientras el archivo sea pequeño, guarda imágenes comprimidas en `estaticos/imagenes` y escribe rutas como `/imagenes/fotograma.jpg`. Evita subir videos al repositorio: usa YouTube, Vimeo u otro reproductor embebido.

Cuando el volumen de imágenes crezca, crea un bucket público en Cloudflare R2 y define una única variable:

```env
PUBLIC_MEDIA_BASE_URL=https://media.tu-dominio.example
```

Las rutas relativas seguirán siendo iguales en el contenido; `mediaUrl()` les añadirá automáticamente el dominio de R2. Las direcciones externas completas continúan funcionando sin cambios. El archivo `.env.example` documenta la variable y `.env` permanece fuera de Git.

En GitHub configura la misma variable como `PUBLIC_MEDIA_BASE_URL` en **Settings → Secrets and variables → Actions → Variables**. No es necesario activar R2 todavía: dejarla vacía conserva todos los recursos locales.

### Imágenes de la sección Dónde ver

Las plataformas de `contenido/donde-ver.json` forman una colección independiente de los tutoriales y los referentes. Sus fichas pueden filtrarse por región, acceso y tipo de obra.

Para intentar recuperar o actualizar las imágenes públicas que cada plataforma declara en sus metadatos Open Graph:

```bash
yarn imagenes:donde-ver
```

El comando guarda las imágenes disponibles en `estaticos/imagenes/donde-ver` e informa cuáles sitios no publican una imagen compatible. Esas fichas usan automáticamente una portada tipográfica. Después de una actualización, comprueba si cambió la extensión del archivo antes de modificar su campo `imagen`.

## Publicar en GitHub Pages

La acción `.github/workflows/publicar.yml` valida, compila y publica cada cambio enviado a `main`.

1. En GitHub abre **Settings → Pages**.
2. Selecciona **GitHub Actions** como fuente.
3. Envía los cambios a `main`.

La configuración detecta el nombre del repositorio y genera correctamente las rutas cuando Pages sirve el sitio dentro de una subcarpeta. Si más adelante usas un dominio propio, define `SITE_URL` en las variables de Actions con su URL completa.

## Comandos

### Taller de cámaras en Tutoriales

**Tutoriales → Conoce tu cámara** (`/tutoriales/conoce-tu-camara/`) abre el simulador dentro del sitio, con el diagrama visible y un enlace para abrirlo aparte. Su ficha está en `contenido/materiales/conoce-tu-camara.md`; `herramienta: taller-camaras` selecciona la presentación interactiva.

La copia distribuida vive en `estaticos/herramientas/taller-camaras`, incluido Three.js y su licencia. No necesita el servidor del prototipo para funcionar en GitHub Pages. Para incorporar futuras mejoras desde el proyecto vecino:

```bash
node scripts/sincronizar-taller-camaras.mjs
```

También se puede pasar una ruta de origen como argumento. La sincronización copia únicamente archivos de la aplicación y adapta la navegación para este sitio. Los archivos `taller-camaras-clase.js` y `.css` integran el taller sin encabezados duplicados y ajustan la altura del marco. Los hallazgos se guardan en el navegador y origen donde se usa la aplicación; los del servidor independiente no se trasladan automáticamente.

### Desarrollo y publicación

- `yarn dev`: servidor local con recarga automática.
- `yarn build`: valida el contenido y genera el sitio.
- `yarn pdf`: genera los PDF a partir del último build.
- `yarn release`: genera el sitio y todos los PDF; es el comando usado para publicar.
- `yarn archivar <curso> <periodo>`: congela, de forma explícita, un PDF ya revisado.
- `yarn imagenes:donde-ver`: intenta descargar las imágenes OG de las plataformas de visionado.
- `yarn preview`: sirve localmente el último build.
- `yarn lint`: comprueba el formato.
- `yarn lint:fix`: aplica el formato del repositorio.
- `yarn check`: ejecuta formato y build en una sola pasada.
