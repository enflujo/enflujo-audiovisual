// All distances in metres; focal length, sensor width and circle of confusion in mm.
export const APERTURES = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const ISOS = [100, 200, 400, 800, 1600, 3200];
export const DEFAULTS = {
  aperture: 2,
  focal: 50,
  distance: 2.8,
  separation: 2,
  focus: 2.8,
  iso: 400,
  fill: 0,
  focusTarget: 'subject',
  focusName: 'Jarra',
  focusPoint: null,
  challenge: 0,
};
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function circleOfConfusion(focal, aperture, focus, depth) {
  const s = focus * 1000,
    z = depth * 1000;
  return (focal * focal * Math.abs(z - s)) / (aperture * z * (s - focal));
}
export function depthOfField(focal, aperture, focus, coc = 0.03) {
  const f = focal / 1000,
    c = coc / 1000;
  const h = (f * f) / (aperture * c) + f;
  const near = (h * focus) / (h + focus - f);
  const denominator = h - focus + f;
  return { near, far: denominator <= 0 ? Infinity : (h * focus) / denominator };
}
export function sanitize(raw = {}) {
  const result = { ...DEFAULTS };
  for (const [key, lo, hi] of [
    ['aperture', 0, 8],
    ['focal', 24, 100],
    ['distance', 1.2, 7],
    ['separation', 0.6, 6],
    ['focus', 0.3, 15],
    ['fill', 0, 100],
    ['challenge', 0, 3],
  ]) {
    if (typeof raw[key] === 'number' && Number.isFinite(raw[key])) result[key] = clamp(raw[key], lo, hi);
  }
  if (typeof raw.iso === 'number' && Number.isFinite(raw.iso))
    result.iso = ISOS.reduce(
      (closest, iso) => (Math.abs(iso - raw.iso) < Math.abs(closest - raw.iso) ? iso : closest),
      ISOS[0]
    );
  result.aperture = Math.round(result.aperture);
  result.challenge = Math.round(result.challenge);
  result.focusTarget = ['subject', 'background', 'plant', 'manual'].includes(raw.focusTarget)
    ? raw.focusTarget
    : 'subject';
  result.focusName = ['Jarra', 'Planta', 'Fondo', 'Punto elegido', ''].includes(raw.focusName)
    ? raw.focusName
    : result.focusTarget === 'subject'
      ? 'Jarra'
      : '';
  if (
    raw.focusPoint &&
    ['x', 'y', 'z'].every(
      (k) =>
        typeof raw.focusPoint[k] === 'number' && Number.isFinite(raw.focusPoint[k]) && Math.abs(raw.focusPoint[k]) < 50
    ) &&
    Math.abs(result.distance - raw.focusPoint.z - result.focus) < 0.001
  )
    result.focusPoint = { ...raw.focusPoint };
  return result;
}
