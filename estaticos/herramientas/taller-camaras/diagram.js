// Orthographic plan of the actual 3D scene. Both world axes use the same scale.
export function convexHull(points) {
  const sorted = points
    .sort((a, b) => a.x - b.x || a.z - b.z)
    .filter((p, i, a) => !i || p.x !== a[i - 1].x || p.z !== a[i - 1].z);
  if (sorted.length < 3) return sorted;
  const cross = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const lower = [],
    upper = [];
  for (const p of sorted) {
    while (lower.length > 1 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop();
    lower.push(p);
  }
  for (const p of [...sorted].reverse()) {
    while (upper.length > 1 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
export function planLayout(model, width, height) {
  const farDepth = Math.max(model.wallDepth + 0.45, model.focus + 0.3, model.camera.z + 0.8);
  // Never rescale in response to the focal length: changes in field of view stay visible.
  const scale = Math.min((width - 100) / farDepth, (height - 90) / 4.4);
  const origin = { x: Math.max(52, (width - farDepth * scale) / 2), y: height / 2 };
  const project = (p) => ({
    x: origin.x + (model.camera.z - p.z) * scale,
    y: origin.y + (p.x - model.camera.x) * scale,
  });
  const atDepth = (depth, lateral = 0) => ({ x: origin.x + depth * scale, y: origin.y + lateral * scale });
  return { scale, origin, farDepth, project, atDepth };
}
const point = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
export function drawPlan(svg, model, dof) {
  if (!model) return;
  const width = Math.max(300, svg.parentElement.clientWidth),
    height = width < 500 ? 245 : 300;
  const layout = planLayout(model, width, height),
    { origin, scale, farDepth, project, atDepth } = layout;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const halfWidth = farDepth * model.tanHalfFov;
  const cone = [origin, atDepth(farDepth, -halfWidth), atDepth(farDepth, halfWidth)].map(point).join(' ');
  const focusX = atDepth(model.focus).x;
  const near = atDepth(dof.near).x,
    far = atDepth(Math.min(dof.far, farDepth)).x;
  let markup = `<defs><clipPath id="plan-bounds"><rect x="30" y="16" width="${width - 45}" height="${height - 42}"/></clipPath><clipPath id="plan-cone"><polygon points="${cone}"/></clipPath><pattern id="plan-hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#74954a" stroke-width=".65"/></pattern></defs>`;
  markup += `<g clip-path="url(#plan-bounds)"><polygon data-role="field-of-view" points="${cone}" fill="#fffdf2" stroke="#7f8d72" stroke-width="1.4"/><g clip-path="url(#plan-cone)"><rect data-role="depth-of-field" x="${near}" y="0" width="${Math.max(0, far - near)}" height="${height}" fill="url(#plan-hatch)"/></g>`;
  for (const item of model.objects) {
    const points = item.outline.map(project).map(point).join(' ');
    markup += `<g data-object="${item.id}"><polygon points="${points}" fill="${item.color}" fill-opacity=".18" stroke="${item.color}" stroke-opacity=".35" stroke-width="1"/><polygon points="${points}" fill="${item.color}" fill-opacity="${item.id === 'table' ? 0.07 : 0.65}" stroke="${item.color}" stroke-width="1" clip-path="url(#plan-cone)"/></g>`;
  }
  markup += `<line x1="${origin.x}" x2="${atDepth(farDepth).x}" y1="${origin.y}" y2="${origin.y}" stroke="#999d8b" stroke-dasharray="2 5"/>`;
  markup += `<line data-role="focus-plane" data-depth="${model.focus}" x1="${focusX}" x2="${focusX}" y1="16" y2="${height - 26}" stroke="#386a56" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  if (model.focusPoint) {
    const p = project(model.focusPoint);
    markup += `<circle data-role="focus-point" cx="${p.x}" cy="${p.y}" r="5" fill="#fffdf2" stroke="#245d49" stroke-width="2"/>`;
  }
  markup += '</g>';
  markup += `<rect x="${origin.x - 24}" y="${origin.y - 11}" width="16" height="22" rx="2" fill="#374334"/><path d="M${origin.x - 8} ${origin.y - 5}L${origin.x} ${origin.y - 9}V${origin.y + 9}L${origin.x - 8} ${origin.y + 5}Z" fill="#374334"/><circle cx="${origin.x}" cy="${origin.y}" r="2" fill="#d5e8a0"/>`;
  // Labels are annotations; only the footprints and projection have spatial meaning.
  const labels = [
    ['pitcher', 'Jarra', height - 49],
    ['plant', 'Planta', 32],
    ['wall', 'Fondo', height - 32],
    ['books', 'Libros', 57],
  ];
  for (const [id, label, y] of labels) {
    const item = model.objects.find((x) => x.id === id);
    if (!item) continue;
    const p = project(item.center);
    let x = Math.max(53, Math.min(width - 30, p.x));
    if (id === 'books') x -= 20;
    markup += `<path d="M${p.x} ${p.y}L${x} ${y + 5}" stroke="#777d69" stroke-width=".6"/><text x="${x}" y="${y}" text-anchor="middle" class="plan-label">${label}</text>`;
  }
  markup += `<text x="${origin.x - 5}" y="${origin.y + 30}" text-anchor="middle" class="plan-label">Cámara</text>`;
  markup += `<text x="${Math.min(width - 70, Math.max(85, focusX))}" y="${height - 8}" text-anchor="middle" class="plan-focus-label">Foco ${model.focus.toFixed(2)} m</text>`;
  const rulerX = width - 85,
    rulerY = 20;
  markup += `<path d="M${rulerX} ${rulerY - 3}V${rulerY + 3}M${rulerX} ${rulerY}h${scale}m0 -3v6" stroke="#646d59"/><text x="${rulerX + scale / 2}" y="${rulerY + 17}" text-anchor="middle" class="plan-scale">1 m</text>`;
  svg.innerHTML = markup;
  svg.setAttribute(
    'aria-label',
    `Vista superior a escala. Campo de visión horizontal ${((Math.atan(model.tanHalfFov) * 360) / Math.PI).toFixed(1)} grados. Enfoque a ${model.focus.toFixed(2)} metros. La planta y los objetos se muestran en sus posiciones reales.`
  );
  return { angle: (Math.atan(model.tanHalfFov) * 360) / Math.PI, subjectWidth: 2 * model.camera.z * model.tanHalfFov };
}
