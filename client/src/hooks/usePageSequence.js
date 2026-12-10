import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { rewindTheme, setTheme } from "../theme/themeEngine.js";
import { themeForPath } from "../theme/themes.js";
import useClickOrigin from "./useClickOrigin.js";

const EXIT_MS = 380;
const ENTER_MS = 560;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Orquesta la navegación:
 *   1. rebobina cualquier wipe a medias
 *   2. la página actual sale por la izquierda
 *   3. la nueva entra por la derecha (con el tema que ya había)
 *   4. wipe de color hacia el tema de la nueva ruta
 *
 * Devuelve la ubicación que se debe renderizar y la fase, para las clases CSS.
 */
export default function usePageSequence() {
  const location = useLocation();
  const origin = useClickOrigin();

  const [displayLocation, setDisplayLocation] = useState(location);
  const [phase, setPhase] = useState("idle"); // idle | leaving | entering

  const shownPath = useRef(location.pathname);
  const phaseRef = useRef("idle");
  const runId = useRef(0);

  const changePhase = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    if (location.pathname === shownPath.current && phaseRef.current === "idle")
      return;

    const id = ++runId.current;
    const alive = () => id === runId.current;
    const quick = reducedMotion();

    (async () => {
      await rewindTheme();
      if (!alive()) return;

      if (location.pathname !== shownPath.current) {
        changePhase("leaving");
        await wait(quick ? 0 : EXIT_MS);
        if (!alive()) return;

        shownPath.current = location.pathname;
        setDisplayLocation(location);
        changePhase("entering");
        await wait(quick ? 0 : ENTER_MS);
        if (!alive()) return;
      }

      changePhase("idle");
      await setTheme(themeForPath(location.pathname), origin.current);
    })();
  }, [location, origin]);

  return { displayLocation, phase, phaseRef, origin };
}
