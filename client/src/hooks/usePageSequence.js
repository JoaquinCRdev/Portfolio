import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { sectionOf } from "../router/routes.js";
import { setTheme } from "../theme/themeEngine.js";
import { themeForPath } from "../theme/themes.js";

const EXIT_MS = 300;
const ENTER_MS = 480;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Navegación entre secciones:
 *   1. la página actual sale por la izquierda
 *   2. la nueva entra por la derecha y, a la vez, arranca el cambio de color
 *
 * El color NUNCA se espera: corre en paralelo y se puede interrumpir.
 * Moverse dentro de una misma sección (p. ej. /projects → /projects/eestflow)
 * no dispara el slide: lo resuelve la propia página.
 */
export default function usePageSequence() {
  const location = useLocation();

  const [displayLocation, setDisplayLocation] = useState(location);
  const [phase, setPhase] = useState("idle"); // idle | leaving | entering

  const shownSection = useRef(sectionOf(location.pathname));
  const phaseRef = useRef("idle");
  const runId = useRef(0);

  const changePhase = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    const section = sectionOf(location.pathname);
    const sameSection = section === shownSection.current;

    if (sameSection && phaseRef.current === "idle") {
      setDisplayLocation(location);
      return;
    }

    const id = ++runId.current;
    const alive = () => id === runId.current;
    const quick = reducedMotion();

    (async () => {
      if (sameSection) {
        setDisplayLocation(location);
      } else {
        changePhase("leaving");
        await wait(quick ? 0 : EXIT_MS);
        if (!alive()) return;

        shownSection.current = section;
        setDisplayLocation(location);
        changePhase("entering");
        setTheme(themeForPath(location.pathname)); // en paralelo, sin await
        await wait(quick ? 0 : ENTER_MS);
        if (!alive()) return;
      }

      changePhase("idle");
      setTheme(themeForPath(location.pathname));
    })();
  }, [location]);

  return { displayLocation, phase, phaseRef };
}
