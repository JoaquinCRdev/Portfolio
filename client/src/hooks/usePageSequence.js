import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { rewindTheme, setTheme } from '../theme/themeEngine.js';
import { themeForPath } from '../theme/themes.js';

const EXIT_MS = 380;
const ENTER_MS = 560;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function usePageSequence() {
  const location = useLocation();

  const [displayLocation, setDisplayLocation] = useState(location);
  const [phase, setPhase] = useState('idle'); // idle | leaving | entering

  const shownPath = useRef(location.pathname);
  const phaseRef = useRef('idle');
  const runId = useRef(0);

  const changePhase = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    if (location.pathname === shownPath.current && phaseRef.current === 'idle') return;

    const id = ++runId.current;
    const alive = () => id === runId.current;
    const quick = reducedMotion();

    (async () => {
      await rewindTheme();
      if (!alive()) return;

      if (location.pathname !== shownPath.current) {
        changePhase('leaving');
        await wait(quick ? 0 : EXIT_MS);
        if (!alive()) return;

        shownPath.current = location.pathname;
        setDisplayLocation(location);
        changePhase('entering');
        await wait(quick ? 0 : ENTER_MS);
        if (!alive()) return;
      }

      changePhase('idle');
      await setTheme(themeForPath(location.pathname)); // origen: centro de la pantalla
    })();
  }, [location]);

  return { displayLocation, phase, phaseRef };
}