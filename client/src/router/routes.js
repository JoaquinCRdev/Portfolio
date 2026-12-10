import { lazy } from 'react';

const define = (path, load) => ({ path, load, Component: lazy(load) });

export const sectionRoutes = [
  define('/projects', () => import('../pages/Projects.jsx')),
  define('/about', () => import('../pages/About.jsx')),
  define('/skills', () => import('../pages/Skills.jsx')),
  define('/journey', () => import('../pages/Journey.jsx')),
  define('/services', () => import('../pages/Services.jsx')),
  define('/contact', () => import('../pages/Contact.jsx')),
];

/** Precarga el chunk de una ruta (hover/focus). Los imports se cachean. */
export const preloadRoute = (path) =>
  sectionRoutes.find((route) => route.path === path)?.load().catch(() => {});