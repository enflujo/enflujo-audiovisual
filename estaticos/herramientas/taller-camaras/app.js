import { APERTURES, ISOS, DEFAULTS, clamp, sanitize, depthOfField, circleOfConfusion } from './optics.js';
import { drawPlan } from './diagram.js';

const $ = (id) => document.getElementById(id);
const KEY = 'enflujo_mirar_v3';
const challenges = [
  {
    title: 'Haz que el fondo desaparezca.',
    copy: 'La jarra se queda. El mundo de atrás se disuelve. ¿Cómo lo harías?',
    hint: 'Abre el diafragma. Después prueba acercarte. ¿Con cuál cambia más el fondo?',
  },
  {
    title: 'Haz que se lea todo el espacio.',
    copy: 'La jarra, los libros, el fondo. ¿Puedes mantenerlos nítidos al mismo tiempo?',
    hint: 'Cierra el diafragma y prueba dónde enfocar. Observa también qué pasa si te alejas.',
  },
  {
    title: 'Mismo objeto. Otro fondo.',
    copy: 'Cambia la distancia focal. Después muévete para que la jarra conserve su tamaño. Mira el fondo.',
    hint: 'Prueba una focal larga y aléjate. Luego una corta y acércate. ¿Qué cambia detrás de la jarra?',
  },
  {
    title: 'La ventana está detrás. ¿Qué quieres ver?',
    copy: 'La ventana ilumina el fondo. Baja el ISO y observa qué pasa con la jarra. ¿Puedes devolverle luz sin perder el exterior?',
    hint: 'Como referencia en Colombia, fija 29.97 fps y 1/60 s. Para 23.976 fps suele usarse 1/48 s. La obturación también cambia el desenfoque del movimiento; aquí se mantiene fija.',
  },
];
let stored;
try {
  stored = JSON.parse(localStorage.getItem(KEY) || 'null');
} catch {}
let state = sanitize(stored?.state),
  saved = Array.isArray(stored?.saved)
    ? stored.saved
        .filter(
          (x) =>
            typeof x.image === 'string' && x.image.startsWith('data:image/jpeg;base64,') && x.image.length < 2000000
        )
        .slice(0, 2)
        .map((x) => ({ ...x, state: sanitize(x.state) }))
    : [];
let studio, saveTimer;
if (typeof stored?.reflection === 'string') $('reflection').value = stored.reflection;
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 3, state, saved, reflection: $('reflection').value }));
    $('save-status').textContent = 'Guardado en este navegador.';
  } catch {
    $('save-status').textContent = 'No se pudo guardar aquí. Descarga tus hallazgos para conservarlos.';
  }
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 200);
}
function update(changed) {
  if (changed === 'distance' || changed === 'separation') {
    if (state.focusPoint) state.focus = clamp(state.distance - state.focusPoint.z, 0.3, 15);
    else if (state.focusTarget === 'subject') state.focus = state.distance;
    else if (state.focusTarget === 'background') state.focus = state.distance + state.separation;
  }
  for (const id of ['aperture', 'focal', 'distance', 'separation', 'focus', 'fill']) $(id).value = state[id];
  $('iso').value = ISOS.indexOf(state.iso);
  $('aperture-out').textContent = `f/${APERTURES[state.aperture]}`;
  $('aperture').setAttribute('aria-valuetext', `f/${APERTURES[state.aperture]}`);
  $('focal-out').textContent = `${state.focal} mm`;
  $('distance-out').textContent = `${state.distance.toFixed(1)} m`;
  $('separation-out').textContent = `${state.separation.toFixed(1)} m`;
  $('focus-out').textContent = `${state.focusName ? state.focusName + ' · ' : ''}${state.focus.toFixed(2)} m`;
  $('focus').setAttribute('aria-valuetext', `${state.focus.toFixed(2)} metros`);
  $('iso-out').textContent = `ISO ${state.iso}`;
  $('fill-out').textContent = `${state.fill}%`;
  $('light-controls').hidden = state.challenge !== 3;
  $('camera-settings').textContent = `${state.focal} mm · f/${APERTURES[state.aperture]} · ISO ${state.iso} · 1/60 s`;
  const c = challenges[state.challenge];
  $('challenge-number').textContent = `EXPLORACIÓN 0${state.challenge + 1}`;
  $('challenge-title').textContent = c.title;
  $('challenge-copy').textContent = c.copy;
  $('hint-copy').textContent = c.hint;
  document.querySelectorAll('[data-challenge]').forEach((b) => {
    const active =
      +b.dataset.challenge === state.challenge && document.getElementById('shot-gallery')?.hidden !== false;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  studio?.update(state);
  const dof = depthOfField(state.focal, APERTURES[state.aperture], state.focus);
  const backgroundCoc = circleOfConfusion(
    state.focal,
    APERTURES[state.aperture],
    state.focus,
    state.distance + state.separation
  );
  const subjectDepth = state.distance - (studio?.subjectPoint()?.z || 0);
  const subjectSharp = circleOfConfusion(state.focal, APERTURES[state.aperture], state.focus, subjectDepth) < 0.03;
  $('observation').textContent =
    state.challenge === 3
      ? state.fill > 35
        ? 'La luz de relleno aclara el sujeto. Compara cuánto detalle conserva la ventana.'
        : 'La ventana es más luminosa que el sujeto. Prueba bajar el ISO y sumar relleno.'
      : !subjectSharp
        ? 'El foco se fue de la jarra. ¿Era lo que buscabas?'
        : backgroundCoc > 0.1
          ? 'La jarra está en foco. El fondo pierde detalle.'
          : backgroundCoc > 0.03
            ? 'La jarra está en foco. Aún puedes reconocer el fondo.'
            : 'La jarra y el fondo conservan detalle.';
  $('optics-note').textContent =
    `Enfoque a ${state.focus.toFixed(2)} m. Nitidez aceptable aproximada: ${dof.near.toFixed(2)} m a ${Number.isFinite(dof.far) ? dof.far.toFixed(2) + ' m' : 'infinito'}.`;
  drawMap();
  scheduleSave();
}
function drawMap() {
  if (!studio) return;
  const result = drawPlan(
    $('map'),
    studio.diagram(),
    depthOfField(state.focal, APERTURES[state.aperture], state.focus)
  );
  if (result)
    $('map-angle').textContent =
      `${result.angle.toFixed(1)}° · ${result.subjectWidth.toFixed(2)} m de ancho a la altura de la jarra`;
}
new ResizeObserver(drawMap).observe($('map').parentElement);
for (const id of ['aperture', 'focal', 'distance', 'separation', 'focus', 'fill', 'iso'])
  $(id).addEventListener('input', () => {
    const previous = state[id];
    state[id] = id === 'iso' ? ISOS[+$('iso').value] : +$(id).value;
    if (id === 'focus') {
      state.focusTarget = 'manual';
      state.focusName = '';
      state.focusPoint = null;
    }
    if (id === 'separation' && state.focusPoint && ['plant', 'background'].includes(state.focusTarget))
      state.focusPoint = { ...state.focusPoint, z: state.focusPoint.z - (state[id] - previous) };
    update(id);
  });
document.querySelectorAll('[data-challenge]').forEach((b) =>
  b.addEventListener('click', () => {
    state.challenge = +b.dataset.challenge;
    $('hint').open = false;
    update();
  })
);
$('focus-subject').addEventListener('click', () => {
  state.focusTarget = 'subject';
  state.focusName = 'Jarra';
  state.focusPoint = studio?.subjectPoint() || null;
  state.focus = state.distance - (state.focusPoint?.z || 0);
  update();
});
$('reset').addEventListener('click', () => {
  state = { ...DEFAULTS, challenge: state.challenge };
  update();
});
$('reflection').addEventListener('input', scheduleSave);
function renderSaved() {
  $('saved-count').textContent = `${saved.length} / 2`;
  $('reflection-wrap').hidden = !saved.length;
  $('capture').disabled = !studio || saved.length >= 2;
  $('capture').textContent = saved.length >= 2 ? 'Dos miradas guardadas' : 'Guardar esta mirada ＋';
  const grid = $('saved-grid');
  grid.replaceChildren();
  if (!saved.length) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = 'Algo cambió y te llamó la atención. Guárdalo con «Guardar esta mirada».';
    grid.append(p);
    return;
  }
  saved.forEach((entry, index) => {
    const article = document.createElement('article');
    article.className = 'saved-card';
    const img = document.createElement('img');
    img.src = entry.image;
    img.alt = `Mirada ${index + 1}: ${entry.state.focal} mm, f/${APERTURES[entry.state.aperture]}, ISO ${entry.state.iso}`;
    article.append(img);
    const row = document.createElement('div'),
      p = document.createElement('p'),
      title = document.createElement('strong');
    title.textContent = `Mirada ${index + 1}`;
    p.append(
      title,
      `${entry.state.focal} mm · f/${APERTURES[entry.state.aperture]} · ISO ${entry.state.iso} · ${entry.state.distance.toFixed(1)} m`
    );
    const actions = document.createElement('div');
    actions.className = 'saved-actions';
    for (const [label, handler] of [
      [
        'Volver a probar',
        () => {
          state = { ...entry.state };
          update();
          $('camera-view').focus({ preventScroll: true });
        },
      ],
      [
        'Quitar',
        () => {
          saved.splice(index, 1);
          renderSaved();
          persist();
        },
      ],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'text-button';
      b.textContent = label;
      b.addEventListener('click', handler);
      actions.append(b);
    }
    row.append(p, actions);
    article.append(row);
    grid.append(article);
  });
}
$('capture').addEventListener('click', () => {
  if (!studio || saved.length >= 2) return;
  saved.push({ image: studio.capture(), state: { ...state } });
  renderSaved();
  persist();
});
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
$('export').addEventListener('click', () => {
  const content = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Mis hallazgos · enflujo</title><style>body{max-width:900px;margin:40px auto;padding:0 20px;font:16px/1.6 Arial;color:#292c26;background:#f4f1e9}img{max-width:100%}h1,h2{font-family:Georgia}p{white-space:pre-wrap}</style><h1>Mis hallazgos</h1>${saved.map((e, i) => `<h2>Mirada ${i + 1}</h2><img src="${e.image}" alt="Mirada ${i + 1}"><p>${e.state.focal} mm · f/${APERTURES[e.state.aperture]} · ISO ${e.state.iso} · relleno ${e.state.fill}% · cámara a ${e.state.distance.toFixed(1)} m · fondo a ${e.state.separation.toFixed(1)} m de la jarra · foco a ${e.state.focus.toFixed(2)} m</p>`).join('')}<h2>¿Qué tuve que cambiar?</h2><p>${escapeHtml($('reflection').value)}</p></html>`;
  const url = URL.createObjectURL(new Blob([content], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'mis-hallazgos-enflujo.html';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
update();
renderSaved();
try {
  const { createStudio } = await import('./scene.js');
  studio = createStudio(
    $('camera-view'),
    (depth, target, x, y, focusName, focusPoint) => {
      state.focus = clamp(depth, 0.3, 15);
      state.focusTarget = target;
      state.focusName = focusName;
      state.focusPoint = Math.abs(state.focus - depth) < 0.001 ? focusPoint : null;
      const marker = $('focus-marker');
      marker.style.left = `${x * 100}%`;
      marker.style.top = `${y * 100}%`;
      marker.classList.add('flash');
      setTimeout(() => marker.classList.remove('flash'), 1200);
      update();
    },
    drawMap
  );
  studio.update(state);
  drawMap();
  $('loading').hidden = true;
  renderSaved();
} catch (error) {
  console.error(error);
  $('loading').textContent =
    'No pudimos abrir el estudio 3D. Prueba un navegador con WebGL activado. Si abriste el archivo directamente, usa iniciar-taller.cmd para abrir el servidor local.';
}
window.addEventListener('pagehide', () => {
  clearTimeout(saveTimer);
  persist();
});
