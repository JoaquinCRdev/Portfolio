import { useEffect, useRef } from "react";

const center = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

/** Guarda desde dónde se hizo el último clic en un enlace: de ahí nace el wipe. */
export default function useClickOrigin() {
  const origin = useRef(center());

  useEffect(() => {
    const onClick = (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link) return;
      if (event.detail > 0) {
        origin.current = { x: event.clientX, y: event.clientY };
      } else {
        // activado con teclado: usa el centro del enlace
        const r = link.getBoundingClientRect();
        origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    };
    const onPopState = () => {
      origin.current = center();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  return origin;
}
