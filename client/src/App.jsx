import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes } from "react-router-dom";
import IntroTransition from "./components/IntroTransition.jsx";
import ScrollToTop from "./components/layout/ScrollToTop.jsx";
import TopographicBackground from "./components/layout/TopographicBackground.jsx";
import usePageSequence from "./hooks/usePageSequence.js";
import Home from "./pages/Home.jsx";
import NotFound from "./pages/NotFound.jsx";
import { sectionRoutes } from "./router/routes.js";
import { session } from "./session.js";
import { setTheme } from "./theme/themeEngine.js";
import { themeForPath } from "./theme/themes.js";

// Tiempo que esperamos tras mostrar el bento para lanzar el wipe gris → violeta
const REVEAL_WIPE_DELAY_MS = 1500;

export default function App() {
  const { displayLocation, phase, phaseRef } = usePageSequence();
  const initialPath = useRef(displayLocation.pathname);

  const [showIntro, setShowIntro] = useState(() => initialPath.current === "/");
  const [portfolioRevealed, setPortfolioRevealed] = useState(
    () => initialPath.current !== "/",
  );
  const revealTimer = useRef(0);

  const handleReveal = useCallback(() => {
    session.introPlayed = true;
    setPortfolioRevealed(true);

    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    revealTimer.current = window.setTimeout(
      () => {
        // Solo si nadie está navegando justo ahora
        if (phaseRef.current === "idle")
          setTheme(themeForPath(window.location.pathname));
      },
      reduced ? 0 : REVEAL_WIPE_DELAY_MS,
    );
  }, [phaseRef]);

  const handleIntroComplete = useCallback(() => setShowIntro(false), []);

  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  return (
    <div className="app-shell">
      <TopographicBackground />
      <ScrollToTop pathname={displayLocation.pathname} />

      <div className={`page-stage page-stage--${phase}`}>
        <Suspense fallback={null}>
          <Routes location={displayLocation}>
            <Route path="/" element={<Home isRevealed={portfolioRevealed} />} />
            {sectionRoutes.map(({ path, pattern, Component }) => (
              <Route key={path} path={pattern} element={<Component />} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>

      {showIntro && (
        <IntroTransition
          onReveal={handleReveal}
          onComplete={handleIntroComplete}
        />
      )}
    </div>
  );
}
