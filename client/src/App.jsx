import { Suspense, useCallback, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import IntroTransition from './components/IntroTransition.jsx';
import ScrollToTop from './components/layout/ScrollToTop.jsx';
import TopographicBackground from './components/layout/TopographicBackground.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';
import { sectionRoutes } from './router/routes.js';

export default function App() {
  const { pathname } = useLocation();
  const [showIntro, setShowIntro] = useState(() => pathname === '/');
  const [portfolioRevealed, setPortfolioRevealed] = useState(() => pathname !== '/');

  const handleReveal = useCallback(() => setPortfolioRevealed(true), []);
  const handleIntroComplete = useCallback(() => setShowIntro(false), []);

  return (
    <div className="app-shell">
      <TopographicBackground />
      <ScrollToTop />

      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home isRevealed={portfolioRevealed} />} />
          {sectionRoutes.map(({ path, Component }) => (
            <Route key={path} path={path} element={<Component />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {showIntro && (
        <IntroTransition onReveal={handleReveal} onComplete={handleIntroComplete} />
      )}
    </div>
  );
}