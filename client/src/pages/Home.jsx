import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BentoGrid from '../components/bento/BentoGrid.jsx';
import { session } from '../session.js';

export default function Home({ isRevealed }) {
  const { t } = useTranslation();
  // La entrada escalonada de las tarjetas solo ocurre la primera vez
  const [stagger] = useState(() => !session.introPlayed);

  return (
    <main
      className={`portfolio-bento${isRevealed ? ' portfolio-bento--revealed' : ''}${stagger ? ' portfolio-bento--stagger' : ''}`}
      aria-label={t('home.aria')}
      aria-hidden={!isRevealed}
    >
      <div className="portfolio-bento__inner">
        <BentoGrid />
      </div>
    </main>
  );
}