import { THEMES } from './themes.js';

const WIPE_MS = 900;       // hacia cualquier sección
const HOME_WIPE_MS = 600;  // hacia el home (violeta): más ágil
const BASE_SURFACE = [10, 7, 20];

const state = { theme: 'gray' };
const listeners = new Set();
let wipe = null; // { from, to, start, ms }

const rgb = (c) => `rgb(${c.join(',')})`;
const mix = (a, b, t) => a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const subscribeTheme = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Tema de destino (el que se ve cuando no hay wipe). */
export const getThemeColors = () => THEMES[state.theme];

/**
 * Estado del wipe en curso, o null. El canvas lo consulta en cada frame:
 * `p` (0..1, ya suavizado) es cuánto ha crecido el iris.
 */
export function getWipe(now = performance.now()) {
  if (!wipe) return null;
  const k = (now - wipe.start) / wipe.ms;
  if (k >= 1) {
    wipe = null;
    return null;
  }
  return {
    from: THEMES[wipe.from],
    to: THEMES[wipe.to],
    p: 1 - (1 - Math.max(0, k)) ** 3, // easeOutCubic (igual que --theme-ease)
  };
}

/** Escribe las variables CSS: el navegador anima el cambio con `transition`. */
export function applyTheme(id, ms = 0) {
  const key = THEMES[id] ? id : 'gray';
  const t = THEMES[key];
  state.theme = key;

  const style = document.documentElement.style;
  style.setProperty('--theme-ms', `${ms}ms`);
  style.setProperty('--color-accent', rgb(t.accent));
  style.setProperty('--color-accent-bright', rgb(t.bright));
  style.setProperty('--color-edge', rgb(t.edge));
  style.setProperty('--color-surface', rgb(mix(t.accent, BASE_SURFACE, 0.16)));

  listeners.forEach((fn) => fn(key));
}

/** Tema inicial sin animación: gris en "/" (la intro), el de la sección si se entra directo. */
export function initTheme(pathname) {
  const section = pathname.split('/')[1] ?? '';
  applyTheme(section === '' ? 'gray' : themeKeyForSection(section));
}

const SECTION_THEMES = {
  projects: 'rose', about: 'indigo', skills: 'cyan',
  journey: 'magenta', services: 'amber', contact: 'emerald',
};
const themeKeyForSection = (section) => SECTION_THEMES[section] ?? 'gray';

/**
 * Cambia de tema SIN bloquear nada: no devuelve promesa ni espera.
 * Si ya había un wipe en curso, el nuevo toma el relevo.
 */
export function setTheme(id) {
  const key = THEMES[id] ? id : 'gray';
  if (key === state.theme) return;

  const ms = prefersReducedMotion() ? 0 : key === 'violet' ? HOME_WIPE_MS : WIPE_MS;
  wipe = ms > 0 ? { from: state.theme, to: key, start: performance.now(), ms } : null;
  applyTheme(key, ms);
}