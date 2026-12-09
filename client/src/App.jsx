import { useCallback, useState } from 'react';
import IntroTransition from './components/IntroTransition.jsx';
import Home from './pages/Home.jsx';
import TopographicBackground from './components/layout/TopographicBackground.jsx';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [portfolioRevealed, setPortfolioRevealed] = useState(false);

  const handleReveal = useCallback(() => {
    setPortfolioRevealed(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  return (
    <div className="app-shell">
      {/*
        One shared background is mounted for the whole experience.
        The intro leaves, but the topographic landscape remains behind the portfolio.
      */}
      <TopographicBackground />

      <Home isRevealed={portfolioRevealed} />

      {showIntro && (
        <IntroTransition
          onReveal={handleReveal}
          onComplete={handleIntroComplete}
        />
      )}
    </div>
  );
}
