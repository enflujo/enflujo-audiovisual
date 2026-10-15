const films = [
  {
    id: 'tres-colores-azul',
    title: 'Tres colores: Azul',
    director: 'Krzysztof Kieślowski',
    year: 1993,
    country: 'Francia / Polonia / Suiza',
    source: 'https://www.criterionchannel.com/videos/three-colors-blue',
    observation:
      'Observa el reflejo del doctor en el ojo. ¿Dónde pondrías la cámara, la luz y a la otra persona para que el reflejo se vea y quede en foco?',
  },
  {
    id: 'amazona',
    title: 'Amazona',
    director: 'Clare Weiskopf y Nicolás van Hemelryck',
    year: 2016,
    country: 'Colombia',
    source: 'https://www.retinalatina.org/peliculas/amazona/',
    observation: 'Mira la distancia entre las dos personas y cómo se relacionan con el paisaje del fondo.',
  },
  {
    id: 'ejercicios-de-memoria',
    title: 'Ejercicios de memoria',
    director: 'Paz Encina',
    year: 2016,
    country: 'Paraguay',
    source: 'https://www.museoreinasofia.es/actividad/intervalo-35-paz-encina/',
    observation: 'Observa las capas entre la cámara y la mesa: el vidrio, los reflejos y el espacio de afuera.',
  },
  {
    id: 'persona',
    title: 'Persona',
    director: 'Ingmar Bergman',
    year: 1966,
    country: 'Suecia',
    source: 'https://www.ingmarbergman.se/verk/persona',
    observation: 'Compara la luz de la ventana con los rostros y los objetos sobre la mesa.',
  },
  {
    id: 'in-the-mood-for-love',
    title: 'In the Mood for Love',
    director: 'Wong Kar-wai',
    year: 2000,
    country: 'Hong Kong',
    source: 'https://www.criterion.com/films/198-in-the-mood-for-love',
    observation: 'Sigue el foco y observa qué cambia entre el rostro cercano y el que está detrás.',
  },
  {
    id: 'moonlight',
    title: 'Moonlight',
    director: 'Barry Jenkins',
    year: 2016,
    country: 'Estados Unidos',
    source: 'https://a24films.com/films/moonlight',
    observation: 'Mira qué parte de cada rostro recibe luz y cuánto detalle conserva el fondo.',
  },
  {
    id: 'playtime',
    title: 'PlayTime',
    director: 'Jacques Tati',
    year: 1967,
    country: 'Francia / Italia',
    source: 'https://www.criterion.com/films/651',
    observation: 'Recorre las acciones cercanas y lejanas. ¿Cómo se distribuyen las personas en el encuadre?',
  },
  {
    id: 'zidane',
    title: 'Zidane: un retrato del siglo XXI',
    director: 'Douglas Gordon y Philippe Parreno',
    year: 2006,
    country: 'Francia / Islandia',
    source: 'https://www.batalhacentrodecinema.pt/en/program/zidane-un-portrait-du-21e-siecle/',
    observation: 'Observa cómo el foco y el seguimiento mantienen a una persona separada de la multitud.',
  },
  {
    id: 'one-day',
    title: 'One Day I Forgot and Used My Hands',
    director: 'Charles Lim',
    year: 2011,
    country: 'Singapur',
    source: 'https://www.seastate.sg/timeline',
    observation: 'Observa cómo la luz, el color y la falta de nitidez transforman lo que alcanzas a reconocer.',
  },
];

const navigation = document.querySelector('.challenges');
const simulatorSections = [...document.querySelectorAll('.lab, .real-camera, .saved-section')];
const button = document.createElement('button');
button.type = 'button';
button.className = 'challenge';
button.id = 'gallery-toggle';
button.setAttribute('aria-pressed', 'false');
button.setAttribute('aria-controls', 'shot-gallery');
button.innerHTML = '<span>05</span> Reconstruye un plano <i aria-hidden="true">↗</i>';
navigation.append(button);

const gallery = document.createElement('section');
gallery.id = 'shot-gallery';
gallery.className = 'shot-gallery';
gallery.hidden = true;
gallery.setAttribute('aria-labelledby', 'gallery-title');
gallery.innerHTML = `
  <header class="gallery-intro">
    <p class="eyebrow">AHORA, CON TU CÁMARA</p>
    <h2 id="gallery-title">Reconstruye un plano.</h2>
    <p>Elige uno de estos fragmentos e intenta reconstruir sus planos con tu cámara y lo que tengas a mano.
    Observa las condiciones de luz, la distribución de los elementos en el espacio, la profundidad de campo y el foco.
    Adapta el lugar, las personas y los objetos a tus posibilidades.</p>
    <ul class="gallery-prompts">
      <li><strong>Luz</strong>¿De dónde viene? ¿Qué queda iluminado y qué permanece en sombra?</li>
      <li><strong>Espacio</strong>¿Dónde está la cámara? ¿A qué distancia están las personas, los objetos y el fondo?</li>
      <li><strong>Profundidad de campo</strong>¿Cuánto del espacio se ve nítido? ¿Qué puedes cambiar para acercarte a ese efecto?</li>
      <li><strong>Foco</strong>¿Dónde está la atención? ¿El enfoque se mantiene o cambia durante el plano?</li>
    </ul>
    <p>Reproduce, pausa y vuelve a mirar. Si el fragmento tiene varios planos, escoge uno.
    Anota qué necesitas preparar, graba una prueba y compara qué tendrías que ajustar.</p>
  </header>
  <div class="gallery-grid"></div>
  <div class="notes-footer gallery-notes-footer">
    <span id="gallery-save-status" role="status">Tus notas se guardan en este navegador.</span>
    <button type="button" id="gallery-export" class="text-button">Descargar notas ↓</button>
  </div>`;
navigation.after(gallery);

const KEY = 'enflujo_planos_notas_v1';
let notes = {};
try {
  const stored = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) notes = stored;
} catch {}

const grid = gallery.querySelector('.gallery-grid');
const fields = new Map();
for (const film of films) {
  const article = document.createElement('article');
  article.className = 'shot-card';
  article.setAttribute('aria-labelledby', `title-${film.id}`);
  article.innerHTML = `
    <video controls playsinline preload="none" poster="planos/${film.id}.jpg" aria-label="Fragmento de ${film.title}">
      <source src="planos/${film.id}.mp4" type="video/mp4">
      Tu navegador no puede reproducir este video. <a href="planos/${film.id}.mp4">Abre el fragmento</a>.
    </video>
    <div class="shot-card-copy">
      <h3 id="title-${film.id}">${film.title}</h3>
      <p class="shot-credits"><a href="${film.source}" target="_blank" rel="noopener noreferrer">${film.director}</a><br>${film.year} · ${film.country}</p>
      <p class="shot-observation">${film.observation}</p>
      <label for="notes-${film.id}">¿Qué debes tener en cuenta para reconstruirlo?</label>
      <textarea id="notes-${film.id}" rows="4" placeholder="Luz, ubicación de la cámara, distancias, apertura, foco…"></textarea>
    </div>`;
  const field = article.querySelector('textarea');
  field.value = typeof notes[film.id] === 'string' ? notes[film.id] : '';
  fields.set(film.id, field);
  field.addEventListener('input', saveNotes);
  const video = article.querySelector('video');
  video.addEventListener('play', () => {
    gallery.querySelectorAll('video').forEach((other) => {
      if (other !== video) other.pause();
    });
  });
  const showVideoError = () => {
    if (article.querySelector('.video-error')) return;
    const message = document.createElement('p');
    message.className = 'shot-observation video-error';
    message.setAttribute('role', 'status');
    message.append('No se pudo cargar el video. ');
    const link = document.createElement('a');
    link.href = `planos/${film.id}.mp4`;
    link.textContent = 'Abrir el fragmento aparte';
    message.append(link);
    article.querySelector('.shot-card-copy').prepend(message);
  };
  video.addEventListener('error', showVideoError);
  video.querySelector('source').addEventListener('error', showVideoError);
  grid.append(article);
}

function saveNotes() {
  notes = Object.fromEntries([...fields].map(([id, field]) => [id, field.value]));
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
    document.getElementById('gallery-save-status').textContent = 'Notas guardadas en este navegador.';
  } catch {
    document.getElementById('gallery-save-status').textContent =
      'No se pudieron guardar aquí. Descarga tus notas para conservarlas.';
  }
}

function setGallery(open) {
  gallery.hidden = !open;
  simulatorSections.forEach((section) => {
    section.hidden = open;
  });
  button.classList.toggle('active', open);
  button.setAttribute('aria-pressed', String(open));
  if (open) {
    navigation.querySelectorAll('[data-challenge]').forEach((item) => {
      item.classList.remove('active');
      item.setAttribute('aria-pressed', 'false');
    });
  } else {
    gallery.querySelectorAll('video').forEach((video) => video.pause());
  }
}
button.addEventListener('click', () => setGallery(true));
navigation.querySelectorAll('[data-challenge]').forEach((item) => {
  item.addEventListener('click', () => setGallery(false));
});

document.getElementById('gallery-export').addEventListener('click', () => {
  const content = [
    'Reconstruye un plano · Mis notas',
    ...films.map(
      (film) =>
        `\n${film.title}\n${film.director} · ${film.year} · ${film.country}\n${fields.get(film.id).value || '(Sin notas)'}`
    ),
  ].join('\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mis-notas-planos.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
