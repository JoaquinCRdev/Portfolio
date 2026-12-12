import { lazy } from "react";

/** "/projects/eestflow" → "projects". Cambiar de sección anima; moverse dentro de una no. */
export const sectionOf = (pathname) => pathname.split("/")[1] ?? "";

/** `pattern` permite rutas con parámetros (por defecto es igual a `path`). */
const define = (path, load, pattern = path) => ({
  path,
  pattern,
  load,
  Component: lazy(load),
});

export const sectionRoutes = [
  define(
    "/projects",
    () => import("../pages/Projects.jsx"),
    "/projects/:projectId?",
  ),
  define("/about", () => import("../pages/About.jsx")),
  define("/skills", () => import("../pages/Skills.jsx")),
  define("/journey", () => import("../pages/Journey.jsx")),
  define("/services", () => import("../pages/Services.jsx")),
  define("/contact", () => import("../pages/Contact.jsx")),
];

/** Precarga el chunk de una ruta (hover/focus). Los imports se cachean. */
export const preloadRoute = (path) =>
  sectionRoutes
    .find((route) => route.path === path)
    ?.load()
    .catch(() => {});
