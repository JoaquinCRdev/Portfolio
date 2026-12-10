import { THEMES, themeForPath } from './themes.js';
import { buildWipePathData, toClipPath } from './wipePath.js';

const WIPE_MS = 1100;       // wipe hacia cualquier sección
const HOME_WIPE_MS = 700;   // wipe hacia el home (violeta): más ágil
const REWIND_MS = 650;
const BASE_SURFACE = [10, 7, 20];

const state = { theme: 'gray' };
const themeListeners = new Set();
const frameListeners = new Set();
let wipe = null; // wipe en curso

/* ───────── Estado observable (lo lee el canvas) ───────── */
export const subscribeTheme = (fn) => {
  themeListeners.add(fn);
  return () => themeListeners.delete(fn);
};

/** El canvas se suscribe para dibujar en el mismo frame en que se mueve el recorte del DOM. */
export const subscribeWipeFrame = (fn) => {
  frameListeners.add(fn);
  return () => frameListeners.delete(fn);
};

export const getThemeColors = () => THEMES[state.theme];

/** Colores y geometría del wipe en curso (o null). */
export const getWipeState = () =>
  wipe ? { from: THEMES[wipe.from], to: THEMES[wipe.to], pathData: wipe.pathData } : null;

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

  themeListeners.forEach((fn) => fn(key));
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

/**
 * Escribe el recorte del DOM y avisa al canvas. Todo en el mismo frame.
 * El canvas usa coordenadas de viewport; la capa de la UI usa las de su propia caja
 * (difieren solo si la página está scrolleada), por eso hay dos trazados.
 */
const paint = (w, now = performance.now()) => {
  const { x, y } = w.origin;
  const { x: ox, y: oy } = w.stageOffset;

  w.pathData = buildWipePathData(w.progress, x, y, w.reach);
  const cssData = ox || oy ? buildWipePathData(w.progress, x - ox, y - oy, w.reach) : w.pathData;

  document.documentElement.style.setProperty('--wipe-clip', toClipPath(cssData));
  frameListeners.forEach((fn) => fn(now));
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
      paint(w, now);
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function finish(w) {
  w.epoch += 1;
  try { w.vt.skipTransition(); } catch { /* ya terminó */ }
  const root = document.documentElement;
  root.style.removeProperty('--wipe-clip');
  root.classList.remove('is-wiping');
  if (wipe === w) wipe = null;
  themeListeners.forEach((fn) => fn(state.theme)); // el canvas vuelve a su dibujo normal
  w.resolve();
}

function startWipe(id, origin) {
  const stage = document.querySelector('.page-stage')?.getBoundingClientRect();
  const w = {
    from: state.theme,
    to: id,
    origin,
    reach: farthestCorner(origin) * 1.12,
    ms: id === 'violet' ? HOME_WIPE_MS : WIPE_MS,
    stageOffset: { x: stage?.left ?? 0, y: stage?.top ?? 0 },
    progress: 0,
    pathData: '',
    epoch: 0,
    rewinding: false,
    vt: null,
    ready: null,
  };
  w.finished = new Promise((resolve) => { w.resolve = resolve; });
  wipe = w;

  document.documentElement.classList.add('is-wiping'); // activa los nombres de transición
  paint(w); // empieza totalmente recortado (sin parpadeo)

  w.vt = document.startViewTransition(() => applyTheme(id));
  w.ready = w.vt.ready.then(() => true, () => false);

  w.ready.then(async (ok) => {
    if (!ok) { finish(w); return; }
    if (w.rewinding) return;
    await tween(w, 1, w.ms);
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
      applyTheme(w.from); // con progreso 0 el canvas ya dibuja solo el color viejo: sin salto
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