/**
 * Intentionally left as a clean canvas.
 * Build your bento layout inside .portfolio-bento__inner. The persistent
 * TopographicBackground component in App.jsx already supplies its backdrop.
 */
export default function Home({ isRevealed }) {
  return (
    <main
      className={`portfolio-bento${isRevealed ? ' portfolio-bento--revealed' : ''}`}
      aria-label="Portfolio content"
      aria-hidden={!isRevealed}
    >
      <div className="portfolio-bento__inner">
        {/* Add your bento grid and portfolio sections here. */}
      </div>
    </main>
  );
}
