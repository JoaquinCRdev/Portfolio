import { useCallback, useEffect, useRef } from 'react';

/** Escribe --mx/--my en la tarjeta sin re-renderizar React. */
export default function useSpotlight() {
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return useCallback((event) => {
    if (event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - rect.left}px`);
      el.style.setProperty('--my', `${clientY - rect.top}px`);
    });
  }, []);
}