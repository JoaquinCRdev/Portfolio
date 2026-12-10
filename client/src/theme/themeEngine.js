import { THEMES, themeForPath } from './themes.js';
import { buildWipeClip } from './wipePath.js';

const WIPE_MS = 1100;
const REWIND_MS = 650;
const BASE_SURFACE = [10, 7, 20];

const state = { theme: 'gray', frozen: false };
const listeners = new Set();
let wipe = null; // wipe en curso

/* ───────── Estado observable (lo lee el canvas) ───────── */
export const subscribeTheme = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getThemeColors = () => THEMES[state.theme];
export const isFrozen = () => state.frozen;
const setFrozen = (value) => { state.frozen = value; };

const mix = (a, b, t) => a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const canWipe = () => typeof document.startViewTransition === 'function' && !prefersReducedMotion();

/* ───────── Aplicar tema (variables CSS + aviso al canvas) ───────── */
export function applyTheme(id) {
  const key = THEMES[id] ? id : 'gray';
  const t = THEMES[key];
  state.theme = key;

  const style = document.documentElement.style;
  style.setProperty('--color-violet', `rgb(${t.accent.join(',')})`);
  style.setProperty('--color-violet-bright', `rgb(${t.bright.join(',')})`);
  style.setProperty('--accent-rgb', t.accent.join(', '));
  style.setProperty('--edge-rgb', t.edge.join(', '));
  style.setProperty('--surface-rgb', mix(t.accent, BASE_SURFACE, 0.16).join(', '));

  listeners.forEach((fn) => fn(key));
}

/** Tema inicial sin animación: gris en "/" (la intro), el de la sección si se entra directo. */
export function initTheme(pathname) {
  applyTheme(pathname === '/' ? 'gray' : themeForPath(pathname));
}

/* ───────── Wipe ───────── */
const centerOrigin = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

const farthestCorner = ({ x, y }) =>
  Math.max(
    Math.hypot(x, y),
    Math.hypot(window.innerWidth - x, y),
    Math.hypot(x, window.innerHeight - y),
    Math.hypot(window.innerWidth - x, window.innerHeight - y),
  );

const paint = (w) => {
  document.documentElement.style.setProperty(
    '--wipe-clip',
    buildWipeClip(w.progress, w.origin.x, w.origin.y, w.reach),
  );
};

/** Lleva w.progress hasta `to`. Un tween nuevo invalida al anterior (epoch). */
function tween(w, to, ms) {
  const epoch = ++w.epoch;
  const from = w.progress;
  const t0 = performance.now();

  return new Promise((resolve) => {
    const step = (now) => {
      if (epoch !== w.epoch) { resolve(); return; }
      const k = ms <= 0 ? 1 : Math.min(1, Math.max(0, (now - t0) / ms));
      w.progress = from + (to - from) * k;
      paint(w);
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function finish(w) {
  w.epoch += 1;
  try { w.vt.skipTransition(); } catch { /* ya terminó */ }
  document.documentElement.style.removeProperty('--wipe-clip');
  setFrozen(false);
  if (wipe === w) wipe = null;
  w.resolve();
}

function startWipe(id, origin) {
  const w = {
    from: state.theme,
    to: id,
    origin,
    reach: farthestCorner(origin) * 1.12,
    progress: 0,
    epoch: 0,
    rewinding: false,
    vt: null,
    ready: null,
  };
  w.finished = new Promise((resolve) => { w.resolve = resolve; });
  wipe = w;

  setFrozen(true);   // el canvas deja de avanzar: captura vieja y nueva coinciden
  paint(w);          // empieza totalmente recortado (sin parpadeo)

  w.vt = document.startViewTransition(() => applyTheme(id));
  w.ready = w.vt.ready.then(() => true, () => false);

  w.ready.then(async (ok) => {
    if (!ok) { finish(w); return; }
    if (w.rewinding) return;
    await tween(w, 1, WIPE_MS);
    if (!w.rewinding) finish(w);
  });

  return w.finished;
}

async function rewind(w) {
  if (!w.rewinding) {
    w.rewinding = true;
    const ok = await w.ready;
    if (!ok) {
      applyTheme(w.from);
      finish(w);
    } else {
      await tween(w, 0, Math.max(160, w.progress * REWIND_MS));
      applyTheme(w.from); // la capa nueva está recortada a 0: no se ve
      finish(w);
    }
  }
  return w.finished;
}

/* ───────── API pública ───────── */

/** Rebobina el wipe en curso (si lo hay) y deja el tema anterior. */
export async function rewindTheme() {
  if (wipe) await rewind(wipe);
}

/** Cambia al tema `id` con el iris líquido desde `origin` (o instantáneo si no se puede). */
export async function setTheme(id, origin = centerOrigin()) {
  if (wipe) {
    if (!wipe.rewinding && wipe.to === id) { await wipe.finished; return; }
    await rewind(wipe);
  }
  if (id === state.theme) return;
  if (!canWipe()) { applyTheme(id); return; }
  await startWipe(id, origin);
}